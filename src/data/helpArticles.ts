/**
 * Help content — the single source of truth for both the in-app Help drawer and
 * the standalone public help center. Article bodies are HTML strings; in-article
 * links use data-article="id" (handled by the drawer's click delegation) rather
 * than inline onclick, so they work inside React.
 */

export interface HelpCollection { id: string; icon: string; title: string; desc: string; }
export interface HelpArticle { col: string; title: string; summary: string; body: string; related?: string[]; }

export const HELP_COLLECTIONS: HelpCollection[] = [
  { id: 'getting-started', icon: 'rocket', title: 'Getting started', desc: 'Set up your school account and learn how SkuPadi is organized.' },
  { id: 'verification', icon: 'shield', title: 'Verification & tiers', desc: 'Complete KYC and KYB verification and manage your account tier.' },
  { id: 'students', icon: 'users', title: 'Students & enrolment', desc: 'Add, import, promote, and withdraw students.' },
  { id: 'billing', icon: 'receipt', title: 'Fees, invoices & receipts', desc: 'Configure fees, issue invoices, and manage receipts.' },
  { id: 'payments', icon: 'bank', title: 'Payments & settlement', desc: 'How parents pay and how funds settle to your account.' },
  { id: 'wallet', icon: 'wallet', title: 'Wallet & payouts', desc: 'Manage your balance, withdraw funds, and review payout charges.' },
  { id: 'reconciliation', icon: 'scale', title: 'Reconciliation', desc: 'Review the daily bank match and resolve exceptions.' },
  { id: 'team', icon: 'users', title: 'Team & permissions', desc: 'Manage roles, permissions, and team activity.' },
  { id: 'security', icon: 'lock', title: 'Security', desc: 'Set up your wallet PIN and keep your funds protected.' },
];

// callout builders (technical-doc style, labelled)
const note = (t: string) => `<div class="hc-callout note"><strong>Note</strong> ${t}</div>`;
const tip = (t: string) => `<div class="hc-callout"><strong>Tip</strong> ${t}</div>`;
const good = (t: string) => `<div class="hc-callout green">${t}</div>`;
const lnk = (id: string, label: string) => `<a class="hc-inl" data-article="${id}">${label}</a>`;

