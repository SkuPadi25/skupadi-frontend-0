export const CLASSES = ['JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3'];

export const PLAN_COLORS = ['#1a356b', '#e8a020', '#5b3fb5'];

export const CAT_META = {
  Tuition: { dot: '#1a356b', badge: 'badge-green' },
  Levy:    { dot: '#5b3fb5', badge: 'badge-purple' },
  Exam:    { dot: '#e8a020', badge: 'badge-amber' },
  Other:   { dot: '#6b7280', badge: 'badge-gray' },
};

export const ADJ_META = {
  scholarship:  { dot: '#1a6fa8', badge: 'badge-sky',    label: 'Scholarship' },
  bursary:      { dot: '#5b3fb5', badge: 'badge-purple',  label: 'Bursary' },
  sibling:      { dot: '#e8a020', badge: 'badge-amber',   label: 'Sibling discount' },
  staff_waiver: { dot: '#1a356b', badge: 'badge-green',   label: 'Staff waiver' },
  other:        { dot: '#6b7280', badge: 'badge-gray',    label: 'Other' },
};

// Grouped, role-aware navigation. Items follow the lifecycle of a fee:
// set up who/what is billed → bill → collect & handle money → chase & report →
// configure. A group is hidden entirely if the current role can see none of its
// items. ownerOnly items are ABSENT for staff (not greyed) — PRD §3/§16.
export const NAV_GROUPS = [
  { label: null, items: [
    { id: 'overview', label: 'Overview' },
  ] },
  { label: 'People', items: [
    { id: 'students', label: 'Students' },
  ] },
  { label: 'Billing setup', items: [
    { id: 'fees', label: 'Fee schedule' },
    { id: 'plans', label: 'Payment plans' },
    { id: 'discounts', label: 'Discounts & waivers' },
    { id: 'extracharges', label: 'Extra charges' },
    { id: 'services', label: 'Services' },
  ] },
  { label: 'Billing', items: [
    { id: 'invoices', label: 'Invoices' },
    { id: 'receipts', label: 'Receipts' },
  ] },
  { label: 'Money', items: [
    { id: 'transactions', label: 'Collections' },
    { id: 'wallet', label: 'Wallet', ownerOnly: true },
    { id: 'reconciliation', label: 'Reconciliation', roles: ['owner', 'accountant'] },
  ] },
  { label: 'Communication', items: [
    { id: 'reminders', label: 'Reminders' },
    { id: 'outbox', label: 'Message outbox' },
  ] },
  { label: 'Insights', items: [
    { id: 'reports', label: 'Reports' },
  ] },
  { label: 'Account', items: [
    { id: 'profile', label: 'My profile' },
  ] },
  { label: 'Configuration', items: [
    { id: 'academic', label: 'Academic setup' },
    { id: 'invoiceconfig', label: 'Invoice & receipt setup' },
    { id: 'templates', label: 'Message templates' },
  ] },
  { label: 'Administration', items: [
    { id: 'schoolprofile', label: 'School profile', ownerOnly: true },
    { id: 'verification', label: 'Verification & compliance', ownerOnly: true },
    { id: 'users', label: 'User management', ownerOnly: true },
    { id: 'audit', label: 'Audit log', ownerOnly: true },
    { id: 'terms', label: 'Terms & history', ownerOnly: true },
  ] },
];

// Flat list kept for any code that still references NAV (page ids, titles).
export const NAV = NAV_GROUPS.flatMap(g => g.items);

