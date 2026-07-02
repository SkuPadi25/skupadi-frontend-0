import { useState, useCallback, useEffect, useRef } from 'react';
import { PAGE_TITLES, CAN } from './constants';
import { fmt } from './utils/formatting';
import Icon from './components/Icon';
import { Sidebar, Topbar } from './components/Layout';
import HelpDrawer from './components/HelpDrawer';
import { playChime, setMuted as setSoundMuted } from './utils/sound';
import TermOpenWizard from './components/TermOpenWizard';
import CloseTermWizard from './components/CloseTermWizard';
import OnboardingFlow from './components/OnboardingFlow';
import StudentImportWizard from './components/StudentImportWizard';
import PromoteWizard from './components/PromoteWizard';
import SignIn from './components/SignIn';
import { useStudents }   from './hooks/useStudents';
import { useFees, usePlans, useLevies } from './hooks/useSchoolData';
import { useServices }  from './hooks/useServices';
import { useLedger }    from './hooks/useLedger';
import { useTermPolicy } from './hooks/useTermPolicy';
import { useInvoices }  from './hooks/useInvoices';
import { useWallet }    from './hooks/useWallet';
import { useReconciliation } from './hooks/useReconciliation';
import { useUsers }     from './hooks/useUsers';
import { useAcademicConfig } from './hooks/useAcademicConfig';
import { useInvoiceConfig } from './hooks/useInvoiceConfig';
import { useNotifications } from './hooks/useNotifications';
import { useReminders } from './hooks/useReminders';
import { useMessageTemplates } from './hooks/useMessageTemplates';
import { useOutbox } from './hooks/useOutbox';
import { useReceipts } from './hooks/useReceipts';
import { useRefunds } from './hooks/useRefunds';
import { useTerms } from './hooks/useTerms';
import { useSchoolProfile } from './hooks/useSchoolProfile';
import { useAuditLog } from './hooks/useAuditLog';
import { useSessions } from './hooks/useSessions';
import { EVENT_TEMPLATES, renderTemplate, buildContext } from './utils/messageTemplates';
import { INIT_TRANSACTIONS } from './data/transactions';

import OverviewPage      from './pages/Overview';
import StudentsPage      from './pages/Students';
import FeeSchedulePage   from './pages/FeeSchedule';
import AcademicConfigPage from './pages/AcademicConfig';
import PaymentPlansPage  from './pages/PaymentPlans';
import DiscountsPage     from './pages/Discounts';
import ExtraChargesPage  from './pages/ExtraCharges';
import ServicesPage      from './pages/Services';
import InvoicesPage      from './pages/Invoices';
import InvoiceConfigPage from './pages/InvoiceConfig';
import WalletPage        from './pages/Wallet';
import ReconciliationPage from './pages/Reconciliation';
import TransactionsPage  from './pages/Transactions';
import ReportsPage       from './pages/Reports';
import RemindersPage     from './pages/Reminders';
import MessageTemplatesPage from './pages/MessageTemplates';
import AuditLogPage      from './pages/AuditLog';
import OutboxPage        from './pages/Outbox';
import ReceiptsPage      from './pages/Receipts';
import TermsPage         from './pages/Terms';
import SchoolProfilePage from './pages/SchoolProfile';
import VerificationPage  from './pages/Verification';
import UserManagementPage from './pages/UserManagement';
import ProfilePage       from './pages/Profile';

import './styles/tokens.css';
import './styles/components.css';

