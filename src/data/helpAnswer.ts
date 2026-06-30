/**
 * Grounded answer engine for the in-app Help "Ask" experience.
 *
 * It does NOT generate free text — it RETRIEVES the most relevant help
 * article(s) for a natural-language question and EXTRACTS a direct answer from
 * their content, then cites the sources. This means it cannot hallucinate: every
 * answer is assembled verbatim from the help articles.
 *
 * In production, the same retrieval layer feeds an LLM that phrases the answer
 * conversationally — but the grounding (which articles, which sections) is
 * identical, so quality is bounded by article quality, not the model.
 */
import { HELP_ARTICLES, HELP_COLLECTIONS } from './helpArticles';

export interface HelpAnswer {
  ok: boolean;
  confidence: 'high' | 'medium' | 'low';
  answerHtml: string;                       // grounded answer (article HTML)
  sources: { id: string; title: string; collection: string }[];
  closest: { id: string; title: string }[]; // fallbacks when confidence is low
}

const STOP = new Set(['a', 'an', 'the', 'is', 'are', 'do', 'does', 'did', 'how', 'what', 'when', 'where', 'why', 'who', 'can', 'could', 'should', 'i', 'my', 'me', 'we', 'our', 'you', 'your', 'to', 'of', 'for', 'on', 'in', 'it', 'and', 'or', 'with', 'about', 'as', 'at', 'be', 'by', 'if', 'so', 'this', 'that', 'will', 'from', 'get', 'got']);

// Domain phrasing → extra search terms. Non-technical users rarely use the
// product's exact nouns; this bridges their words to ours.
const SYNONYMS: [RegExp, string][] = [
  [/\b(cash ?out|send money|transfer (to|money)|move money|pay ?out|payout|take out money)\b/i, 'withdraw payout settlement bank'],
  [/\b(charge|charges|cost|costs|fee|fees|price|pricing|deduct|deduction)\b/i, 'fee fees charge payout statutory vat'],
  [/\b(levy|emtl|tax|vat)\b/i, 'statutory levy vat fee payout'],
  [/\b(limit|maximum|max|cap|ceiling|how much can)\b/i, 'tier limit collection collect'],
  [/\b(verify|verified|verification|kyc|kyb|approved|compliance)\b/i, 'verification tier requirements'],
  [/\b(tier|upgrade|level up)\b/i, 'tier upgrade limit verification'],
  [/\b((forgot|forgotten|lost|reset|change).{0,14}pin)\b/i, 'reset forgot pin security'],
  [/\bpin\b/i, 'pin wallet security'],
  [/\b(safe|secure|security|protect|fraud|hacked)\b/i, 'security pin safe protect'],
  [/\b(parent|guardian).{0,12}(pay|payment|paid)\b/i, 'parents pay payment'],
  [/\b(refund|reverse|reversal|credit note|money back)\b/i, 'receipt refund credit note'],
  [/\b(settle|settlement|clear|cleared|pending|available)\b/i, 'settlement pending cleared available balance'],
  [/\b(reconcile|reconciliation|match|mismatch|exception)\b/i, 'reconciliation exception match'],
  [/\b(staff|bursar|accountant|director|role|permission|who can)\b/i, 'roles permissions bursar accountant'],
  [/\b(add|import|enrol|enroll).{0,10}(student|pupil|child)\b/i, 'add students import'],
  [/\b(promote|graduate|move up)\b/i, 'promote students class'],
  [/\b(invoice|bill|billing)\b/i, 'invoice billing fee schedule'],
  [/\b(discount|waiver|scholarship|sibling)\b/i, 'discounts waivers'],
  [/\b(receipt|proof of payment)\b/i, 'receipts'],
  [/\b(reject|rejected|declined|denied|failed verification)\b/i, 'rejected resolving upgrade re-submit'],
  [/\b(document|documents|upload|certificate|cac|memart)\b/i, 'documents business kyb upload'],
];

function expand(q: string): string {
  let extra = '';
  for (const [re, add] of SYNONYMS) if (re.test(q)) extra += ' ' + add;
  return (q + extra).toLowerCase();
}

function terms(q: string): string[] {
  return [...new Set(expand(q).replace(/[^a-z0-9₦\s]/g, ' ').split(/\s+/).filter(t => t.length >= 2 && !STOP.has(t)))];
}

const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();

