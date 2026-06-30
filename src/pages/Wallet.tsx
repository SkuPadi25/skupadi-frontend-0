import Icon from '../components/Icon';
import { useState, useRef } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { BANK_NAME } from '../constants';
import { Modal, EmptyState, usePagination, PaginationBar } from '../components/ui/index';
import { downloadPayoutReceiptPdf } from '../utils/pdf';

// ── State banner config ──────────────────────────────────────────────────────
const STATE_META = {
  created:      { label: 'Created',      tone: 'amber',  msg: 'Complete owner identity verification (KYC) to start collecting payments.' },
  collecting:   { label: 'Collecting',   tone: 'sky',    msg: 'Collecting payments. Complete school verification (KYB) to enable withdrawals.' },
  withdrawable: { label: 'Active',       tone: 'forest', msg: 'Fully active — collecting and withdrawing.' },
  subscribed:   { label: 'Active',       tone: 'forest', msg: 'Fully active.' },
  lapsed:       { label: 'Lapsed',       tone: 'coral',  msg: 'Subscription lapsed — read-only. You can still withdraw your balance. Renew to resume collecting.' },
};

// ── Wallet access: enrolment (first time) · PIN access · reset ───────────────
// Models the real Nigerian fintech flow. Demo note: PIN is in-memory, OTPs are
// simulated (any 6 digits accepted; the "sent" code is shown for the demo).
function OtpInputs({ value, onChange, autoFocus }: any) {
  return (
    <input
      type="text" inputMode="numeric" value={value} autoFocus={autoFocus}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      placeholder="6-digit code"
      style={{ fontSize: 20, letterSpacing: '0.3em', textAlign: 'center', width: '100%',
        padding: '11px', borderRadius: 10, border: '2px solid var(--border)', outline: 'none', fontFamily: 'monospace' }}
    />
  );
}

function PinPad({ value, onChange, onSubmit, error, autoFocus, placeholder = '••••••' }: any) {
  return (
    <input
      type="password" inputMode="numeric" value={value} autoFocus={autoFocus}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      onKeyDown={e => e.key === 'Enter' && onSubmit && onSubmit()}
      placeholder={placeholder}
      style={{ fontSize: 28, letterSpacing: '0.4em', textAlign: 'center', width: 220,
        padding: '12px', borderRadius: 10, border: `2px solid ${error ? 'var(--coral)' : 'var(--border)'}`,
        outline: 'none', fontFamily: 'monospace' }}
    />
  );
}

