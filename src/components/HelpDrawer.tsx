import { useState, useEffect, useRef } from 'react';
import Icon from './Icon';
import {
  HELP_COLLECTIONS, HELP_ARTICLES, PAGE_HELP_CONTEXT,
  helpArticlesIn, searchHelp,
} from '../data/helpArticles';
import { answerQuestion, looksLikeQuestion } from '../data/helpAnswer';

/**
 * In-app Help drawer. Slides over the dashboard so the user never loses their
 * place. Reads from the shared help content (src/data/helpArticles.ts) — the
 * same source the public help center uses. Opens contextually to the collection
 * matching the current page.
 */
export default function HelpDrawer({ open, onClose, page }: any) {
  const [view, setView] = useState<'home' | 'article'>('home');
  const [articleId, setArticleId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [expandedCol, setExpandedCol] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const contextCol = PAGE_HELP_CONTEXT[page] || null;

  // reset to a sensible home each time the drawer opens
  useEffect(() => {
    if (open) { setView('home'); setArticleId(null); setQuery(''); setExpandedCol(null); }
  }, [open, page]);

  // close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // delegate clicks on in-article links (data-article="id")
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const handler = (e: any) => {
      const a = e.target.closest('a[data-article]');
      if (a) { e.preventDefault(); openArticle(a.getAttribute('data-article')); }
    };
    el.addEventListener('click', handler);
    return () => el.removeEventListener('click', handler);
  }, [view, articleId]);

  function openArticle(id: string) {
    if (!HELP_ARTICLES[id]) return;
    setArticleId(id);
    setView('article');
    setQuery('');
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }

  const results = searchHelp(query);
  const article = articleId ? HELP_ARTICLES[articleId] : null;

  return (
    <>
      {/* backdrop */}
      <div className={`help-backdrop ${open ? 'open' : ''}`} onClick={onClose} />

      <aside className={`help-drawer ${open ? 'open' : ''}`} role="dialog" aria-label="Help" aria-hidden={!open}>
        {/* header */}
        <div className="help-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {view === 'article'
              ? <button className="help-iconbtn" onClick={() => setView('home')} aria-label="Back"><Icon name="arrow-left" size={18} /></button>
              : <span className="help-iconbtn" style={{ cursor: 'default' }}><Icon name="help" size={18} /></span>}
            <span style={{ fontWeight: 700, fontSize: 15 }}>Help</span>
          </div>
          <button className="help-iconbtn" onClick={onClose} aria-label="Close help"><Icon name="close" size={18} /></button>
        </div>

        {/* search (home only) */}
        {view === 'home' && (
          <div className="help-searchwrap">
            <Icon name="search" size={15} />
            <input
              className="help-search" placeholder="Ask a question or search…" value={query}
              onChange={e => setQuery(e.target.value)} autoFocus
            />
          </div>
        )}

        <div className="help-body" ref={bodyRef}>
          {/* SEARCH RESULTS (+ grounded answer for questions) */}
          {view === 'home' && query.trim().length >= 2 && (
            <div className="help-results">
              {looksLikeQuestion(query) && (() => {
                const ans = answerQuestion(query);
                if (!ans.ok) {
                  return (
                    <div className="help-answer none">
                      <div className="ans-head"><Icon name="help" size={14} /> No confident answer found</div>
                      <p>Try rephrasing, or browse the topics below.{ans.closest.length > 0 && ' You might be looking for:'}</p>
                      {ans.closest.map(c => (
                        <button key={c.id} className="ans-src" onClick={() => openArticle(c.id)}>
                          <Icon name="arrow-right" size={13} /> {c.title}
                        </button>
                      ))}
                    </div>
                  );
                }
                return (
                  <div className="help-answer">
                    <div className="ans-head">
                      <span><Icon name="sparkle" size={14} /> Answer</span>
                      <span className={`ans-conf ${ans.confidence}`}>{ans.confidence === 'high' ? 'Grounded' : 'Best match'}</span>
                    </div>
                    <div className="ans-body help-content" dangerouslySetInnerHTML={{ __html: ans.answerHtml }} />
                    <div className="ans-sources">
                      <span className="ans-srclabel">Sources</span>
                      {ans.sources.map(s => (
                        <button key={s.id} className="ans-src" onClick={() => openArticle(s.id)}>
                          <Icon name="doc" size={13} /> {s.title}
                        </button>
                      ))}
                    </div>
                    <div className="ans-disclaimer">Assembled from SkuPadi help articles. Always verify against your account.</div>
                  </div>
                );
              })()}

              <div className="help-results-label">{looksLikeQuestion(query) ? 'Related articles' : 'Results'}</div>
              {results.length === 0
                ? <div className="help-empty">No results for “{query}”. Try “payout”, “tier”, or “PIN”.</div>
                : results.map(({ id, article: a }) => (
                  <button key={id} className="help-result" onClick={() => openArticle(id)}>
                    <div className="t">{a.title}</div>
                    <div className="c">{HELP_COLLECTIONS.find(c => c.id === a.col)?.title}</div>
                  </button>
                ))}
            </div>
          )}

          {/* HOME */}
          {view === 'home' && query.trim().length < 2 && (
            <>
              {contextCol && (
                <div className="help-section">
                  <div className="help-sectlabel">For this page</div>
                  {helpArticlesIn(contextCol).map(([id, a]) => (
                    <button key={id} className="help-arow" onClick={() => openArticle(id)}>
                      <span className="meta"><span className="t">{a.title}</span><span className="s">{a.summary}</span></span>
                      <Icon name="arrow-right" size={16} />
                    </button>
                  ))}
                </div>
              )}

              <div className="help-section">
                <div className="help-sectlabel">All topics</div>
                {HELP_COLLECTIONS.map(c => {
                  const n = helpArticlesIn(c.id).length;
                  const isOpen = expandedCol === c.id;
                  return (
                    <div key={c.id}>
                      <button className="help-colrow" onClick={() => setExpandedCol(isOpen ? null : c.id)}>
                        <span className="ic"><Icon name={mapColIcon(c.icon)} size={17} /></span>
                        <span className="meta"><span className="t">{c.title}</span><span className="s">{c.desc}</span></span>
                        <span className="cnt" style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}><Icon name="arrow-right" size={14} /></span>
                      </button>
                      {isOpen && (
                        <div className="help-sublist">
                          {helpArticlesIn(c.id).map(([id, a]) => (
                            <button key={id} className="help-subrow" onClick={() => openArticle(id)}>
                              <Icon name="dot" size={14} /> {a.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="help-foot">
                Can’t find an answer? Email <a href="mailto:support@skupadi.com">support@skupadi.com</a> or call +234 812 461 4412.
              </div>
            </>
          )}

          {/* ARTICLE */}
          {view === 'article' && article && (
            <div className="help-article">
              <div className="help-crumb" onClick={() => setView('home')}>
                {HELP_COLLECTIONS.find(c => c.id === article.col)?.title}
              </div>
              <h1>{article.title}</h1>
              <div className="help-content" dangerouslySetInnerHTML={{ __html: article.body }} />

              {article.related && article.related.length > 0 && (
                <div className="help-related">
                  <div className="help-sectlabel">Related</div>
                  {article.related.filter(r => HELP_ARTICLES[r]).map(r => (
                    <button key={r} className="help-relrow" onClick={() => openArticle(r)}>
                      <Icon name="arrow-right" size={15} /> {HELP_ARTICLES[r].title}
                    </button>
                  ))}
                </div>
              )}

              <HelpfulWidget key={articleId} />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function HelpfulWidget() {
  const [done, setDone] = useState(false);
  if (done) return <div className="help-helpful done">Thanks for the feedback.</div>;
  return (
    <div className="help-helpful">
      <span>Was this helpful?</span>
      <span className="btns">
        <button onClick={() => setDone(true)}>Yes</button>
        <button onClick={() => setDone(true)}>No</button>
      </span>
    </div>
  );
}

// help collection icon names → Icon.tsx names
function mapColIcon(name: string): string {
  const map: Record<string, string> = {
    rocket: 'rocket', shield: 'shield', users: 'users', receipt: 'doc',
    wallet: 'payout', bank: 'bank', scale: 'scale', lock: 'lock',
  };
  return map[name] || 'doc';
}