export const HELP_ARTICLES: Record<string, HelpArticle> = {

  /* GETTING STARTED */
  'what-is-skupadi': { col: 'getting-started', title: 'What is SkuPadi?', summary: 'An overview of the platform and what you can do with it.',
    body: `<p class="hc-lede">SkuPadi is a fee-collection platform for Nigerian private schools. Use it to bill parents, collect payments, and settle funds to your school's bank account from a single dashboard.</p>
    <h2>Who uses SkuPadi</h2>
    <p>SkuPadi is an administrative tool licensed to the <strong>school owner</strong>, who holds primary responsibility for the school's funds. The owner adds team members — bursar, accountant, and director — each with a defined role.</p>
    <h2>What you can do</h2>
    <ul><li><strong>Bill students</strong> from a fee schedule you define.</li><li><strong>Collect payments</strong> from parents, per child.</li><li><strong>Track outstanding balances</strong> across the school.</li><li><strong>Withdraw funds</strong> to your verified settlement account.</li></ul>
    ${note('Students do not hold accounts. The verified wallet belongs to the parent; children are linked to it.')}
    <p>New here? Continue with ${lnk('onboarding', 'onboarding your school')}, then ${lnk('cbn-tiers', 'verification')}.</p>`,
    related: ['onboarding', 'cbn-tiers', 'dashboard-tour'] },

  'onboarding': { col: 'getting-started', title: 'Onboarding your school', summary: 'Set up your school identity and verification to begin collecting.',
    body: `<p class="hc-lede">Onboarding establishes your school's identity and verification record. Most schools complete it in under a day.</p>
    <h2>Complete onboarding</h2><p>To set up your school:</p>
    <ol class="hc-steps"><li>Create your owner account, then confirm your email and phone with the one-time codes.</li><li>Enter your school details: name, address, and CAC (RC) number.</li><li>Complete owner identity verification (KYC): BVN, NIN, photo ID, and a liveness check.</li><li>Complete business verification (KYB): upload your CAC certificate and MEMART.</li><li>Create your 6-digit wallet PIN.</li></ol>
    ${tip('You can begin collecting at the basic limit before every check completes. Your limit increases automatically as verification finishes.')}
    <p>Next, build your ${lnk('build-fee-schedule', 'fee schedule')} and add your ${lnk('add-students', 'students')}.</p>`,
    related: ['cbn-tiers', 'wallet-pin', 'add-students'] },

  'dashboard-tour': { col: 'getting-started', title: 'Navigating the dashboard', summary: 'Where each feature lives in the SkuPadi interface.',
    body: `<p class="hc-lede">The dashboard is organized around the flow of money: configure billing, collect payments, then withdraw funds.</p>
    <h2>Main menu</h2><ul><li><strong>Overview</strong> — collection progress and outstanding balances.</li><li><strong>Students</strong> — your roster, grouped by class.</li><li><strong>Fee schedule, Plans, Discounts, Extra charges, Services</strong> — what each student is billed.</li><li><strong>Invoices, Receipts</strong> — the documents you issue.</li><li><strong>Wallet</strong> — balance and withdrawals (owner only).</li><li><strong>Reconciliation, Transactions, Reports</strong> — your financial records.</li></ul>
    <h2>Settings</h2><p>Contains Academic setup, your profile, message templates, and invoice branding. Owner-only items include School profile, Verification, Terms, User management, and the Audit log.</p>
    ${note('A verification status badge appears in the top bar on every page, showing your current tier.')}`,
    related: ['what-is-skupadi', 'roles-overview'] },

  /* VERIFICATION */
  'cbn-tiers': { col: 'verification', title: 'Account tiers (CBN KYC)', summary: 'The three verification tiers and the limit at each.',
    body: `<p class="hc-lede">SkuPadi implements the Central Bank of Nigeria (CBN) three-tier KYC framework. Your tier is determined by how much of your verification is complete, and it sets your collection limit and payout eligibility.</p>
    <h2>Tiers and limits</h2>
    <table class="hc-kv"><tr><th>Tier</th><th>Requirements</th><th>Limit</th></tr>
    <tr><td>Tier 1</td><td>Basic details while verification completes</td><td>₦50,000</td></tr>
    <tr><td>Tier 2</td><td>BVN, NIN, CAC number, CAC certificate</td><td>₦500,000</td></tr>
    <tr><td>Tier 3</td><td>Full identity and business records, incl. proof of address</td><td>Unlimited</td></tr></table>
    ${note('Your tier attaches to you as the verified owner, not to an account. Completing a requirement upgrades your tier automatically.')}
    <p>See ${lnk('upgrade-tier', 'how to upgrade your tier')}.</p>`,
    related: ['upgrade-tier', 'what-you-need', 'verification-status'] },

  'what-you-need': { col: 'verification', title: 'Verification requirements', summary: 'The complete KYC and KYB checklist.',
    body: `<p class="hc-lede"><strong>KYC</strong> verifies your identity as the owner. <strong>KYB</strong> verifies your school as a registered entity.</p>
    <h2>Owner identity (KYC)</h2><ul><li>BVN and NIN</li><li>Government photo ID</li><li>Liveness / selfie check</li><li>Proof of residential address</li></ul>
    <p>Manage these under <strong>My Profile → Identity verification</strong>. They are private to you, not visible on the business profile.</p>
    <h2>Business (KYB)</h2><ul><li>School name and address</li><li>CAC (RC) number and TIN</li><li>CAC certificate and MEMART</li><li>Settlement account — your payout destination</li><li>Ministry of Education licence — optional; does not affect any tier</li></ul>
    ${good('Only verification status and dates are stored and shown — never the underlying numbers. BVN, NIN, and ID documents remain encrypted.')}`,
    related: ['cbn-tiers', 'upgrade-tier', 'where-docs-live'] },

  'upgrade-tier': { col: 'verification', title: 'Upgrade your tier', summary: 'Complete the remaining requirements to raise your limit.',
    body: `<p class="hc-lede">You do not apply to upgrade. Complete the outstanding requirements and SkuPadi raises your tier automatically.</p>
    <h2>Use the upgrade checklist</h2>
    <ol class="hc-steps"><li>Open <strong>Verification &amp; compliance</strong> from Settings, or select the status badge in the top bar.</li><li>Review the <strong>Upgrade to Tier N</strong> card — it shows the limit you unlock and a checklist.</li><li>For an outstanding item, select <strong>Complete</strong> to go to the right page.</li><li>When the final requirement is verified, your tier upgrades automatically.</li></ol>
    ${tip('The Overview also shows a compact prompt naming your single next step.')}
    <h2>Resolving a rejected item</h2><p>A rejected document displays the reason and a prompt to re-submit. Your current verified status remains in effect until the new copy is approved.</p>`,
    related: ['cbn-tiers', 'what-you-need', 'verification-status'] },

  'verification-status': { col: 'verification', title: 'Check your verification status', summary: 'Where to view whether your school is verified.',
    body: `<p class="hc-lede">Your verification status is visible from any page.</p>
    <h2>Status badge</h2><p>A badge in the top bar — and on your School Profile — shows one of:</p>
    <ul><li><strong>Verified</strong> — fully verified at Tier 3.</li><li><strong>Verification pending / Tier N</strong> — in progress, with your tier and progress.</li><li><strong>Action needed</strong> — an item was rejected and needs attention.</li></ul>
    ${note('The badge, the Overview prompt, and the Verification checklist all read from the same record, so they always agree.')}`,
    related: ['cbn-tiers', 'upgrade-tier'] },

  'where-docs-live': { col: 'verification', title: 'Where your documents are stored', summary: 'Why personal and business documents are kept separately.',
    body: `<p class="hc-lede">SkuPadi stores your <strong>personal</strong> identity documents separately from your <strong>school's</strong> business documents.</p>
    <h2>Document locations</h2><ul><li><strong>My Profile → Identity verification</strong> — personal KYC: photo ID and proof of address. Private to you.</li><li><strong>School Profile → Business documents</strong> — KYB: CAC certificate, MEMART, optional MoE licence.</li></ul>
    <h2>Why they are separate</h2><p>Your home address and government ID are personal data and should not sit on a business profile you may later grant staff access to.</p>
    ${good('Replacing a verified document submits the new copy for re-verification. The current copy stays valid until approved.')}`,
    related: ['what-you-need', 'cbn-tiers'] },

  /* STUDENTS */
  'add-students': { col: 'students', title: 'Add students', summary: 'Add students individually or import a class list.',
    body: `<p class="hc-lede">Add students one at a time, or import an entire roster from a spreadsheet.</p>
    <h2>Add a single student</h2><p>On <strong>Students</strong>, select <strong>Add student</strong> and enter the name, class, and guardian contact.</p>
    <h2>Import a class list</h2>
    <ol class="hc-steps"><li>On the Students page, select <strong>Import</strong>.</li><li>Download the template, complete it, and upload the file.</li><li>Review the preview — duplicates and missing fields are flagged before saving.</li><li>Confirm to add all students.</li></ol>
    ${tip('Mark boarders during import. Boarding status determines whether boarding fees and day-only services apply.')}`,
    related: ['promote-students', 'withdraw-student'] },

  'promote-students': { col: 'students', title: 'Promote students', summary: 'Move students to the next class at the start of a session.',
    body: `<p class="hc-lede">At the start of a new session, promote students so their class and applicable fees update together.</p>
    <h2>Promote students</h2><p>Use the <strong>Promote</strong> tool on the Students page. Promote an entire class at once, hold back individuals, or mark final-year students as graduated.</p>
    ${note('Promotion changes which fees apply, because the fee schedule is per class. Review your fee schedule for the new session first.')}`,
    related: ['add-students', 'withdraw-student', 'build-fee-schedule'] },

  'withdraw-student': { col: 'students', title: 'Withdraw a student', summary: 'Record a mid-term withdrawal with a pro-rata calculation.',
    body: `<p class="hc-lede">When a student leaves partway through a term, SkuPadi calculates a pro-rata position based on weeks attended.</p>
    <h2>Record a withdrawal</h2><p>Open the student record and select <strong>Withdraw</strong>. Enter the weeks attended; SkuPadi calculates the pro-rata portion against payments received.</p>
    ${note('A withdrawn student is removed from active figures and defaulter lists, but the records are retained.')}`,
    related: ['add-students', 'promote-students'] },

  /* BILLING */
  'build-fee-schedule': { col: 'billing', title: 'Build your fee schedule', summary: 'Define tuition and other fees per class.',
    body: `<p class="hc-lede">The fee schedule defines what each class is charged. SkuPadi uses it to generate every student's bill, so configure it before issuing invoices.</p>
    <h2>Define fees</h2><p>On <strong>Fee schedule</strong>, add each fee with a per-class amount and, where relevant, a boarding surcharge. Scope a fee to all classes or to a band such as JSS or SS.</p>
    <h2>Other billing components</h2><ul><li><strong>Payment plans</strong> — instalments against milestones.</li><li><strong>Discounts &amp; waivers</strong> — reduce a specific student's bill.</li><li><strong>Extra charges</strong> — one-off levies on selected students.</li><li><strong>Services</strong> — opt-in subscriptions such as transport or meals.</li></ul>
    ${tip('A class is a selector; the student is the billed unit. For extra charges and services you choose exactly which students are included.')}`,
    related: ['invoice-types', 'discounts-services'] },

  'discounts-services': { col: 'billing', title: 'Discounts, extra charges & services', summary: 'How each adjustment changes a student\'s bill.',
    body: `<p class="hc-lede">Three components adjust a student's bill beyond core tuition. Each is billed as its own invoice line.</p>
    <h2>Discounts &amp; waivers</h2><p>Apply a percentage or fixed reduction to a specific student — for siblings, scholarships, or staff children. Each records a reason and approver.</p>
    <h2>Extra charges</h2><p>One-off levies applied to a roster you select. Choose the class, then the specific students.</p>
    <h2>Services</h2><p>Opt-in subscriptions priced per route or plan. Assign each student to the services they use.</p>
    ${note('Because each component is a separate invoice line, parents and your records see an itemized breakdown.')}`,
    related: ['build-fee-schedule', 'invoice-types'] },

  'invoice-types': { col: 'billing', title: 'Invoice types & issuing invoices', summary: 'The three invoice types and how to issue them.',
    body: `<p class="hc-lede">SkuPadi separates a student's bill into three invoice types so each category is tracked and paid independently.</p>
    <h2>Invoice types</h2><ul><li><strong>Essential</strong> — tuition and core fees owed by every enrolled student.</li><li><strong>Services</strong> — one consolidated invoice for a student's services.</li><li><strong>Levy</strong> — one invoice per extra charge.</li></ul>
    <h2>Issue invoices</h2><p>SkuPadi captures a snapshot of the bill when you issue, so the invoice does not change if you later edit a fee. View by type, or grouped per student in the <strong>By student</strong> view.</p>
    ${good('The sum of the separate invoices equals the student\'s full bill.')}`,
    related: ['build-fee-schedule', 'receipts', 'discounts-services'] },

  'receipts': { col: 'billing', title: 'Receipts', summary: 'How receipts are issued and what they contain.',
    body: `<p class="hc-lede">When a payment is confirmed, SkuPadi issues a numbered, immutable receipt automatically.</p>
    <h2>Receipt contents</h2><p>Each receipt carries a unique RCP number, the amount paid, the resulting balance, the method, and the date, under your school's branding. Download as PDF or re-send to a parent.</p>
    ${note('Receipts cannot be edited. A refund is recorded as a separate, numbered credit note, so records always reconcile.')}`,
    related: ['invoice-types', 'how-settlement-works'] },

  /* PAYMENTS */
  'how-parents-pay': { col: 'payments', title: 'How parents pay', summary: 'The parent side of a SkuPadi payment.',
    body: `<p class="hc-lede">Parents pay for each child against the invoice you issue, from their own device. They do not need access to your dashboard.</p>
    <h2>Payment flow</h2><p>Each child's invoice reaches the parent as a linked payment card. The parent pays into the school's account through SkuPadi's bank partner. A parent with several children is verified once.</p>
    ${note('Because a minor cannot complete KYC, the verified wallet belongs to the parent, and children are linked to it.')}`,
    related: ['how-settlement-works', 'receipts'] },

  'how-settlement-works': { col: 'payments', title: 'How settlement works', summary: 'Payments confirm and settle automatically — no manual approval.',
    body: `<p class="hc-lede">Payments are confirmed automatically by your bank. Neither you nor your staff approve them manually. The bank is the authoritative source for whether funds arrived.</p>
    <h2>From payment to available funds</h2>
    <ol class="hc-steps"><li>A parent pays. Your bank notifies SkuPadi when funds are received.</li><li>The payment appears as <strong>pending clearing</strong> — recorded, not yet withdrawable.</li><li>When funds settle (same-day to T+1), they move to <strong>available</strong> automatically.</li><li>The invoice is marked paid and a receipt is issued — no manual step.</li></ol>
    ${good('A parent who has paid is never left waiting for a staff member to approve the payment.')}
    <h2>Do staff confirm payments?</h2><p>No. The only manual task is ${lnk('what-is-reconciliation', 'reconciliation')} — reviewing exceptions where platform and bank disagree — handled by the accountant or owner, not the bursar.</p>`,
    related: ['what-is-reconciliation', 'wallet-balances', 'receipts'] },

  /* WALLET */
  'wallet-balances': { col: 'wallet', title: 'Wallet balances', summary: 'What available, ledger, and pending balances mean.',
    body: `<p class="hc-lede">The wallet shows one balance in three parts that describe the stage your funds are at as they settle.</p>
    <h2>Balance definitions</h2><ul><li><strong>Available balance</strong> — cleared funds, ready to withdraw.</li><li><strong>Ledger balance</strong> — total received, including amounts not yet cleared.</li><li><strong>Pending clearing</strong> — received but still settling at your bank.</li></ul>
    <p>The relationship is: <strong>Available + Pending = Ledger</strong>.</p>
    ${note('Pending funds clear automatically once your bank settles them. There is no manual confirmation step.')}`,
    related: ['how-settlement-works', 'withdraw-funds', 'payout-fees'] },

  'withdraw-funds': { col: 'wallet', title: 'Withdraw funds to your bank', summary: 'Pay out your available balance to your settlement account.',
    body: `<p class="hc-lede">Withdrawals are paid only to your school's verified settlement account — the KYB-locked payout account. This prevents funds being redirected.</p>
    <h2>Before you withdraw</h2><p>You must be the owner, have a positive available balance, and be at a tier with payouts enabled.</p>
    <h2>Make a withdrawal</h2>
    <ol class="hc-steps"><li>On the <strong>Wallet</strong>, select <strong>Withdraw funds</strong>.</li><li>Enter the amount. The full fee breakdown and total are shown before you continue.</li><li>Confirm the beneficiary — the account name is resolved and shown to verify.</li><li>Authorize with your wallet PIN. Larger amounts also require a one-time code.</li><li>The payout is submitted with a reference and settles shortly after.</li></ol>
    <h2>Track a payout</h2><p>A payout moves through <strong>initiated → processing → settled</strong>, visible in Recent movements and the Transactions table.</p>`,
    related: ['payout-fees', 'wallet-balances', 'wallet-pin'] },

  'payout-fees': { col: 'wallet', title: 'Payout fees, statutory levy & VAT', summary: 'The exact cost of a withdrawal.',
    body: `<p class="hc-lede">Each payout carries a defined set of charges, itemized on the payout screen and on your receipt.</p>
    <h2>Charges</h2>
    <table class="hc-kv"><tr><th>Charge</th><th>Applies</th><th>Amount</th></tr>
    <tr><td>Processing fee</td><td>Every payout</td><td>₦100</td></tr>
    <tr><td>Statutory levy (EMTL)</td><td>Payouts of ₦10,000 and above</td><td>₦50</td></tr>
    <tr><td>VAT</td><td>Every payout (7.5% of the processing fee)</td><td>₦7.50</td></tr></table>
    <p>A payout under ₦10,000 costs <strong>₦107.50</strong> in fees; ₦10,000 or more costs <strong>₦157.50</strong>.</p>
    ${note('EMTL is a government charge on electronic transfers of ₦10,000 and above. VAT is calculated on the processing fee, not the levy.')}
    <h2>How fees are applied</h2><p>Fees are charged on top of the amount: the full amount reaches your bank, and your wallet is debited the amount plus fees. Each fee appears as a separate, linked line in your Transactions table.</p>`,
    related: ['withdraw-funds', 'wallet-balances'] },

  /* RECONCILIATION */
  'what-is-reconciliation': { col: 'reconciliation', title: 'About reconciliation', summary: 'The daily match between SkuPadi and your bank.',
    body: `<p class="hc-lede">Reconciliation is an automated daily check that compares what SkuPadi recorded against what your bank settled. You are involved only when the two disagree.</p>
    <h2>The daily match</h2><p>Each day, SkuPadi compares its records against your bank's settlement file. Entries that agree clear automatically and need no action.</p>
    <h2>Exception types</h2><ul><li><strong>Pending</strong> — recorded but not yet in the bank file (normal lag).</li><li><strong>Amount mismatch</strong> — the amounts differ.</li><li><strong>Webhook, no settlement</strong> — a payment the bank never settled. Review closely.</li></ul>
    ${good('Your task here is exception handling, not payment approval.')}`,
    related: ['how-settlement-works', 'who-reconciles'] },

  'who-reconciles': { col: 'reconciliation', title: 'Who can resolve reconciliation', summary: 'Which roles handle exceptions, and why.',
    body: `<p class="hc-lede">Resolving reconciliation exceptions is restricted to the <strong>owner</strong> and the <strong>accountant</strong>.</p>
    <h2>Why the bursar is excluded</h2><p>The bursar runs day-to-day collections. Assigning reconciliation to a different role ensures the person operating collections is not also the one confirming funds matched the bank — a control against error and fraud.</p>
    ${note('For the full breakdown of role permissions, see Roles & permissions.')}`,
    related: ['what-is-reconciliation', 'roles-overview'] },

  /* TEAM */
  'roles-overview': { col: 'team', title: 'Roles & permissions', summary: 'What the owner, director, bursar, and accountant can do.',
    body: `<p class="hc-lede">SkuPadi uses four fixed roles with defined boundaries. The separation of duties is a safety feature.</p>
    <h2>Role permissions</h2>
    <table class="hc-kv"><tr><th>Role</th><th>Permissions</th><th>Wallet</th></tr>
    <tr><td>Owner</td><td>Full access, incl. wallet and user management</td><td>Full</td></tr>
    <tr><td>Director</td><td>Approvals and read access; no money movement</td><td>None</td></tr>
    <tr><td>Bursar</td><td>Full day-to-day operations: fees, invoices, students</td><td>None</td></tr>
    <tr><td>Accountant</td><td>Read, export, and resolve reconciliation</td><td>None</td></tr></table>
    ${note('Only the owner can access the wallet. This keeps control of funds with the person ultimately accountable.')}`,
    related: ['who-reconciles', 'sessions'] },

  'sessions': { col: 'team', title: 'Team activity & sessions', summary: 'Review team actions and manage active sessions.',
    body: `<p class="hc-lede">Under User management, the Activity &amp; sessions tab records what your team has done and where they are signed in.</p>
    <h2>Activity timeline</h2><p>Filter by user, action type, or date to see who changed what and when, drawn from the permanent audit log.</p>
    <h2>Devices and sessions</h2><p>Review recent sign-ins with device, location, and IP, and <strong>revoke</strong> a session if anything looks unusual.</p>
    ${note('Device and location are captured securely at sign-in and shown for your security review.')}`,
    related: ['roles-overview'] },

  /* SECURITY */
  'wallet-pin': { col: 'security', title: 'Set up your wallet PIN', summary: 'Create the 6-digit PIN that authorizes payouts.',
    body: `<p class="hc-lede">Your wallet is protected by a 6-digit PIN that only you set. It unlocks the wallet and authorizes every payout.</p>
    <h2>First-time setup</h2>
    <ol class="hc-steps"><li>Re-enter your account password to confirm your identity.</li><li>Enter the one-time code sent to your email and phone.</li><li>Create your 6-digit PIN and confirm it.</li></ol>
    ${tip('Avoid sequences and repeated digits, such as 123456 or 000000. SkuPadi rejects weak PINs.')}
    <h2>Subsequent access</h2><p>On later visits, enter your PIN to open the wallet. After three incorrect attempts, the PIN locks briefly.</p>`,
    related: ['forgot-pin', 'withdraw-funds'] },

  'forgot-pin': { col: 'security', title: 'Reset a forgotten wallet PIN', summary: 'Reset your PIN securely, with a withdrawal cool-down.',
    body: `<p class="hc-lede">A forgotten PIN cannot be recovered — it is never stored in readable form — but you can set a new one after confirming your identity.</p>
    <h2>Reset your PIN</h2>
    <ol class="hc-steps"><li>On the wallet PIN screen, select <strong>Forgot PIN?</strong></li><li>Enter both the code sent to your email and the code sent to your phone.</li><li>Set your new 6-digit PIN.</li></ol>
    ${note('Requiring both channels protects against SIM-swap attacks. Someone who controls only your phone number cannot reset your PIN.')}
    <h2>Security cool-down</h2><p>After a reset, withdrawals are held for a short period while collection continues as normal — time to respond to the "PIN changed" alert before any funds can leave.</p>`,
    related: ['wallet-pin', 'withdraw-funds'] },
};

