import Icon from './Icon';
import { useState } from 'react';
import { fmt } from '../utils/formatting';
import { BANK_NAME } from '../constants';

// ── A reusable "verify" field that mocks an async identity check ─────────────
function VerifyField({ label, placeholder, value, onChange, verified, onVerify, hint }: any) {
  const [checking, setChecking] = useState(false);
  function doVerify() {
    if (!value) return;
    setChecking(true);
    setTimeout(() => { setChecking(false); onVerify(); }, 700);
  }
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <input className="form-input" placeholder={placeholder} value={value}
          onChange={e => onChange(e.target.value)} disabled={verified} style={{ flex: 1 }} />
        {verified
          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0 12px', background: 'var(--forest-light)', color: 'var(--forest-mid)', borderRadius: 8, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>✓ Verified</span>
          : <button className="btn btn-outline" disabled={!value || checking} onClick={doVerify} style={{ whiteSpace: 'nowrap' }}>{checking ? 'Checking…' : 'Verify'}</button>}
      </div>
      {hint && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

// ── A mock upload tile ───────────────────────────────────────────────────────
function UploadTile({ label, done, onUpload, hint }: any) {
  return (
    <div onClick={() => !done && onUpload()} style={{
      border: `1.5px dashed ${done ? 'var(--forest-mid)' : 'var(--border)'}`, borderRadius: 10,
      padding: '16px', textAlign: 'center', cursor: done ? 'default' : 'pointer',
      background: done ? 'var(--forest-light)' : 'var(--bg)', transition: 'all .15s',
    }}>
      <div style={{ marginBottom: 6, color: done ? 'var(--forest-mid)' : 'var(--muted)' }}><Icon name={done ? 'check' : 'upload'} size={20} /></div>
      <div style={{ fontSize: 13, fontWeight: 600, color: done ? 'var(--forest-mid)' : 'var(--ink)' }}>{done ? `${label} uploaded` : label}</div>
      {hint && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{hint}</div>}
    </div>
  );
}

const NG_STATES = ['Lagos', 'Abuja (FCT)', 'Rivers', 'Oyo', 'Kano', 'Ogun', 'Kaduna', 'Enugu'];

export default function OnboardingFlow({ onEnterDashboard }: any) {
  const [step, setStep] = useState(1);

  // Step 1 — signup
  const [school, setSchool] = useState({ name: '', state: 'Lagos', lga: '', type: 'Secondary', email: '', phone: '', password: '' });
  const [emailOtp, setEmailOtp] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState(false);

  // Step 2 — KYC
  const [kyc, setKyc] = useState({ bvn: false, nin: false, idDoc: false, liveness: false, address: false });
  // Step 3 — KYB
  const [kyb, setKyb] = useState({ cac: false, moe: false, tin: false, account: false });
  const [acctNo, setAcctNo] = useState('');

  const levelFor = () => {
    const kycDone = Object.values(kyc).every(Boolean);
    const kybDone = Object.values(kyb).every(Boolean);
    if (kybDone && kycDone) return 3;
    if (kycDone) return 2;
    return 1;
  };
  const level = levelFor();

  const step1Done = school.name && emailOtp && phoneOtp && school.password.length >= 4;
  const kycDone = Object.values(kyc).every(Boolean);
  const kybDone = Object.values(kyb).every(Boolean);

  const STEPS = [
    { n: 1, label: 'School signup', time: '~2 min' },
    { n: 2, label: 'Owner identity (KYC)', time: '~5 min' },
    { n: 3, label: 'School verification (KYB)', time: '~5 min' },
    { n: 4, label: 'School setup', time: '~15 min' },
  ];

  const LEVELS = [
    { lvl: 1, label: 'Level 1 — explore', cap: '₦50,000/day', active: level >= 1 },
    { lvl: 2, label: 'Level 2 — collect payments', cap: '₦500,000/day', active: level >= 2 },
    { lvl: 3, label: 'Level 3 — full settlement', cap: 'Unlimited', active: level >= 3 },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex' }}>
      {/* Left rail — brand + steps + gating */}
      <div style={{ width: 320, background: 'var(--forest)', color: '#fff', padding: '32px 28px', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 4 }}>SkuPadi</div>
        <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 32 }}>Set up your school in minutes</div>

        {STEPS.map(s => {
          const state = s.n < step ? 'done' : s.n === step ? 'current' : 'todo';
          return (
            <div key={s.n} style={{ display: 'flex', gap: 12, marginBottom: 20, opacity: state === 'todo' ? 0.45 : 1 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: state === 'done' ? 'var(--amber)' : state === 'current' ? '#fff' : 'rgba(255,255,255,0.15)',
                color: state === 'done' ? 'var(--forest)' : state === 'current' ? 'var(--forest)' : '#fff',
              }}>{state === 'done' ? '✓' : s.n}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: 11, opacity: 0.6 }}>{s.time}</div>
              </div>
            </div>
          );
        })}

        <div style={{ marginTop: 'auto', paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <div style={{ fontSize: 11, opacity: 0.6, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Account level</div>
          {LEVELS.map(l => (
            <div key={l.lvl} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, opacity: l.active ? 1 : 0.4 }}>
              <span style={{ color: l.active ? 'var(--forest-mid)' : 'var(--border)', fontSize: 13 }}>{l.active ? '●' : '○'}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>{l.label}</div>
                <div style={{ fontSize: 10, opacity: 0.7 }}>{l.cap}</div>
              </div>
            </div>
          ))}
          <button onClick={onEnterDashboard} style={{ marginTop: 16, width: '100%', padding: '8px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>
            Skip to dashboard →
          </button>
        </div>
      </div>

      {/* Right — the active step */}
      <div style={{ flex: 1, padding: '48px 56px', overflowY: 'auto', maxHeight: '100vh' }}>
        <div style={{ maxWidth: 560 }}>

          {/* Progressive gating note */}
          <div style={{ marginBottom: 24, padding: '10px 14px', background: 'var(--sky-light)', border: '1px solid #b5d4f4', borderRadius: 8, fontSize: 12, color: 'var(--sky)' }}>
            You can explore the whole product after step 1. Verification (steps 2–3) unlocks payment collection — it never blocks setup.
          </div>

          {/* STEP 1 */}
          {step === 1 && (
            <>
              <h2 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 22, marginBottom: 4 }}>Create your school account</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>Just the basics to get you in. ~2 minutes.</p>

              <div className="form-group">
                <label className="form-label">School name</label>
                <input className="form-input" placeholder="e.g. Greenfield College International" value={school.name} onChange={e => setSchool({ ...school, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">State</label>
                  <select className="form-input" value={school.state} onChange={e => setSchool({ ...school, state: e.target.value })}>
                    {NG_STATES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">LGA / area</label>
                  <input className="form-input" placeholder="e.g. Eti-Osa" value={school.lga} onChange={e => setSchool({ ...school, lga: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">School type</label>
                <select className="form-input" value={school.type} onChange={e => setSchool({ ...school, type: e.target.value })}>
                  <option>Nursery & Primary</option><option>Secondary</option><option>Nursery, Primary & Secondary</option>
                </select>
              </div>

              <VerifyField label="Owner email" placeholder="you@school.com" value={school.email}
                onChange={v => setSchool({ ...school, email: v })} verified={emailOtp} onVerify={() => setEmailOtp(true)}
                hint={emailOtp ? 'Email confirmed via OTP.' : 'We send a one-time code to confirm.'} />
              <VerifyField label="Owner phone" placeholder="0801 234 5678" value={school.phone}
                onChange={v => setSchool({ ...school, phone: v })} verified={phoneOtp} onVerify={() => setPhoneOtp(true)}
                hint={phoneOtp ? 'Phone confirmed via OTP.' : 'We send a one-time code by SMS.'} />

              <div className="form-group">
                <label className="form-label">Create password</label>
                <input className="form-input" type="password" placeholder="At least 4 characters" value={school.password} onChange={e => setSchool({ ...school, password: e.target.value })} />
              </div>

              <button className="btn btn-primary" disabled={!step1Done} onClick={() => setStep(2)} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                Create account &amp; continue
              </button>
              <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 10 }}>
                Your account is created the moment both email and phone are confirmed.
              </div>
            </>
          )}

          {/* STEP 2 — KYC */}
          {step === 2 && (
            <>
              <h2 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 22, marginBottom: 4 }}>Verify your identity</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>As the school owner, this unlocks payment collection (Level 2). Your identity is locked to the wallet.</p>

              <VerifyField label="BVN (Bank Verification Number)" placeholder="11-digit BVN" value={kyc.bvn ? '22•••••••••' : ''} onChange={() => {}} verified={kyc.bvn} onVerify={() => setKyc({ ...kyc, bvn: true })} hint="The foundation of your financial identity." />
              <VerifyField label="NIN (National ID Number)" placeholder="11-digit NIN" value={kyc.nin ? '12•••••••••' : ''} onChange={() => {}} verified={kyc.nin} onVerify={() => setKyc({ ...kyc, nin: true })} hint="Required for financial transactions in Nigeria." />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 8, marginBottom: 16 }}>
                <UploadTile label="Government photo ID" done={kyc.idDoc} onUpload={() => setKyc({ ...kyc, idDoc: true })} hint="Passport, NIN card, or licence" />
                <UploadTile label="Liveness selfie" done={kyc.liveness} onUpload={() => setKyc({ ...kyc, liveness: true })} hint="Matched to your ID" />
              </div>
              <UploadTile label="Proof of address" done={kyc.address} onUpload={() => setKyc({ ...kyc, address: true })} hint="Utility bill or recent bank statement" />

              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button className="btn btn-outline" onClick={() => setStep(1)}>Back</button>
                <button className="btn btn-primary" disabled={!kycDone} onClick={() => setStep(3)} style={{ flex: 1, justifyContent: 'center' }}>
                  {kycDone ? 'Identity verified — continue' : 'Complete all checks to continue'}
                </button>
              </div>
              {kycDone && <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--forest-light)', borderRadius: 8, fontSize: 12, color: 'var(--forest-mid)' }}>✓ Level 2 unlocked — you can now collect payments (up to ₦500,000/day until KYB completes).</div>}
            </>
          )}

          {/* STEP 3 — KYB */}
          {step === 3 && (
            <>
              <h2 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 22, marginBottom: 4 }}>Verify your school</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>This lifts the settlement cap and enables withdrawals (Level 3).</p>

              <VerifyField label="CAC / Business registration" placeholder="RC, BN, or IT number" value={kyb.cac ? 'RC ••••••' : ''} onChange={() => {}} verified={kyb.cac} onVerify={() => setKyb({ ...kyb, cac: true })} hint="Company, business name, or incorporated trustees." />
              <VerifyField label="TIN (Tax ID)" placeholder="Tax Identification Number" value={kyb.tin ? '••••••••' : ''} onChange={() => {}} verified={kyb.tin} onVerify={() => setKyb({ ...kyb, tin: true })} />

              <div className="form-group">
                <label className="form-label">Settlement bank account</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-input" placeholder="10-digit account number" value={acctNo} onChange={e => setAcctNo(e.target.value)} disabled={kyb.account} style={{ flex: 1 }} />
                  {kyb.account
                    ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0 12px', background: 'var(--forest-light)', color: 'var(--forest-mid)', borderRadius: 8, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>✓ {BANK_NAME}</span>
                    : <button className="btn btn-outline" disabled={!acctNo} onClick={() => setKyb({ ...kyb, account: true })} style={{ whiteSpace: 'nowrap' }}>Verify</button>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Verified by a ₦1 penny-drop. Withdrawals are locked to this account.</div>
              </div>

              <div style={{ marginTop: 8 }}>
                <UploadTile label="State MoE operating licence" done={kyb.moe} onUpload={() => setKyb({ ...kyb, moe: true })} hint="Proves you are an accredited school — reviewed by our team" />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button className="btn btn-outline" onClick={() => setStep(2)}>Back</button>
                <button className="btn btn-primary" disabled={!kybDone} onClick={() => setStep(4)} style={{ flex: 1, justifyContent: 'center' }}>
                  {kybDone ? 'School verified — continue' : 'Complete all checks to continue'}
                </button>
              </div>
              {kybDone && <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--forest-light)', borderRadius: 8, fontSize: 12, color: 'var(--forest-mid)' }}>✓ Level 3 unlocked — unlimited settlement and withdrawals enabled.</div>}
            </>
          )}

          {/* STEP 4 — setup → enter */}
          {step === 4 && (
            <>
              <h2 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 22, marginBottom: 4 }}>You’re all set</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>Your wallet is active and verified. The last step is configuring your school — classes, fees, and students — which you do inside the dashboard.</p>

              <div style={{ background: 'var(--forest-light)', borderRadius: 12, padding: 20, marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span style={{ color: 'var(--forest-mid)', fontSize: 22 }}>●</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--forest)' }}>Level 3 — fully verified</div>
                    <div style={{ fontSize: 12, color: 'var(--forest-mid)' }}>Collect, settle, and withdraw with no caps.</div>
                  </div>
                </div>
                {[
                  ['Account created', true],
                  ['Owner identity verified (KYC)', true],
                  ['School verified (KYB)', true],
                  ['Settlement account linked', true],
                ].map(([label, done]) => (
                  <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '4px 0', color: 'var(--forest-mid)' }}>✓ {label}</div>
                ))}
              </div>

              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20 }}>
                Inside the dashboard you’ll set up your fee schedule and add students, then open your first term to generate invoices — typically within 30 minutes.
              </div>

              <button className="btn btn-primary" onClick={onEnterDashboard} style={{ width: '100%', justifyContent: 'center', fontSize: 15, padding: '12px' }}>
                Enter dashboard →
              </button>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
