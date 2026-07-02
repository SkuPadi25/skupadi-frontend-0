import { useState, useRef } from 'react';
import { fmtDate } from '../utils/formatting';
import { Modal } from '../components/ui/index';
import Icon from '../components/Icon';
import DocumentsList from '../components/DocumentsList';

const NG_STATES = ['Lagos', 'Abuja (FCT)', 'Rivers', 'Oyo', 'Kano', 'Kaduna', 'Enugu', 'Other'];

// ── Secured contact change: dual-channel OTP (old + new) ─────────────────────
function SecuredContactChange({ field, label, current, onConfirm, onClose }: any) {
  const [step, setStep] = useState('enter');
  const [value, setValue] = useState('');
  const [otpOld, setOtpOld] = useState(false);
  const [otpNew, setOtpNew] = useState(false);

  return (
    <Modal title={`Change owner ${label.toLowerCase()}`} onClose={onClose} footer={
      step === 'enter'
        ? <><button className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!value || value === current} onClick={() => setStep('verify')}>Continue <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button></>
        : <><button className="btn btn-outline" onClick={() => setStep('enter')}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back</button>
            <button className="btn btn-primary" disabled={!otpOld || !otpNew} onClick={() => onConfirm(value)}>Confirm change</button></>
    }>
      <div className="warn-box" style={{ marginBottom: 16 }}>
        Your {label.toLowerCase()} is a security and recovery factor. Changing it is a verified security event — we confirm both the current and new {label.toLowerCase()}, log it, and alert all administrators.
      </div>
      {step === 'enter' ? (
        <div className="form-group">
          <label className="form-label">New {label.toLowerCase()}</label>
          <input className="form-input" value={value} onChange={e => setValue(e.target.value)} placeholder={`Current: ${current}`} />
        </div>
      ) : (
        <>
          <div style={{ fontSize: 13, marginBottom: 10 }}>Verify both to confirm:</div>
          <div className="form-group">
            <label className="form-label">Code sent to current {label.toLowerCase()}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" disabled={otpOld} style={{ flex: 1 }} placeholder="••••••" />
              <button className="btn btn-outline btn-sm" disabled={otpOld} onClick={() => setOtpOld(true)}>{otpOld ? '✓ Verified' : 'Verify'}</button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Code sent to new {label.toLowerCase()}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" disabled={otpNew} style={{ flex: 1 }} placeholder="••••••" />
              <button className="btn btn-outline btn-sm" disabled={otpNew} onClick={() => setOtpNew(true)}>{otpNew ? '✓ Verified' : 'Verify'}</button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}

// ── A read-only field (verified, changeable only by re-verification) ─────────
function LockedField({ label, value, hint }: any) {
  return (
    <div className="form-group">
      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{label}<Icon name="lock" size={11} /></label>
      <input className="form-input" value={value} disabled style={{ background: 'var(--bg)' }} />
      {hint && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

export default function SchoolProfilePage({ profile, updateProfile, documents = [], tier, rejectedDocs = [], setPage, onReupload, onViewDoc, onAudit, role }: any) {
  const canEdit = role === 'owner';
  const [op, setOp] = useState({ address: profile.address, lga: profile.lga, state: profile.state, phone: profile.phone });
  const [saved, setSaved] = useState(false);
  const [contactChange, setContactChange] = useState<any>(null);
  const [toast, setToast] = useState<any>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2600); }

  // Wrap re-upload to keep the audit trail + toast when a business doc is replaced.
  function handleReupload(docId: string, fileName: string) {
    const doc = documents.find((d: any) => d.id === docId);
    if (onReupload) onReupload(docId, fileName);
    if (doc && onAudit) onAudit('Re-uploaded document', `${doc.type} → pending re-verification`);
    if (doc) flash(`${doc.type} submitted — pending re-verification`);
  }

  const MAX_LOGO_MB = 2;
  function onLogo(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { flash('Please choose an image file (PNG, JPG, or SVG).'); return; }
    if (f.size > MAX_LOGO_MB * 1024 * 1024) { flash(`Logo must be under ${MAX_LOGO_MB}MB — that file is ${(f.size / 1024 / 1024).toFixed(1)}MB.`); return; }
    const reader = new FileReader();
    reader.onload = () => {
      updateProfile({ logo: reader.result });
      if (onAudit) onAudit('Updated school logo', f.name);
      flash('School logo updated');
    };
    reader.readAsDataURL(f);
  }
  function removeLogo() { updateProfile({ logo: null }); if (onAudit) onAudit('Removed school logo', ''); flash('Logo removed'); }

  // School initials for the logo placeholder — prefer the configured monogram
  // (the same mark used on invoices/receipts); otherwise derive from the
  // significant words of the school name (skipping common filler words).
  const FILLER = new Set(['college', 'school', 'international', 'academy', 'the', 'of', 'and', 'group', 'schools']);
  const monogram = profile.monogram
    || profile.name.split(/\s+/).filter(w => !FILLER.has(w.toLowerCase())).map(w => w[0]).join('').slice(0, 3).toUpperCase()
    || profile.name.slice(0, 2).toUpperCase();

  const dirty = op.address !== profile.address || op.lga !== profile.lga || op.state !== profile.state || op.phone !== profile.phone;

  function saveOperational() {
    updateProfile({ address: op.address, lga: op.lga, state: op.state, phone: op.phone });
    if (onAudit) onAudit('Updated school profile', 'Operational details (address/LGA/state/school phone)');
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  }

  function confirmContact(newVal) {
    updateProfile({ [contactChange.field]: newVal });
    if (onAudit) onAudit(`Changed owner ${contactChange.label.toLowerCase()}`, 'Verified via dual-channel OTP');
    flash(`Owner ${contactChange.label.toLowerCase()} changed — administrators notified`);
    setContactChange(null);
  }


  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        Your school’s identity. Operational details can be edited freely. Your contact (a recovery factor) and verified legal details are protected — changes require verification.
      </div>

      {/* School logo */}
      <div className="card">
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ position: 'relative', width: 72, height: 72, flexShrink: 0 }}>
            <div style={{ width: 72, height: 72, borderRadius: 14, background: profile.logo ? '#fff' : 'var(--forest)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', color: '#fff', fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 26 }}>
              {profile.logo
                ? <img src={profile.logo} alt="School logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                : monogram}
            </div>
            {canEdit && (
              <>
                <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={onLogo} style={{ display: 'none' }} />
                <button onClick={() => logoRef.current?.click()} title="Upload school logo"
                  style={{ position: 'absolute', bottom: -4, right: -4, width: 26, height: 26, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', color: 'var(--forest)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, boxShadow: '0 1px 4px rgba(0,0,0,.15)' }}>
                  <Icon name="camera" size={13} />
                </button>
              </>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 17 }}>{profile.name}</div>
              {(() => {
                const hasRejection = rejectedDocs && rejectedDocs.length > 0;
                const verified = tier === 3 && !hasRejection;
                const cfg = hasRejection
                  ? { cls: 'badge-coral', icon: 'warning', label: 'Action needed' }
                  : verified
                    ? { cls: 'badge-green', icon: 'check', label: 'Verified' }
                    : { cls: 'badge-amber', icon: 'clock', label: 'Verification pending' };
                return (
                  <button onClick={() => setPage?.('verification')} title="View verification status"
                    className={`badge ${cfg.cls}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: 'none', cursor: 'pointer' }}>
                    <Icon name={cfg.icon} size={12} /> {cfg.label}
                  </button>
                );
              })()}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
              This logo appears on your invoices and receipts. PNG, JPG, or SVG · up to {MAX_LOGO_MB}MB · a square image works best.
            </div>
            {canEdit && (
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => logoRef.current?.click()}>{profile.logo ? 'Change logo' : 'Upload logo'}</button>
                {profile.logo && <button className="btn btn-ghost btn-sm" onClick={removeLogo}>Remove</button>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Operational — freely editable */}
      <div className="card">
        <div className="card-header"><span className="card-title">Operational details</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Onboarded {fmtDate(profile.onboardedAt)}</div></div>
        <div className="card-body">
          <div className="form-group"><label className="form-label">Address</label>
            <input className="form-input" disabled={!canEdit} value={op.address} onChange={e => setOp({ ...op, address: e.target.value })} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">State</label>
              <select className="form-input" disabled={!canEdit} value={op.state} onChange={e => setOp({ ...op, state: e.target.value })}>{NG_STATES.map(s => <option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">LGA</label>
              <input className="form-input" disabled={!canEdit} value={op.lga} onChange={e => setOp({ ...op, lga: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">School phone (general line)</label>
            <input className="form-input" disabled={!canEdit} value={op.phone} onChange={e => setOp({ ...op, phone: e.target.value })} /></div>
          {canEdit && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button className="btn btn-primary" disabled={!dirty} onClick={saveOperational}>Save changes</button>
              {saved && <span style={{ fontSize: 13, color: 'var(--forest-mid)' }}>✓ Saved</span>}
            </div>
          )}
        </div>
      </div>

      {/* Owner contact — security-gated */}
      <div className="card">
        <div className="card-header"><span className="card-title">Owner contact</span><span className="badge badge-amber">Security-gated</span></div>
        <div className="card-body">
          <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>These receive OTPs, password resets and security alerts. Changing one is a verified security event.</p>
          {[['email', 'Email'], ['phone', 'Phone']].map(([f, l]) => (
            <div key={f} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f3f3' }}>
              <div><div style={{ fontSize: 11, color: 'var(--muted)' }}>Owner {l.toLowerCase()}</div><div style={{ fontWeight: 500 }}>{profile[f] || '—'}</div></div>
              {canEdit && <button className="btn btn-outline btn-sm" onClick={() => setContactChange({ field: f, label: l })}>Change (verify)</button>}
            </div>
          ))}
        </div>
      </div>

      {/* Verified legal — read-only */}
      <div className="card">
        <div className="card-header"><span className="card-title">Verified legal details</span><span className="badge badge-gray">Re-verification only</span></div>
        <div className="card-body">
          <LockedField label="Registered legal name" value={`${profile.name} Ltd`} hint="Tied to your CAC registration. Changing it requires re-verification on the Verification page." />
          <LockedField label="CAC (RC) number" value={profile.cacNumber || '— not provided —'} hint="Your corporate registration number with the CAC." />
          <LockedField label="Tax Identification Number (TIN)" value={profile.tin || '— not provided —'} hint="Used for tax compliance on your corporate account." />
          <LockedField label="Institution type" value={profile.type} hint="Set during academic configuration." />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Your settlement (payout) account is verified on the Verification &amp; compliance page and is where withdrawals are sent.</div>
        </div>
      </div>

      {/* Business documents — KYB. Owner identity (KYC) documents live under
          My Profile, scoped to the owner, not here on the business page. */}
      <div className="card">
        <div className="card-header"><span className="card-title">Business documents</span><span className="badge badge-gray">KYB · Protected</span></div>
        <DocumentsList
          documents={documents.filter(d => d.scope === 'business')}
          onReupload={handleReupload}
          onViewDoc={onViewDoc}
          canEdit={canEdit}
          onAccessLogged={() => flash('Document access logged')}
        />
        <div style={{ padding: '0 18px 14px', fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
          These are your school’s business-registration documents. Your personal identity documents (government photo ID, proof of residential address) are managed privately under <strong>My Profile → Identity verification</strong>. Replacing a verified document submits the new copy for re-verification — the current copy stays in effect until approved.
        </div>
      </div>

      {contactChange && (
        <SecuredContactChange field={contactChange.field} label={contactChange.label} current={profile[contactChange.field]} onConfirm={confirmContact} onClose={() => setContactChange(null)} />
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}