// Map app page id → the help collection most relevant to it (contextual surfacing)
export const PAGE_HELP_CONTEXT: Record<string, string> = {
  overview: 'getting-started',
  students: 'students',
  fees: 'billing', plans: 'billing', discounts: 'billing', extracharges: 'billing', services: 'billing',
  invoices: 'billing', receipts: 'billing', invoiceconfig: 'billing',
  wallet: 'wallet', transactions: 'payments',
  reconciliation: 'reconciliation',
  reports: 'getting-started',
  verification: 'verification', schoolprofile: 'verification', profile: 'verification',
  users: 'team', audit: 'team',
  reminders: 'getting-started', templates: 'getting-started', outbox: 'getting-started',
  academic: 'getting-started', terms: 'getting-started',
};

export function helpArticlesIn(colId: string): [string, HelpArticle][] {
  return Object.entries(HELP_ARTICLES).filter(([, a]) => a.col === colId);
}

export function searchHelp(q: string): { id: string; article: HelpArticle }[] {
  const query = q.trim().toLowerCase();
  if (query.length < 2) return [];
  const terms = query.split(/\s+/);
  return Object.entries(HELP_ARTICLES)
    .map(([id, a]) => {
      const text = `${a.title} ${a.summary} ${a.body.replace(/<[^>]+>/g, ' ')}`.toLowerCase();
      let score = 0;
      terms.forEach(t => {
        if (a.title.toLowerCase().includes(t)) score += 5;
        if (a.summary.toLowerCase().includes(t)) score += 3;
        if (text.includes(t)) score += 1;
      });
      return { id, article: a, score };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ id, article }) => ({ id, article }));
}