export const PAGE_TITLES = {
  overview:      { title: 'Overview',                  subtitle: 'Your school’s money at a glance — collections, balances, and what needs attention.' },
  students:      { title: 'Students',                  subtitle: 'Enrol, import, and manage students and their parent/guardian contacts.' },
  fees:          { title: 'Fee schedule',             subtitle: 'Set the tuition and fee structure that every bill is built from.' },
  academic:      { title: 'Academic setup',           subtitle: 'Define your classes and structure — the foundation for billing and enrolment.' },
  plans:         { title: 'Payment plans',            subtitle: 'Offer instalment options so parents can pay in scheduled milestones.' },
  discounts:     { title: 'Discounts & waivers',      subtitle: 'Set the term’s discount policy and approve exception requests.' },
  extracharges:  { title: 'Extra charges',            subtitle: 'Add one-off levies and charges to selected classes or students.' },
  services:      { title: 'Services',                 subtitle: 'Manage optional services like transport and meals that parents opt into.' },
  invoices:      { title: 'Invoices',                 subtitle: 'Generate, send, and track each student’s bill for the term.' },
  receipts:      { title: 'Receipts',                 subtitle: 'Every payment’s numbered receipt — view, re-send, or refund.' },
  invoiceconfig: { title: 'Invoice & receipt setup',  subtitle: 'Brand your invoices and receipts — logo, colours, letterhead, and watermark.' },
  wallet:        { title: 'Wallet',                   subtitle: 'Your collected funds, available balance, and withdrawals to your bank.' },
  reconciliation:{ title: 'Reconciliation & settlement', subtitle: 'Match incoming payments against the bank and resolve exceptions.' },
  transactions:  { title: 'Collections',               subtitle: 'Every fee payment received from parents.' },
  reports:       { title: 'Reports',                  subtitle: 'Collection, defaulter, financial, and settlement reports for the term.' },
  terms:         { title: 'Terms & history',          subtitle: 'Close the current term, carry balances forward, and review past terms.' },
  schoolprofile: { title: 'School profile',           subtitle: 'Your institution’s identity, contact, and uploaded documents.' },
  verification:  { title: 'Verification & compliance', subtitle: 'Your KYB/KYC status and the tier that sets your collection limits.' },
  audit:         { title: 'Audit log',                subtitle: 'An append-only record of every significant action, for accountability.' },
  reminders:     { title: 'Payment reminders',        subtitle: 'Chase outstanding balances with scheduled, escalating reminders.' },
  outbox:        { title: 'Message outbox',           subtitle: 'Every message sent to parents, with its delivery status.' },
  templates:     { title: 'Message templates',        subtitle: 'Edit the wording and timing of parent messages across channels.' },
  users:         { title: 'User management',          subtitle: 'Invite staff and manage their roles and access.' },
  profile:       { title: 'My profile',               subtitle: 'Your personal account, security, and sign-in settings.' },
};

export const TERM_LABEL = '2024/2025 — Third Term';
export const BANK_NAME  = 'Wema Bank';

// ── Role-based access (demo) ────────────────────────────────────────────────
// Wallet: owner only (PRD §3). Reconciliation: all can VIEW, only owner +
// accountant can RESOLVE exceptions (PRD §11 / separation of duties — the
// bursar who records payments must not also clear the discrepancies on them).
// ── Role capability model ──────────────────────────────────────────────────
// Editors (change operational data & config): owner, bursar.
// Viewers (read-only + special powers): director (approvals), accountant
// (reconcile + export). Owner can do everything.
export const CAN = {
  walletView:       (role: string) => role === 'owner',
  reconcileView:    (role: string) => role === 'owner' || role === 'accountant',
  reconcileResolve: (role: string) => role === 'owner' || role === 'accountant',
  operationalWrite: (role: string) => role === 'owner' || role === 'bursar',  // students, fees, invoices, config
  approveExceptions:(role: string) => role === 'owner' || role === 'director', // discount/waiver approvals
  admin:            (role: string) => role === 'owner',                        // school profile, verification, users, audit, terms
  exportData:       (_role: string) => true,                                   // any signed-in role may export what it can view
};

// ── Platform fees & subscription (the four revenue streams, PRD §20) ────────
// Streams netted per-transaction: per-payment ₦200, payout ₦100 (in useWallet).
// Streams debited at term-open: per-student subscription + features tier.
export const SUBSCRIPTION = {
  perStudentPerTerm: 140,        // stream 1 — school pays per active student / term
  featuresTier: 'Growth',        // stream 4 — tiered features subscription
  featuresPrice: 55000,          // ₦/term for the Growth tier
};