export default function App() {
  const [page, setPage] = useState('overview');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [termOpen, setTermOpen] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showPromote, setShowPromote] = useState(false);

  // ── Auth & users ──────────────────────────────────────────────────────────
  const userState = useUsers();
  const currentUser = userState.currentUser;
  // The signed-in user's role is the source of truth for access.
  const role = currentUser ? currentUser.role : 'owner';

  // All state lives here, accessed via hooks
  const studentState  = useStudents();
  const feeState      = useFees();
  const planState     = usePlans();
  const levyState     = useLevies();
  const serviceState  = useServices();
  const academicState = useAcademicConfig({ students: studentState.students });
  const invoiceConfig = useInvoiceConfig();
  const notifState = useNotifications({ role });
  const transactions  = INIT_TRANSACTIONS;

  const policyState = useTermPolicy();
  const policyDiscounts = policyState.buildDiscountsMap(studentState.students);

  const ledgerState = useLedger({
    students:   studentState.students,
    fees:       feeState.fees,
    discounts:  policyDiscounts,
    levies:     levyState.levies,
    services:   serviceState.services,
    enrolments: serviceState.enrolments,
  });

  const invoiceState = useInvoices({
    ledger:   ledgerState.ledger,
    students: studentState.students,
    plans:    planState.plans,
  });

  const walletState = useWallet();

  // Reminders — the defaulter chase-list, reads bills via the ledger.
  const reminderState = useReminders({ students: studentState.students, billFor: ledgerState.billFor });
  // Message templates — shared template + due-date-anchored schedule engine.
  const templateState = useMessageTemplates();
  const auditState = useAuditLog();
  const sessionState = useSessions();
  const outbox = useOutbox({ fallbackToSms: true });
  const receiptState = useReceipts();
  const refundState = useRefunds();
  const termsState = useTerms();
  const schoolProfile = useSchoolProfile();
  const [showCloseTerm, setShowCloseTerm] = useState(false);

  const reconState = useReconciliation({
    movements: walletState.movements,
    onResolve: () => walletState.clearAllPending(),
  });

  const onSendInvoice = useCallback((invId) => {
    const inv = invoiceState.invoices.find(i => i.id === invId);
    invoiceState.sendInvoice(invId);
    const stu = inv && studentState.students.find(s => s.id === inv.studentId);
    if (inv && stu) {
      const tpl: any = EVENT_TEMPLATES.find(t => t.id === 'invoice-issued');
      const ctx = buildContext({
        family: { guardian: stu.guardian, students: [inv.studentName], balance: inv.totalDue - inv.amountPaid },
        dueDate: inv.dueDate, invoiceNo: inv.id,
      });
      outbox.send({
        to: stu.guardian, phone: stu.phone, channel: tpl.channel,
        subject: renderTemplate(tpl.subject, ctx), body: renderTemplate(tpl.body, ctx),
        kind: 'invoice', meta: { invoiceId: inv.id },
      });
      auditState.log('messaging', 'Invoice sent to parent', `${inv.studentName} · ${inv.id}`, currentUser?.name || 'System');
    }
  }, [invoiceState, studentState.students, outbox, auditState, currentUser]);

  // Issue consolidated SERVICES invoices to all enrolled students
  const issueServices = useCallback(() => {
    const enrolledIds = studentState.students
      .filter(s => (serviceState.enrolments[s.id] || []).length > 0)
      .map(s => s.id);
    const created = invoiceState.issueServicesInvoices(enrolledIds, { dueDate: '2025-04-28' });
    auditState.log('billing', 'Issued services invoices', `${created.length} student${created.length !== 1 ? 's' : ''}`, currentUser?.name || 'Owner');
    notifState.push({ kind: 'system', audience: ['owner', 'bursar', 'accountant'], link: 'invoices',
      title: 'Services invoices issued', body: `${created.length} consolidated services invoice${created.length !== 1 ? 's' : ''} issued to enrolled students.` });
    return created;
  }, [studentState.students, serviceState.enrolments, invoiceState, auditState, notifState, currentUser]);

  // Issue ONE levy's invoice to its assigned roster
  const issueLevy = useCallback((levy) => {
    const created = invoiceState.issueLevyInvoice(levy.id, levy.name, levy.assignedTo || [], { dueDate: levy.dueDate });
    auditState.log('billing', 'Issued extra-charge invoice', `${levy.name} · ${created.length} student${created.length !== 1 ? 's' : ''}`, currentUser?.name || 'Owner');
    notifState.push({ kind: 'system', audience: ['owner', 'bursar', 'accountant'], link: 'invoices',
      title: 'Extra-charge invoice issued', body: `${levy.name} issued to ${created.length} assigned student${created.length !== 1 ? 's' : ''}.` });
    return created;
  }, [invoiceState, auditState, notifState, currentUser]);

  const payInvoice = useCallback((invId, amount) => {
    const inv = invoiceState.invoices.find(i => i.id === invId);
    invoiceState.simulatePayment(invId, amount);
    if (inv) {
      const pay = amount == null ? (inv.totalDue - inv.amountPaid) : amount;
      walletState.receivePayment({
        amount: pay,
        studentName: inv.studentName,
        label: `Payment — ${inv.studentName} (${inv.id})`,
        invoiceId: inv.id,
      });
      notifState.push({
        kind: 'payment', audience: ['owner', 'bursar', 'accountant'], link: 'transactions',
        title: 'Payment received', body: `${fmt(pay)} received for ${inv.studentName}.`,
      });
      auditState.log('payment', 'Payment received', `${fmt(pay)} · ${inv.studentName} (${inv.id})`, currentUser?.name || 'System');

      // Outbound receipt to the parent (the event-message twin of the staff bell)
      const stu = studentState.students.find(s => s.id === inv.studentId);
      if (stu) {
        const remaining = Math.max(0, inv.totalDue - inv.amountPaid - pay);
        // Issue the immutable receipt record first
        const receipt = receiptState.issue({
          invoiceId: inv.id, studentId: stu.id, studentName: inv.studentName,
          guardian: stu.guardian, cls: stu.cls, amount: pay,
          invoiceTotal: inv.totalDue, balanceAfter: remaining,
        });
        const tpl: any = EVENT_TEMPLATES.find(t => t.id === 'receipt');
        const ctx = buildContext({
          family: { guardian: stu.guardian, students: [inv.studentName], balance: remaining },
          dueDate: inv.dueDate, invoiceNo: inv.id,
        });
        ctx.balance = '₦' + remaining.toLocaleString();
        outbox.send({
          to: stu.guardian, phone: stu.phone, channel: tpl.channel,
          subject: renderTemplate(tpl.subject, ctx), body: renderTemplate(tpl.body, ctx),
          kind: 'receipt', meta: { invoiceId: inv.id, receiptId: receipt.id },
        });
      }
    }
  }, [invoiceState, walletState, notifState, auditState, currentUser, studentState.students, outbox, receiptState]);

  // A payout was authorised — record it in the audit trail and notify. The
  // movement (with reference + full fee breakdown) is the receipt source.
  const onPayout = useCallback((res: any) => {
    const ref = res?.reference || '—';
    const amt = res?.amount || 0;
    const fees = res?.fees;
    const feeNote = fees ? ` · fees ${fmt(fees.totalFees)} (processing ${fmt(fees.processingFee)}${fees.statutoryFee ? `, levy ${fmt(fees.statutoryFee)}` : ''}${fees.vat ? `, VAT ${fmt(fees.vat)}` : ''})` : '';
    auditState.log('payout', 'Payout authorised', `${fmt(amt)} → settlement account · ${ref}${feeNote}`, currentUser?.name || 'Owner');
    notifState.push({
      kind: 'payout', audience: ['owner'], link: 'wallet',
      title: 'Payout submitted', body: `${fmt(amt)} on its way to your settlement account (${ref}).`,
    });
  }, [auditState, notifState, currentUser]);

  const openTerm = useCallback(() => {
    policyState.activate();
    invoiceState.generateDrafts(studentState.students.map(s => s.id), { dueDate: '2025-04-28' });
    setTermOpen(true);
    auditState.log('config', 'Opened term', `${studentState.students.length} bills generated`, currentUser?.name || 'Owner');
  }, [policyState, invoiceState, studentState.students, auditState, currentUser]);

  const handleCloseTerm = useCallback(({ billed, collected }) => {
    const roster = studentState.students
      .filter(s => !['withdrawn', 'graduated'].includes(s.lifecycle ?? ''))
      .map(s => ({ ...s, total: ledgerState.billFor(s).total, balance: Math.max(0, ledgerState.billFor(s).total - s.paid) }));
    const closingLabel = termsState.activeTerm?.label || 'previous term';
    const { arrears, arrearsOut } = termsState.closeTerm({ roster, billed, collected });

    // Carry each student's outstanding balance forward as a single lump line
    arrears.forEach(a => {
      ledgerState.addItem({
        studentId: a.studentId, type: 'charge',
        label: `Brought forward (${closingLabel})`,
        amount: a.amount, direction: 'debit', addedBy: 'rollover',
      });
    });

    setTermOpen(false);
    setShowCloseTerm(false);
    auditState.log('config', 'Closed term & rolled forward', `${closingLabel} · ${fmt(arrearsOut)} carried for ${arrears.length} students`, currentUser?.name || 'Owner');
    notifState.push({ kind: 'system', audience: ['owner', 'bursar', 'accountant'], link: 'terms',
      title: 'Term closed', body: `${closingLabel} closed. ${fmt(arrearsOut)} in arrears carried forward to the new term.` });
  }, [studentState.students, ledgerState, termsState, auditState, notifState, currentUser]);

  // Keep the sound utility's mute flag in sync with the UI toggle.
  useEffect(() => { setSoundMuted(!soundOn); }, [soundOn]);

  // Play a chime when a new notification arrives — but never on the initial
  // seeded set (prime the ref on first render so only later additions ring).
  const prevNotifCount = useRef<number | null>(null);
  useEffect(() => {
    const n = notifState.feed.length;
    if (prevNotifCount.current === null) { prevNotifCount.current = n; return; }
    if (n > prevNotifCount.current) playChime();
    prevNotifCount.current = n;
  }, [notifState.feed.length]);

  // If the current user lands on a page their role can't see, bounce to overview.
  useEffect(() => {
    if ((page === 'wallet' || page === 'users' || page === 'audit' || page === 'terms' || page === 'schoolprofile' || page === 'verification') && role !== 'owner') setPage('overview');
    if (page === 'reconciliation' && !CAN.reconcileView(role)) setPage('overview');
    // Viewing the compliance record is a sensitive action — log every access.
    if (page === 'verification' && role === 'owner') {
      auditState.log('config', 'Viewed verification record', 'KYB/KYC compliance', currentUser?.name || 'Owner');
    }
  }, [page, role]);

  // Bulk student import — commits atomically, records opening balances in the
  // ledger, and generates invoices immediately if a term is already open.
  const importStudents = useCallback((rows) => {
    const committed = studentState.bulkAddStudents(rows);
    committed.forEach(({ student, openingBalance }) => {
      if (openingBalance > 0) {
        ledgerState.addItem({
          studentId: student.id, type: 'charge', label: 'Opening balance (carried forward)',
          amount: openingBalance, direction: 'debit', addedBy: 'import',
        });
      }
    });
    if (termOpen) {
      invoiceState.generateDrafts(committed.map(c => c.student.id), { dueDate: '2025-04-28' });
    }
    return committed;
  }, [studentState, ledgerState, invoiceState, termOpen]);

  // Mid-term withdrawal: pro-rata reduces the bill (ledger credit) and any
  // overpayment becomes a refundable wallet credit. Student is archived.
  const withdrawStudent = useCallback((student, weeksAttended) => {
    const fullBill = ledgerState.billFor(student).total;
    const { waiver, refundCredit } = studentState.withdrawStudent(student.id, {
      fullBill, paid: student.paid, weeksAttended,
    });
    if (waiver > 0) {
      ledgerState.addItem({
        studentId: student.id, type: 'waiver', label: 'Pro-rata waiver (withdrawal)',
        amount: waiver, direction: 'credit', addedBy: 'bursar',
      });
    }
    if (refundCredit > 0) {
      walletState.receivePayment({
        amount: -refundCredit, studentName: student.name,
        label: `Refund credit — ${student.name} (withdrawal)`,
        
      });
    }
  }, [ledgerState, studentState, walletState]);

  const sharedProps = {
    canEdit: CAN.operationalWrite(role),
    issueServices,
    issueLevy,
    ...studentState,
    ...feeState,
    ...planState,
    ...levyState,
    ...serviceState,
    ...policyState,
    discounts: policyDiscounts,
    // Approval workflow: wrap the raw policy mutations so a request notifies the
    // approvers (owner + director) and a decision notifies the requester + logs.
    submitRequest: (req: any) => {
      const res: any = policyState.submitRequest(req);
      notifState.push({
        kind: 'exception', audience: ['owner', 'director'], link: 'discounts',
        title: 'Discount exception to review',
        body: `${req.studentName || 'A student'}: ${req.valueType === 'pct' ? req.value + '%' : '₦' + req.value} — ${req.reason || 'no reason given'}.`,
      });
      auditState.log('config', 'Requested discount exception', req.studentName || '', currentUser?.name || 'Bursar');
      return res;
    },
    decideRequest: (id: string, decision: string, by?: string) => {
      const req: any = (policyState.requests || []).find((r: any) => r.id === id);
      policyState.decideRequest(id, decision, by || (role === 'director' ? 'Director' : 'Owner'));
      notifState.push({
        kind: 'exception', audience: ['bursar'], link: 'discounts',
        title: `Discount exception ${decision}`,
        body: `${req?.studentName || 'A student'}'s exception was ${decision} by ${by || (role === 'director' ? 'the Director' : 'the Owner')}.`,
      });
      auditState.log('config', `Discount exception ${decision}`, req?.studentName || '', currentUser?.name || (role === 'director' ? 'Director' : 'Owner'));
    },
    invoiceBranding: invoiceConfig.config,
    terms: termsState.terms,
    activeTerm: termsState.activeTerm,
    termOpen,
    onOpenTermWizard: () => setShowWizard(true),
    ledger:    ledgerState.ledger,
    billFor:   ledgerState.billFor,
    itemsFor:  ledgerState.itemsFor,
    addItem:   ledgerState.addItem,
    voidItem:  ledgerState.voidItem,
    ...invoiceState,
    sendInvoice: onSendInvoice,
    simulatePayment: payInvoice,
    onSendReminder: (student) => {
      const key = (student.phone || '').replace(/\D/g, '') || student.guardian;
      const tpl: any = templateState.templates.find(t => t.id === 'post-3') || templateState.templates[0];
      const bal = ledgerState.billFor(student).total - student.paid;
      const ctx = buildContext({
        family: { guardian: student.guardian, students: [student.name], balance: Math.max(0, bal) },
        dueDate: '2025-04-28',
      });
      outbox.send({
        to: student.guardian, phone: student.phone, channel: tpl.channel,
        subject: renderTemplate(tpl.subject, ctx), body: renderTemplate(tpl.body, ctx),
        kind: 'reminder', meta: { studentId: student.id },
      });
      templateState.recordSend(key, tpl.id, tpl.channel);
      notifState.push({ kind: 'system', audience: ['owner', 'bursar'], link: 'reminders',
        title: 'Reminder sent', body: `Payment reminder sent to ${student.guardian} for ${student.name}.` });
    },
    ...walletState,
    ...reconState,
    ...userState,
    ...academicState,
    onPayout,
    // Owner identity documents (KYC) — surfaced under My Profile
    documents: schoolProfile.documents,
    onReupload: schoolProfile.reuploadDoc,
    onViewDoc: (d: any) => auditState.log('config', 'Viewed identity document', d.type, currentUser?.name || 'Owner'),
    onAudit: (action: string, detail: string) => auditState.log('config', action, detail, currentUser?.name || 'Owner'),
    kyc: schoolProfile.kyc,
    tier: schoolProfile.tier,
    tierProgress: schoolProfile.tierProgress,
    onImport: () => setShowImport(true),
    onPromote: () => setShowPromote(true),
    onWithdraw: withdrawStudent,
    role,
    transactions,
    setPage,
  };

  // ── Auth gate ───────────────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <SignIn
        onSignIn={userState.signIn}
        onReset={(email, phase) => userState.resetPassword(email)}
        onNewSchool={() => { userState.signInAs('owner'); setShowOnboarding(true); }}
      />
    );
  }

  if (showOnboarding) {
    return <OnboardingFlow onEnterDashboard={() => setShowOnboarding(false)} />;
  }

  const ownerOnlyLock = (label) => (
    <div style={{ maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
      <div style={{ marginBottom: 12, color: 'var(--muted)' }}><Icon name="lock" size={32} /></div>
      <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>{label} is owner-only</div>
      <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>Sign in as the owner to access this.</div>
    </div>
  );

  return (
    <div className="layout">
      <Sidebar page={page} onNavigate={setPage} role={role} onHelp={() => setHelpOpen(true)} />

      <div className="main">
        <Topbar
          title={(PAGE_TITLES[page] || {}).title || page}
          subtitle={(PAGE_TITLES[page] || {}).subtitle}
          role={role}
          currentUser={currentUser}
          notifications={notifState}
          onNavigate={setPage}
          onHelp={() => setHelpOpen(true)}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn(s => !s)}
          tier={schoolProfile.tier}
          tierProgress={schoolProfile.tierProgress}
          rejectedDocs={schoolProfile.rejectedDocs}
          onProfile={() => setPage('profile')}
          onSignOut={() => { userState.signOut(); setPage('overview'); }}
          onReplayOnboarding={() => setShowOnboarding(true)}
        />

        <div className="page">
          {page === 'overview'     && <OverviewPage     {...sharedProps} />}
          {page === 'students'     && <StudentsPage     {...sharedProps} />}
          {page === 'fees'         && <FeeSchedulePage  {...sharedProps} />}
          {page === 'academic'     && <AcademicConfigPage {...sharedProps} />}
          {page === 'plans'        && <PaymentPlansPage {...sharedProps} />}
          {page === 'discounts'    && <DiscountsPage    {...sharedProps} />}
          {page === 'extracharges' && <ExtraChargesPage {...sharedProps} />}
          {page === 'services'     && <ServicesPage     {...sharedProps} />}
          {page === 'invoices'     && <InvoicesPage     {...sharedProps} />}
          {page === 'invoiceconfig' && <InvoiceConfigPage {...invoiceConfig} role={role} students={studentState.students} billFor={ledgerState.billFor} />}
          {page === 'wallet'       && (role === 'owner' ? <WalletPage {...sharedProps} /> : ownerOnlyLock('Wallet'))}
          {page === 'reconciliation' && <ReconciliationPage {...sharedProps} />}
          {page === 'transactions' && <TransactionsPage {...sharedProps} />}
          {page === 'reports'      && <ReportsPage {...sharedProps} onNavigate={setPage} sentLog={templateState.sentLog} />}
          {page === 'terms'        && (role === 'owner' ? <TermsPage role={role} terms={termsState.terms} activeTerm={termsState.activeTerm} nextTerm={termsState.nextTerm} onCloseTerm={() => setShowCloseTerm(true)} /> : ownerOnlyLock('Terms & history'))}
          {page === 'schoolprofile' && (role === 'owner' ? <SchoolProfilePage role={role} profile={schoolProfile.profile} updateProfile={schoolProfile.updateProfile}
            documents={schoolProfile.documents}
            tier={schoolProfile.tier}
            rejectedDocs={schoolProfile.rejectedDocs}
            setPage={setPage}
            onReupload={schoolProfile.reuploadDoc}
            onViewDoc={(d) => auditState.log('config', 'Viewed document', d.type, currentUser?.name || 'Owner')}
            onAudit={(action, detail) => auditState.log('config', action, detail, currentUser?.name || 'Owner')}
          /> : ownerOnlyLock('School profile'))}
          {page === 'verification' && (role === 'owner' ? <VerificationPage role={role} kyb={schoolProfile.kyb} kyc={schoolProfile.kyc} tier={schoolProfile.tier} tierProgress={schoolProfile.tierProgress} setPage={setPage} reverifyDue={schoolProfile.reverifyDue} rejectedDocs={schoolProfile.rejectedDocs} TIERS={schoolProfile.TIERS}
            onSimulateReject={(docId, reason) => {
              const doc = schoolProfile.documents.find(d => d.id === docId);
              schoolProfile.rejectDoc(docId, reason);
              const ownerDoc = doc?.scope === 'owner';
              const where = ownerDoc ? 'My Profile → Identity verification' : 'your School profile';
              auditState.log('config', 'Document rejected by operator', `${doc?.type || docId} — ${reason}`, 'SkuPadi Compliance');
              notifState.push({ kind: 'exception', audience: ['owner'], link: ownerDoc ? 'profile' : 'schoolprofile', title: 'Document rejected', body: `${doc?.type || 'A document'} was rejected: ${reason}` });
              outbox.send({ to: schoolProfile.profile.name, phone: schoolProfile.profile.phone, channel: 'email', subject: `Action needed: ${doc?.type || 'document'} rejected`, body: `Your ${doc?.type || 'document'} could not be verified.\n\nReason: ${reason}\n\nPlease sign in and re-upload the corrected document on ${where}. Your collection limit is reduced until this is resolved.\n\n— SkuPadi Compliance`, kind: 'compliance', meta: { docId } });
            }} /> : ownerOnlyLock('Verification & compliance'))}
          {page === 'audit'        && (role === 'owner' ? <AuditLogPage events={auditState.events} /> : ownerOnlyLock('Audit log'))}
          {page === 'reminders'    && <RemindersPage role={role} families={reminderState.families} totalOutstanding={reminderState.totalOutstanding} {...templateState} onDispatch={(item) => outbox.send({ to: item.family.guardian, phone: item.family.phone, channel: item.channel, subject: renderTemplate(item.template.subject, item.context), body: renderTemplate(item.template.body, item.context), kind: 'reminder', meta: { familyKey: item.family.key } })} />}
          {page === 'outbox'       && <OutboxPage messages={outbox.messages} stats={outbox.stats} />}
          {page === 'receipts'     && <ReceiptsPage role={role} receipts={receiptState.receipts} config={invoiceConfig.config}
            refundedAmount={refundState.refundedAmount} availableBalance={walletState.availableBalance}
            onResend={(r) => { outbox.send({ to: r.guardian, phone: (studentState.students.find(s => s.id === r.studentId) || {}).phone, channel: 'whatsapp', subject: `Receipt ${r.id}`, body: `Hello ${r.guardian}, re-sending your receipt ${r.id}: ${fmt(r.amount)} received for ${r.studentName}. Balance ${fmt(r.balanceAfter)}. — Greenfield College`, kind: 'receipt', meta: { receiptId: r.id } }); }}
            onRefund={(receipt, p) => {
              const stu = studentState.students.find(s => s.id === receipt.studentId);
              const cn = refundState.issue({ receiptId: receipt.id, studentId: receipt.studentId, studentName: receipt.studentName, guardian: receipt.guardian, cls: receipt.cls, amount: p.amount, method: p.method, reason: p.reason, note: p.note, authorisedBy: currentUser?.name || 'Owner' });
              if (p.method === 'cash') walletState.refund({ amount: p.amount, studentName: receipt.studentName, receiptId: receipt.id,label: `Cash refund — ${receipt.studentName}`, });
              if (stu) studentState.updateStudent(stu.id, { paid: Math.max(0, (stu.paid || 0) - p.amount) });
              auditState.log('payment', `Refund authorised (${p.reasonLabel})`, `${fmt(p.amount)} · ${receipt.studentName} · ${p.methodLabel} · ${cn.id}`, currentUser?.name || 'Owner');
              notifState.push({ kind: 'payment', audience: ['owner', 'bursar', 'accountant'], link: 'receipts', title: 'Refund authorised', body: `${fmt(p.amount)} ${p.method === 'cash' ? 'refunded to' : 'credited for'} ${receipt.guardian} (${receipt.studentName}).` });
              if (stu) outbox.send({ to: receipt.guardian, phone: stu.phone, channel: 'whatsapp', subject: `Refund — ${cn.id}`, body: `Hello ${receipt.guardian}, a ${p.method === 'cash' ? 'refund' : 'credit'} of ${fmt(p.amount)} for ${receipt.studentName} has been ${p.method === 'cash' ? 'processed' : 'applied to next term'} (${p.reasonLabel}). Reference ${cn.id}. — Greenfield College`, kind: 'refund', meta: { creditNote: cn.id } });
            }} />}
          {page === 'templates'    && <MessageTemplatesPage role={role} {...templateState} />}
          {page === 'users'        && (role === 'owner' ? <UserManagementPage {...sharedProps}
            events={auditState.events} sessions={sessionState.sessions}
            onRevokeSession={sessionState.revoke} onRevokeAllSessions={sessionState.revokeAllForUser}
            onAudit={(action, detail) => auditState.log('auth', action, detail, currentUser?.name || 'Owner')}
          /> : ownerOnlyLock('User management'))}
          {page === 'profile'      && <ProfilePage {...sharedProps} />}
        </div>
      </div>

      {showImport && (
        <StudentImportWizard
          classList={academicState.classList}
          groups={academicState.groups}
          tiers={academicState.tiers}
          structureModel={academicState.structureModel}
          locked={academicState.locked}
          studentsExist={academicState.studentsExist}
          students={studentState.students}
          termOpen={termOpen}
          onCommit={importStudents}
          onClose={() => setShowImport(false)}
        />
      )}

      {showPromote && (
        <PromoteWizard
          students={studentState.students}
          classList={academicState.classList}
          onPromote={(promotions) => { studentState.promoteStudents(promotions); setTermOpen(false); }}
          onClose={() => setShowPromote(false)}
        />
      )}

      {showWizard && (
        <TermOpenWizard
          students={studentState.students}
          fees={feeState.fees}
          billFor={ledgerState.billFor}
          policy={policyState.policy}
          activated={policyState.activated}
          activate={policyState.activate}
          onOpenTerm={openTerm}
          onClose={() => setShowWizard(false)}
        />
      )}

      {showCloseTerm && (
        <CloseTermWizard
          activeTerm={termsState.activeTerm}
          nextTerm={termsState.nextTerm}
          roster={studentState.students.map(s => ({ ...s, total: ledgerState.billFor(s).total, balance: Math.max(0, ledgerState.billFor(s).total - s.paid) }))}
          onConfirm={handleCloseTerm}
          onClose={() => setShowCloseTerm(false)}
        />
      )}

      <HelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} page={page} />
    </div>
  );
}