// Split an article body into the intro (lede) plus its <h2> sections.
function sections(body: string): { heading: string; content: string }[] {
  const parts = body.split(/<h2[^>]*>/i);
  const out = [{ heading: '', content: parts[0] }];
  for (let i = 1; i < parts.length; i++) {
    const idx = parts[i].indexOf('</h2>');
    out.push({ heading: parts[i].slice(0, idx).replace(/<[^>]+>/g, '').trim(), content: parts[i].slice(idx + 5) });
  }
  return out;
}

const ledeHtml = (introContent: string) => {
  const m = introContent.match(/<p class="hc-lede">([\s\S]*?)<\/p>/);
  return m ? m[1] : strip(introContent).slice(0, 240);
};

function scoreSection(s: { heading: string; content: string }, t: string[], isIntro: boolean): number {
  let ss = isIntro ? 1 : 0;
  const h = s.heading.toLowerCase(), c = strip(s.content);
  for (const term of t) {
    if (h.includes(term)) ss += 4;
    ss += Math.min((c.match(new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, 3);
  }
  return ss;
}

export function answerQuestion(q: string): HelpAnswer {
  const t = terms(q);
  const empty: HelpAnswer = { ok: false, confidence: 'low', answerHtml: '', sources: [], closest: [] };
  if (t.length === 0) return empty;

  // score every article
  const scored = Object.entries(HELP_ARTICLES).map(([id, a]) => {
    const title = a.title.toLowerCase(), summary = a.summary.toLowerCase();
    const secs = sections(a.body);
    const headings = secs.map(s => s.heading.toLowerCase()).join(' ');
    const bodyText = strip(a.body);
    let score = 0, strongHit = false;
    for (const term of t) {
      if (title.includes(term)) { score += 6; strongHit = true; }
      if (summary.includes(term)) { score += 3; strongHit = true; }
      if (headings.includes(term)) { score += 3; strongHit = true; }
      const f = (bodyText.match(new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      score += Math.min(f, 3);
    }
    // best section within the article for this query
    let bestSec = 0, bestSecScore = -1;
    secs.forEach((s, i) => {
      const ss = scoreSection(s, t, i === 0);
      if (ss > bestSecScore) { bestSecScore = ss; bestSec = i; }
    });
    return { id, a, score, strongHit, secs, bestSec, bestSecScore };
  }).sort((x, y) => y.score - x.score);

  const top = scored[0];
  if (!top || top.score < 3 || !top.strongHit) {
    return { ...empty, closest: scored.slice(0, 3).filter(s => s.score > 0).map(s => ({ id: s.id, title: s.a.title })) };
  }

  // assemble the grounded answer. The lede leads with the answer for most
  // questions; but when a specific section matches the query much more strongly
  // (e.g. a "rejected document" or "fees" question), lead with that section's
  // content since it carries the specifics (table, steps, the exact rule).
  const lede = ledeHtml(top.secs[0].content);
  const bs = top.secs[top.bestSec];
  const introSecScore = scoreSection(top.secs[0], t, true);
  let answerHtml: string;
  if (top.bestSec > 0 && bs && top.bestSecScore >= introSecScore + 3) {
    // the matching section is the real answer; lede follows as one-line context
    answerHtml = `<p>${lede}</p><h4>${bs.heading}</h4>${bs.content.trim()}`;
  } else {
    answerHtml = `<p>${lede}</p>`;
    if (top.bestSec > 0 && top.bestSecScore >= 4 && bs) answerHtml += `<h4>${bs.heading}</h4>${bs.content.trim()}`;
  }

  // sources: the top article, plus a close runner-up if it's genuinely relevant
  const sources = [{ id: top.id, title: top.a.title, collection: colTitle(top.a.col) }];
  const second = scored[1];
  if (second && second.strongHit && second.score >= top.score * 0.6 && second.score >= 5) {
    sources.push({ id: second.id, title: second.a.title, collection: colTitle(second.a.col) });
  }

  const confidence: HelpAnswer['confidence'] =
    top.score >= 9 ? 'high' : top.score >= 5 ? 'medium' : 'low';

  return { ok: true, confidence, answerHtml, sources, closest: [] };
}

function colTitle(id: string) { return HELP_COLLECTIONS.find(c => c.id === id)?.title || ''; }

// Does the query read like a question worth answering (vs a one-word browse)?
export function looksLikeQuestion(q: string): boolean {
  const trimmed = q.trim();
  if (trimmed.endsWith('?')) return true;
  if (/^(how|what|why|when|where|who|can|do|does|is|are|should|which)\b/i.test(trimmed)) return true;
  return terms(q).length >= 2;
}
