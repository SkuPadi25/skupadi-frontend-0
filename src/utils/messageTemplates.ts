// ── Message template engine ─────────────────────────────────────────────────
// One engine serves invoice notifications, receipts, and reminders. Templates
// carry {{variables}} resolved per family at send time. The reminder schedule
// is anchored to each invoice's due date (offsets, not a vague day count).

// The documented variable vocabulary (what schools can insert).
export const VARIABLES = [
  { key: 'guardian',     label: 'Guardian name',   sample: 'Mr. Okonkwo' },
  { key: 'students',     label: 'Child / children',sample: 'Adaeze and Emeka' },
  { key: 'amount_due',   label: 'Amount due',      sample: '₦321,500' },
  { key: 'due_date',     label: 'Due date',        sample: '28 Apr 2025' },
  { key: 'days_overdue', label: 'Days overdue',    sample: '7' },
  { key: 'days_until',   label: 'Days until due',  sample: '3' },
  { key: 'invoice_no',   label: 'Invoice number',  sample: 'INV-2025-T3-0042' },
  { key: 'term',         label: 'Term',            sample: '2024/2025 — Third Term' },
  { key: 'school_name',  label: 'School name',     sample: 'Greenfield College' },
  { key: 'pay_link',     label: 'Payment link',    sample: 'pay.schoolpay.ng/gci' },
  { key: 'balance',      label: 'Balance remaining', sample: '₦66,500' },
];

// ── Phases & default templates ───────────────────────────────────────────────
// Each reminder stage is anchored to the due date by an offset (in days).
// Negative = before due, 0 = on due date, positive = after (escalating).
export const PHASES = {
  before: { label: 'Before due date', tone: 'Courtesy',   toneColor: 'sky',   desc: 'A friendly heads-up so parents can plan ahead.' },
  on:     { label: 'On due date',     tone: 'Neutral',    toneColor: 'amber', desc: 'A clear notice that payment is due today.' },
  after:  { label: 'After due date',  tone: 'Escalating', toneColor: 'coral', desc: 'Firm follow-ups when a parent has not paid.' },
};

// Default template set. Each: id, phase, offset(days from due), channel, subject(email), body.
export const DEFAULT_TEMPLATES = [
  // ── BEFORE — courtesy tone ──
  { id: 'pre-3', phase: 'before', offset: -3, channel: 'whatsapp',
    subject: '',
    body: 'Hello {{guardian}}, a friendly reminder that {{amount_due}} for {{students}} is due on {{due_date}} ({{days_until}} days away). You can pay anytime at {{pay_link}}. Thank you — {{school_name}}.' },

  // ── ON — neutral tone ──
  { id: 'due-0', phase: 'on', offset: 0, channel: 'whatsapp',
    subject: '',
    body: 'Dear {{guardian}}, {{amount_due}} for {{students}} is due today, {{due_date}}. Please complete payment at {{pay_link}} to keep the account up to date. Thank you — {{school_name}}.' },

  // ── AFTER — escalating tone, three rungs ──
  { id: 'post-3', phase: 'after', offset: 3, channel: 'whatsapp',
    subject: '',
    body: 'Dear {{guardian}}, our records show {{amount_due}} for {{students}} became due on {{due_date}} and is now {{days_overdue}} days overdue. Kindly settle at {{pay_link}} to avoid late fees. Thank you.' },
  { id: 'post-7', phase: 'after', offset: 7, channel: 'sms',
    subject: '',
    body: '{{school_name}}: {{amount_due}} for {{students}} is {{days_overdue}} days overdue. Please pay now at {{pay_link}} to avoid a late charge.' },
  { id: 'post-14', phase: 'after', offset: 14, channel: 'email',
    subject: 'Final notice — outstanding fees for {{students}}',
    body: 'Dear {{guardian}},\n\nThis is a final notice. {{amount_due}} for {{students}} ({{term}}) became due on {{due_date}} and is now {{days_overdue}} days overdue.\n\nPlease settle this balance immediately at {{pay_link}} to avoid disruption to your child’s schooling. If you have already paid, kindly disregard this message.\n\nWith thanks,\nThe Bursary, {{school_name}}' },
];

// Event-triggered parent messages (not schedule-based). Fired by invoice issue
// and payment receipt — the outbound twin of the in-app staff notifications.
export const EVENT_TEMPLATES = [
  { id: 'invoice-issued', event: 'invoice', channel: 'whatsapp',
    subject: 'Invoice for {{students}} — {{term}}',
    body: 'Hello {{guardian}}, an invoice of {{amount_due}} for {{students}} ({{term}}) is now available, due {{due_date}}. Open it in the SkuPadi app to pay from your wallet. Thank you — {{school_name}}.' },
  { id: 'receipt', event: 'payment', channel: 'whatsapp',
    subject: 'Payment received — {{students}}',
    body: 'Thank you {{guardian}}! We’ve received your payment for {{students}}. Your balance is now {{balance}}. A receipt is available in the SkuPadi app. — {{school_name}}.' },
];

// SMS segment limit (GSM-7). Over this = multiple billed segments.
export const SMS_LIMIT = 160;

// ── Rendering ────────────────────────────────────────────────────────────────
// ctx: { guardian, students, amount_due, due_date, days_overdue, ... } values.
export function renderTemplate(text, ctx: any) {
  if (!text) return '';
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => (ctx[k] != null ? String(ctx[k]) : `{{${k}}}`));
}

// Which variables in a template won't resolve against the known vocabulary.
export function unknownVars(text) {
  const known = new Set(VARIABLES.map(v => v.key));
  const used = [...(text || '').matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]);
  return [...new Set(used.filter(u => !known.has(u)))];
}

// Build the resolution context for a family + invoice, as of `today`.
export function buildContext({ family, dueDate, invoiceNo, term, schoolName, payLink, today = new Date() }: any) {
  const due = new Date(dueDate);
  const msPerDay = 86400000;
  const daysOverdue = Math.max(0, Math.floor((+today - +due) / msPerDay));
  const daysUntil = Math.max(0, Math.ceil((+due - +today) / msPerDay));
  const studentList = family.students.length > 1
    ? family.students.slice(0, -1).join(', ') + ' and ' + family.students.slice(-1)
    : family.students[0];
  return {
    guardian: family.guardian,
    students: studentList,
    amount_due: '₦' + family.balance.toLocaleString(),
    balance: '₦' + family.balance.toLocaleString(),
    due_date: due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    days_overdue: daysOverdue,
    days_until: daysUntil,
    invoice_no: invoiceNo || 'INV-2025-T3-0042',
    term: term || '2024/2025 — Third Term',
    school_name: schoolName || 'Greenfield College International',
    pay_link: payLink || 'pay.schoolpay.ng/gci',
    _daysOverdue: daysOverdue,
    _daysUntil: daysUntil,
  };
}

// Given days-from-due (negative before, positive after), which template applies?
// Returns the template whose offset the family has most recently crossed.
export function stageForDelta(templates, deltaDays) {
  // deltaDays = today - dueDate (negative = before due)
  const sorted = [...templates].sort((a, b) => a.offset - b.offset);
  let current = null;
  for (const t of sorted) {
    if (deltaDays >= t.offset) current = t;
  }
  // before any offset reached: the earliest "before" template if within its window
  if (!current) {
    const firstBefore = sorted[0];
    if (firstBefore && deltaDays >= firstBefore.offset) return firstBefore;
    return firstBefore && firstBefore.offset < 0 ? null : sorted[0];
  }
  return current;
}