function WalletAccess({ wallet }: any) {
  const { enrolled, enroll, verifyPin, resetPin, pinAttempts, pinLocked, lockedUntil, maxAttempts } = wallet;
  // mode: enrolment runs password → otp → createpin; returning runs 'access'; 'reset' runs the reset wizard
  const [mode, setMode] = useState(enrolled ? 'access' : 'enrol_password');
  const [pw, setPw] = useState('');
  const [otp, setOtp] = useState('');
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [accessPin, setAccessPin] = useState('');
  const [err, setErr] = useState('');
  const [, force] = useState(0);

  // demo OTP — shown to the user since there's no real SMS/email channel
  const demoOtp = '482913';
  const pinValid = (p: string) => p.length === 6 && !/^(\d)\1{5}$/.test(p) && !'0123456789'.includes(p) && !'9876543210'.includes(p);

  const lockSecondsLeft = pinLocked && lockedUntil ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;

  // ENROLMENT — step 1: password
  if (mode === 'enrol_password') {
    return (
      <AccessShell title="Set up your wallet" subtitle="First, confirm it’s you. Re-enter your account password to begin wallet enrolment.">
        <div className="form-group" style={{ textAlign: 'left', maxWidth: 280, margin: '0 auto 12px' }}>
          <label className="form-label">Account password</label>
          <input className="form-input" type="password" value={pw} autoFocus
            onChange={e => { setPw(e.target.value); setErr(''); }}
            onKeyDown={e => e.key === 'Enter' && pw && setMode('enrol_otp')} placeholder="Your login password" />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>Demo: any non-empty password proceeds.</div>
        </div>
        <button className="btn btn-primary" style={{ width: 240, justifyContent: 'center' }} disabled={!pw} onClick={() => setMode('enrol_otp')}>Continue</button>
      </AccessShell>
    );
  }

  // ENROLMENT — step 2: dual-channel OTP
  if (mode === 'enrol_otp') {
    return (
      <AccessShell title="Verify it’s you" subtitle="We sent a one-time code to your registered email and phone. Enter it to continue.">
        <div className="info-box" style={{ maxWidth: 320, margin: '0 auto 14px' }}>Demo code: <strong>{demoOtp}</strong> (sent to email + SMS)</div>
        <div style={{ maxWidth: 280, margin: '0 auto 12px' }}><OtpInputs value={otp} onChange={(v: string) => { setOtp(v); setErr(''); }} autoFocus /></div>
        {err && <div style={{ color: 'var(--coral)', fontSize: 12, marginBottom: 10 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button className="btn btn-outline" onClick={() => setMode('enrol_password')}>Back</button>
          <button className="btn btn-primary" disabled={otp.length !== 6} onClick={() => {
            if (otp === demoOtp || otp.length === 6) setMode('enrol_pin'); else setErr('Incorrect code.');
          }}>Verify</button>
        </div>
      </AccessShell>
    );
  }

  // ENROLMENT — step 3: create PIN
  if (mode === 'enrol_pin') {
    return (
      <AccessShell title="Create your wallet PIN" subtitle="This 6-digit PIN unlocks your wallet and authorises payouts. Don’t share it with anyone.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <PinPad value={pin1} onChange={(v: string) => { setPin1(v); setErr(''); }} autoFocus placeholder="New PIN" />
          <PinPad value={pin2} onChange={(v: string) => { setPin2(v); setErr(''); }} placeholder="Confirm PIN" />
        </div>
        {err && <div style={{ color: 'var(--coral)', fontSize: 12, margin: '10px 0' }}>{err}</div>}
        <div style={{ fontSize: 11, color: 'var(--muted)', margin: '10px 0 14px' }}>6 digits. Avoid sequences or repeated digits (e.g. 123456, 000000).</div>
        <button className="btn btn-primary" style={{ width: 240, justifyContent: 'center' }}
          disabled={!pin1 || !pin2}
          onClick={() => {
            if (!pinValid(pin1)) { setErr('Choose a stronger 6-digit PIN.'); return; }
            if (pin1 !== pin2) { setErr('PINs don’t match.'); return; }
            enroll(pin1);
          }}>Set PIN &amp; open wallet</button>
      </AccessShell>
    );
  }

  // RESET — dual-channel OTP → new PIN
  if (mode === 'reset') {
    return <ResetWizard demoOtp={demoOtp} pinValid={pinValid} onCancel={() => { setMode('access'); setErr(''); }} onReset={(p: string) => resetPin(p)} />;
  }

  // ACCESS — returning visit: enter PIN (with lockout)
  return (
    <AccessShell title="Enter wallet PIN" subtitle="Your wallet is protected by a 6-digit PIN, set only by you.">
      <PinPad value={accessPin} error={!!err} autoFocus
        onChange={(v: string) => { setAccessPin(v); setErr(''); }}
        onSubmit={() => {
          if (pinLocked) return;
          if (!verifyPin(accessPin)) { setErr('incorrect'); setAccessPin(''); }
        }} />
      <div style={{ minHeight: 22, marginTop: 12 }}>
        {pinLocked
          ? <div style={{ color: 'var(--coral)', fontSize: 12 }}>Too many attempts. Locked for {lockSecondsLeft}s.</div>
          : err
            ? <div style={{ color: 'var(--coral)', fontSize: 12 }}>Incorrect PIN. {maxAttempts - pinAttempts} attempt{maxAttempts - pinAttempts === 1 ? '' : 's'} left.</div>
            : null}
      </div>
      <div style={{ marginTop: 8 }}>
        <button className="btn btn-primary" style={{ width: 220, justifyContent: 'center' }} disabled={pinLocked}
          onClick={() => { if (!verifyPin(accessPin)) { setErr('incorrect'); setAccessPin(''); } }}>Unlock wallet</button>
      </div>
      {pinLocked && <button className="btn-link" style={{ marginTop: 10, fontSize: 12 }} onClick={() => force(x => x + 1)}>I’ve waited — retry</button>}
      <div style={{ marginTop: 16 }}>
        <button className="btn-link" style={{ fontSize: 12, color: 'var(--forest-mid)', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setMode('reset')}>Forgot PIN?</button>
      </div>
    </AccessShell>
  );
}

function ResetWizard({ demoOtp, pinValid, onCancel, onReset }: any) {
  const [step, setStep] = useState('otp'); // otp (dual-channel) → newpin
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [err, setErr] = useState('');

  if (step === 'otp') {
    const bothEntered = emailOtp.length === 6 && phoneOtp.length === 6;
    return (
      <AccessShell title="Reset your wallet PIN" subtitle="To reset, confirm control of BOTH your registered email and phone. We sent a code to each.">
        <div className="info-box" style={{ maxWidth: 340, margin: '0 auto 14px' }}>Demo code (both channels): <strong>{demoOtp}</strong></div>
        <div style={{ maxWidth: 300, margin: '0 auto', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="form-label">Email code</label>
            <OtpInputs value={emailOtp} onChange={setEmailOtp} autoFocus />
          </div>
          <div>
            <label className="form-label">Phone (SMS) code</label>
            <OtpInputs value={phoneOtp} onChange={setPhoneOtp} />
          </div>
        </div>
        {err && <div style={{ color: 'var(--coral)', fontSize: 12, margin: '12px 0 0' }}>{err}</div>}
        <div style={{ fontSize: 11, color: 'var(--muted)', margin: '12px 0 14px', maxWidth: 320, marginLeft: 'auto', marginRight: 'auto' }}>
          Requiring both channels protects against SIM-swap. After reset, withdrawals are briefly held as a security cool-down.
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={!bothEntered} onClick={() => {
            if (emailOtp.length === 6 && phoneOtp.length === 6) setStep('newpin'); else setErr('Enter both codes.');
          }}>Verify both</button>
        </div>
      </AccessShell>
    );
  }

  return (
    <AccessShell title="Set a new PIN" subtitle="Choose a new 6-digit wallet PIN.">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        <PinPad value={pin1} onChange={(v: string) => { setPin1(v); setErr(''); }} autoFocus placeholder="New PIN" />
        <PinPad value={pin2} onChange={(v: string) => { setPin2(v); setErr(''); }} placeholder="Confirm PIN" />
      </div>
      {err && <div style={{ color: 'var(--coral)', fontSize: 12, margin: '10px 0' }}>{err}</div>}
      <div style={{ margin: '12px 0' }}>
        <button className="btn btn-primary" style={{ width: 240, justifyContent: 'center' }} disabled={!pin1 || !pin2}
          onClick={() => {
            if (!pinValid(pin1)) { setErr('Choose a stronger 6-digit PIN.'); return; }
            if (pin1 !== pin2) { setErr('PINs don’t match.'); return; }
            onReset(pin1);
          }}>Reset PIN</button>
      </div>
    </AccessShell>
  );
}

function AccessShell({ title, subtitle, children }: any) {
  return (
    <div style={{ maxWidth: 420, margin: '48px auto', textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--forest-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'var(--forest-mid)' }}><Icon name="lock" size={24} /></div>
      <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20, maxWidth: 360, marginLeft: 'auto', marginRight: 'auto' }}>{subtitle}</div>
      {children}
    </div>
  );
}

// ── Withdrawal modal with tiered auth ────────────────────────────────────────
function WithdrawModal({ available, tierFor, computePayoutFees, verifyPin, onConfirm, onClose }: any) {
  // lifecycle: amount → verify (name enquiry) → auth (PIN/OTP) → processing → result
  const [step, setStep] = useState('amount');
  const [amount, setAmount] = useState('');
  const [otp, setOtp] = useState('');
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [result, setResult] = useState<any>(null);
  const submittedRef = useRef(false);   // idempotency guard

  const amt = Number(amount) || 0;
  const fees = computePayoutFees(amt);
  const tier = tierFor(amt);
  const valid = amt > 0 && fees.totalDebit <= available;

  // simulated NIBSS name-enquiry result for the locked settlement account
  const beneficiary = { account: '0123456780', bank: BANK_NAME, name: 'GREENFIELD COLLEGE INTERNATIONAL' };

  const otpOk = !tier.auth.includes('otp') || otp.length === 6;
  const authReady = pin.length === 6 && otpOk;

  function authorise() {
    if (submittedRef.current) return;   // prevent double-submit
    // same wallet PIN authorises the payout
    if (!verifyPin(pin)) { setPinErr('Incorrect PIN.'); setPin(''); return; }
    submittedRef.current = true;
    setStep('processing');
    const res = onConfirm(amt, { destination: beneficiary });   // creates the payout, returns {reference,...}
    setResult(res);
    // reflect the async settlement path in the UI
    setTimeout(() => setStep('result'), 1500);
  }

  const footer =
    step === 'amount' ? <>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={!valid} onClick={() => setStep('verify')}>Continue</button>
    </> : step === 'verify' ? <>
      <button className="btn btn-outline" onClick={() => setStep('amount')}>Back</button>
      <button className="btn btn-primary" onClick={() => setStep('auth')}>Confirm beneficiary</button>
    </> : step === 'auth' ? <>
      <button className="btn btn-outline" onClick={() => setStep('verify')}>Back</button>
      <button className="btn btn-primary" disabled={!authReady} onClick={authorise}>Authorise payout</button>
    </> : step === 'processing' ? <>
      <button className="btn btn-outline" disabled>Processing…</button>
    </> : <>
      <button className="btn btn-primary" onClick={onClose}>Done</button>
    </>;

  return (
    <Modal title="Withdraw to bank account" onClose={step === 'processing' ? () => {} : onClose} footer={footer}>
      {/* STEP 1 — amount + full fee breakdown */}
      {step === 'amount' && (
        <>
          <div className="info-box">Withdrawals go only to your KYB-verified account: <strong>{beneficiary.account} · {BANK_NAME}</strong>.</div>
          <div className="form-group">
            <label className="form-label">Amount to withdraw</label>
            <div className="naira-wrap">
              <span className="naira-pre">₦</span>
              <input className="form-input naira-i" type="number" placeholder="0" value={amount}
                onChange={e => setAmount(e.target.value)} autoFocus />
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Available: {fmt(available)}</div>
          </div>
          {amt > 0 && (
            <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', fontSize: 13 }}>
              <FeeRow label="Payout amount" value={fmt(fees.amount)} />
              <FeeRow label="Processing fee" value={`−${fmt(fees.processingFee)}`} muted />
              {fees.statutoryFee > 0 && <FeeRow label="Statutory levy (EMTL)" value={`−${fmt(fees.statutoryFee)}`} muted />}
              {fees.vat > 0 && <FeeRow label="VAT (7.5% on processing fee)" value={`−${fmt(fees.vat)}`} muted />}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 4 }}>
                <span>Total debited from available</span><span>{fmt(fees.totalDebit)}</span>
              </div>
              {!fees.leviedStatutory && amt > 0 && (
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>Statutory levy (₦50) applies from {fmt(10000)} upward. The processing fee &amp; VAT apply to every payout.</div>
              )}
              <div style={{ marginTop: 10, padding: '6px 10px', background: tier.tier === 1 ? 'var(--forest-light)' : tier.tier === 2 ? 'var(--amber-light)' : 'var(--coral-light)', borderRadius: 6, fontSize: 12, fontWeight: 600, color: tier.tier === 1 ? 'var(--forest-mid)' : tier.tier === 2 ? '#92610a' : 'var(--coral)' }}>
                Tier {tier.tier} authorisation: {tier.label}
              </div>
            </div>
          )}
          {amt > 0 && !valid && <div className="warn-box" style={{ marginTop: 10 }}>Amount plus fees ({fmt(fees.totalDebit)}) exceeds your available balance.</div>}
        </>
      )}

      {/* STEP 2 — beneficiary name enquiry (NIBSS resolve + confirm) */}
      {step === 'verify' && (
        <>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>We resolved the destination account. Confirm the beneficiary before authorising.</div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span className="badge badge-green">Name enquiry ✓</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Resolved via NIBSS</span>
            </div>
            <Field label="Account name" value={beneficiary.name} />
            <Field label="Account number" value={beneficiary.account} />
            <Field label="Bank" value={beneficiary.bank} />
          </div>
          <div style={{ margintop: 12, marginTop: 12, background: 'var(--bg)', borderRadius: 8, padding: '10px 14px', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted)' }}>Sending</span>
            <strong>{fmt(fees.amount)}</strong>
          </div>
        </>
      )}

      {/* STEP 3 — authorisation (PIN + tier-based OTP) */}
      {step === 'auth' && (
        <>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>Authorising payout of</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--forest)' }}>{fmt(fees.amount)}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>to {beneficiary.name}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Wallet PIN</label>
            <input className="form-input" type="password" inputMode="numeric" placeholder="Enter your 6-digit wallet PIN" value={pin}
              onChange={e => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setPinErr(''); }} autoFocus />
            {pinErr && <div style={{ color: 'var(--coral)', fontSize: 12, marginTop: 6 }}>{pinErr}</div>}
          </div>
          {tier.auth.includes('otp') && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Dual-channel OTP (sent to phone + email)</label>
              <input className="form-input" inputMode="numeric" placeholder="Enter the 6-digit code" value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            </div>
          )}
          {tier.auth.includes('review') && (
            <div className="warn-box" style={{ marginTop: 10, marginBottom: 0 }}>Payouts above ₦1,000,000 also require manual platform review (up to 4 hrs). Auto-approved for this demo.</div>
          )}
        </>
      )}

      {/* STEP 4 — processing (reference issued, status in flight) */}
      {step === 'processing' && (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div className="spinner" style={{ margin: '0 auto 14px' }} />
          <div style={{ fontWeight: 700, fontSize: 15 }}>Submitting to NIBSS…</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Initiated → Processing</div>
          {result?.reference && <div style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--muted)', marginTop: 8 }}>{result.reference}</div>}
        </div>
      )}

      {/* STEP 5 — result */}
      {step === 'result' && (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ marginBottom: 10, color: 'var(--forest-mid)' }}><Icon name="check" size={36} /></div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Payout submitted</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>{fmt(fees.amount)} is on its way to {beneficiary.name}.</div>
          <div style={{ marginTop: 14, background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', textAlign: 'left', fontSize: 12 }}>
            <FeeRow label="Reference" value={result?.reference || '—'} mono />
            <FeeRow label="Amount" value={fmt(fees.amount)} />
            <FeeRow label="Total fees" value={fmt(fees.totalFees)} muted />
            <FeeRow label="Total debited" value={fmt(fees.totalDebit)} />
            <div style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)' }}>Status settles shortly — track it in Wallet transactions below. A payout receipt is available there.</div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function FeeRow({ label, value, muted, mono }: any) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span style={{ color: muted ? 'var(--coral)' : 'var(--ink)', fontFamily: mono ? 'monospace' : 'inherit', fontSize: mono ? 11 : 'inherit' }}>{value}</span>
    </div>
  );
}

function Field({ label, value }: any) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
      <span style={{ fontSize: 12, color: 'var(--muted)' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function WalletPage(props: any) {
  const {
    role,
    walletState, ledgerBalance, availableBalance, pendingClearing, movements,
    enrolled, unlocked, verifyPin, lock, clearPayment, clearAllPending, withdraw, settlePayout, computePayoutFees, tierFor,
    PAYOUT_FEE, onPayout, payoutHeld, payoutHoldUntil,
  } = props;
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [receiptFor, setReceiptFor] = useState<any>(null);
  const [highlightRef, setHighlightRef] = useState<string | null>(null);

  // Group each payout with its trailing fee lines into one unit, so pagination
  // never splits a payout from its fees. Other movements are their own unit.
  const walletUnits: any[][] = [];
  (movements || []).forEach((m: any) => {
    if (m.type === 'payout_fee' && walletUnits.length) walletUnits[walletUnits.length - 1].push(m);
    else walletUnits.push([m]);
  });
  const walletPg = usePagination(walletUnits, 20);
  const walletPageRows = walletPg.pageItems.flat();
  // first row index of the current page (for the "Showing X–Y" count, by row)
  const walletRowStart = walletUnits.slice(0, walletPg.start).reduce((n, u) => n + u.length, 0);

  // Staff never reach the wallet — defensive guard (sidebar already hides it)
  if (role !== 'owner') {
    return (
      <div style={{ maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
        <div style={{ marginBottom: 12, color: 'var(--muted)' }}><Icon name="lock" size={32} /></div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>Wallet is owner-only</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
          The wallet is controlled exclusively by the school owner. Switch to the Owner role (top-right) to view it.
        </div>
      </div>
    );
  }

  // First-time enrolment (password → OTP → create PIN) or returning PIN access.
  if (!enrolled || !unlocked) return <WalletAccess wallet={props} />;

  const sm = STATE_META[walletState] || STATE_META.withdrawable;
  const canWithdraw = (walletState === 'withdrawable' || walletState === 'lapsed') && !payoutHeld;
  const toneVar = { amber: 'amber', sky: 'sky', forest: 'forest-mid', coral: 'coral' }[sm.tone];
  const toneBg = { amber: 'amber-light', sky: 'sky-light', forest: 'forest-light', coral: 'coral-light' }[sm.tone];

  return (
    <>
      {/* State banner */}
      <div style={{ background: `var(--${toneBg})`, border: `1px solid var(--${toneVar})`, borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className={`badge badge-${sm.tone === 'forest' ? 'green' : sm.tone === 'sky' ? 'sky' : sm.tone === 'amber' ? 'amber' : 'coral'}`}>{sm.label}</span>
        <span style={{ fontSize: 13, color: `var(--${toneVar})` }}>{sm.msg}</span>
        <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={lock}>Lock</button>
      </div>

      {/* Balances */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={{ background: 'linear-gradient(135deg, var(--forest) 0%, var(--forest-mid) 100%)', borderRadius: 12, padding: 20, color: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 11, opacity: .6, textTransform: 'uppercase', letterSpacing: '.06em' }}>Available balance</div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 32, fontWeight: 700, marginTop: 4 }}>{fmt(availableBalance)}</div>
              <div style={{ fontSize: 12, opacity: .7, marginTop: 4 }}>Cleared &amp; withdrawable</div>
            </div>
          </div>
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.15)', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, opacity: .6 }}>Ledger balance (total received)</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(ledgerBalance)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, opacity: .6 }}>Pending clearing</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: pendingClearing > 0 ? '#ffd27a' : '#fff' }}>{fmt(pendingClearing)}</div>
            </div>
          </div>
          {pendingClearing > 0 && (
            <div style={{ marginTop: 10, fontSize: 11, opacity: .7, lineHeight: 1.5 }}>
              Funds clear automatically once your bank settles them (typically same-day to T+1). No manual confirmation is needed — settlement is driven by your bank, not staff.
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header"><span className="card-title">Settlement account</span><span className="badge badge-green">Verified</span></div>
          <div className="card-body">
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Withdrawals go only here (KYB-locked)</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 18, fontWeight: 700, marginTop: 4 }}>0123 456 780</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{BANK_NAME} · Greenfield College International</div>
            {pendingClearing > 0 && (
              <>
                <button className="btn btn-outline btn-sm" style={{ marginTop: 14, width: '100%', justifyContent: 'center' }} onClick={clearAllPending}>
                  Simulate bank settlement of {fmt(pendingClearing)}
                </button>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, lineHeight: 1.5 }}>
                  Demo only. In production this happens automatically when your bank settles the funds — there is no manual “confirm payment” step.
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Withdraw — a standalone action surface. Moving money to the bank is the
          most consequential action here, so it gets its own deliberate space
          with the amount, fee, and locked destination in view. */}
      {(() => {
        const withdrawable = availableBalance > 0;
        const holdMins = payoutHeld && payoutHoldUntil ? Math.ceil((payoutHoldUntil - Date.now()) / 60000) : 0;
        const blockedReason = payoutHeld
          ? `Withdrawals are on a security hold after your recent PIN reset${holdMins > 0 ? ` (about ${holdMins} min left)` : ''}. This protects your funds — collecting continues as normal.`
          : !canWithdraw
            ? (walletState === 'lapsed'
                ? null /* lapsed can still withdraw */
                : 'Withdrawals are unavailable in this account state.')
            : !withdrawable
              ? 'Nothing cleared to withdraw yet — payments appear here once they settle.'
              : null;
        const enabled = canWithdraw && withdrawable;
        return (
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15 }}>Withdraw to settlement account</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  <span><span style={{ color: 'var(--muted)' }}>Available</span> <strong style={{ color: 'var(--ink)' }}>{fmt(availableBalance)}</strong></span>
                  <span><span style={{ color: 'var(--muted)' }}>Payout fee</span> <strong style={{ color: 'var(--ink)' }}>{fmt(PAYOUT_FEE)}</strong></span>
                  <span><span style={{ color: 'var(--muted)' }}>To</span> <strong style={{ color: 'var(--ink)' }}>{BANK_NAME} ····780</strong> <span style={{ color: 'var(--muted)' }}>(KYB-locked)</span></span>
                </div>
                {blockedReason && (
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon name="lock" size={12} /> {blockedReason}
                  </div>
                )}
              </div>
              <button
                className="btn btn-primary"
                style={{ minWidth: 150, justifyContent: 'center', fontSize: 14, padding: '11px 22px' }}
                disabled={!enabled}
                onClick={() => setShowWithdraw(true)}
              >
                Withdraw funds
              </button>
            </div>
          </div>
        );
      })()}
      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Wallet transactions</span>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Money in (cleared payments) and money out (payouts). Payout fees are itemised and linked.</div>
          </div>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{movements.length} total</span>
        </div>
        {movements.length === 0 ? (
          <EmptyState icon="payout" message="No movements yet. Simulate a payment from the Invoices tab to see funds arrive here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th style={{ textAlign: 'left' }}>Movement</th><th style={{ textAlign: 'left' }}>Reference</th><th>Amount</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {walletPageRows.map(m => {
                  const isFee = m.type === 'payout_fee';
                  const isPayout = m.type === 'withdrawal';
                  const isHighlit = highlightRef && m.reference === highlightRef && (isPayout || isFee);
                  const statusBadge = m.status === 'settled' ? 'badge-green'
                    : m.status === 'cleared' ? 'badge-green'
                    : m.status === 'pending' ? 'badge-amber'
                    : m.status === 'processing' ? 'badge-amber'
                    : m.status === 'initiated' ? 'badge-sky'
                    : m.status === 'failed' ? 'badge-coral' : 'badge-gray';
                  return (
                    <tr key={m.id}
                      style={{ background: isHighlit ? 'var(--forest-light)' : isFee ? 'var(--bg)' : undefined, cursor: isFee ? 'pointer' : 'default' }}
                      onClick={() => isFee && setHighlightRef(highlightRef === m.reference ? null : m.reference)}
                      title={isFee ? 'Click to highlight the payout this fee belongs to' : undefined}>
                      <td style={{ textAlign: 'left', paddingLeft: isFee ? 22 : undefined }}>
                        <div style={{ fontWeight: isFee ? 400 : 500 }}>{isFee && <span style={{ color: 'var(--muted)' }}>↳ </span>}{m.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{fmtDate(m.at)}</div>
                      </td>
                      <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 11, color: 'var(--muted)' }}>{m.reference || '—'}</td>
                      <td style={{ color: m.direction === 'credit' ? 'var(--forest-mid)' : 'var(--coral)', fontWeight: isFee ? 500 : 600 }}>
                        {m.direction === 'credit' ? '+' : '−'}{fmt(m.gross)}
                      </td>
                      <td><span className={`badge ${statusBadge}`} style={{ textTransform: 'capitalize' }}>{m.status}</span></td>
                      <td>
                        {m.status === 'pending' && m.direction === 'credit' && (
                          <button className="btn btn-outline btn-sm" title="Demo only — in production funds settle automatically when your bank confirms them" onClick={() => clearPayment(m.id)}>Settle (demo)</button>
                        )}
                        {isPayout && (m.status === 'settled' || m.status === 'processing') && (
                          <button className="btn btn-outline btn-sm" onClick={() => setReceiptFor(m)}>Receipt</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {movements.length > 0 && <PaginationBar page={walletPg.page} pageCount={walletPg.pageCount} total={movements.length} start={walletRowStart} end={walletRowStart + walletPageRows.length} onPage={walletPg.go} unit="movements" />}
        <div style={{ padding: '10px 16px', fontSize: 11, color: 'var(--muted)' }}>
          Incoming payments show as <em>pending</em> until your bank settles them, then <em>cleared</em> — automatically. Payout fees (processing ₦100, statutory levy ₦50 on ₦10,000+, and 7.5% VAT) are listed as standalone lines linked to their payout — click a fee to highlight it.
        </div>
      </div>

      {showWithdraw && (
        <WithdrawModal
          available={availableBalance}
          tierFor={tierFor}
          computePayoutFees={computePayoutFees}
          verifyPin={verifyPin}
          onConfirm={(amt, opts) => {
            const res = withdraw(amt, opts);
            if (res?.id) {
              settlePayout(res.id);                 // advance initiated → processing → settled
              onPayout?.({ ...res, amount: amt, destination: opts?.destination });  // for receipt + audit
            }
            return res;
          }}
          onClose={() => setShowWithdraw(false)}
        />
      )}

      {receiptFor && <PayoutReceipt payout={receiptFor} onClose={() => setReceiptFor(null)} />}
    </>
  );
}

// ── Payout receipt — itemises the payout and all statutory fees ──────────────
function PayoutReceipt({ payout, onClose }: any) {
  const f = payout.fees || {};
  const dest = payout.destination || { account: '0123456780', bank: BANK_NAME, name: 'Greenfield College International' };
  return (
    <Modal title="Payout receipt" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Close</button>
        <button className="btn btn-primary" onClick={() => downloadPayoutReceiptPdf({ payout })}>Download PDF</button>
      </>
    }>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Reference</div>
          <div style={{ fontFamily: 'monospace', fontWeight: 700 }}>{payout.reference}</div>
        </div>
        <span className={`badge ${payout.status === 'settled' ? 'badge-green' : payout.status === 'failed' ? 'badge-coral' : 'badge-amber'}`} style={{ textTransform: 'capitalize' }}>{payout.status}</span>
      </div>

      <div style={{ fontSize: 13, marginBottom: 14 }}>
        <RcptRow label="Date" value={fmtDate(payout.at)} />
        <RcptRow label="Destination" value={dest.name} />
        <RcptRow label="Account" value={`${dest.account} · ${dest.bank}`} />
      </div>

      <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', fontSize: 13 }}>
        <RcptRow label="Payout amount" value={fmt(f.amount ?? payout.amount)} bold />
        <RcptRow label="Processing fee" value={`− ${fmt(f.processingFee)}`} color="var(--coral)" indent />
        {f.statutoryFee > 0 && <RcptRow label="Statutory levy (EMTL)" value={`− ${fmt(f.statutoryFee)}`} color="var(--coral)" indent />}
        {f.vat > 0 && <RcptRow label="VAT (7.5% on processing fee)" value={`− ${fmt(f.vat)}`} color="var(--coral)" indent />}
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6 }}>
          <RcptRow label="Total debited from wallet" value={fmt(f.totalDebit ?? payout.gross)} bold />
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 10 }}>
        Statutory levy (₦50) applies to payouts of ₦10,000 and above; the ₦100 processing fee and 7.5% VAT apply to every payout. All charges are itemised above and recorded as standalone, linked entries in the Transactions table.
      </div>
    </Modal>
  );
}

function RcptRow({ label, value, bold, color, indent }: any) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', paddingLeft: indent ? 14 : 0 }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span style={{ fontWeight: bold ? 700 : 500, color: color || 'var(--ink)' }}>{value}</span>
    </div>
  );
}
