import { useState, useRef } from 'react';
import { Modal } from '../components/ui/index';
import Icon from '../components/Icon';
import DocumentsList from '../components/DocumentsList';

/**
 * Profile — a user's own account (PRD §17).
 *  - Password: self-service, needs current password, no approval.
 *  - Email/phone: self-service but dual-channel verified; owner notified.
 *  - Role: read-only (only the owner changes roles, never self).
 *  - Owner: extra PIN + 24h freeze note; identity (BVN/NIN) never changeable.
 *  - Owner: personal identity documents (KYC — photo ID, proof of address) are
 *    managed here, scoped to the owner, not on the shared business profile.
 */
export default function ProfilePage({ currentUser, roleLabels, changePassword, updateContact, documents = [], onReupload, onViewDoc, onAudit, kyc }: any) {
  const u = currentUser;
  const [pwModal, setPwModal] = useState(false);
  const [contactModal, setContactModal] = useState<any>(null); // 'email' | 'phone'
  const [toast, setToast] = useState<any>(null);
  const [photo, setPhoto] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function onPhoto(e) {
    const f = e.target.files?.[0];
    if (f) {
      const reader = new FileReader();
      reader.onload = () => { setPhoto(reader.result); setToast('Profile photo updated'); setTimeout(() => setToast(null), 2400); };
      reader.readAsDataURL(f);
    }
    e.target.value = '';
  }
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2600); }

  // Re-upload of a personal identity document → pending re-verification (+ audit).
  function handleReupload(docId: string, fileName: string) {
    const doc = documents.find((d: any) => d.id === docId);
    if (onReupload) onReupload(docId, fileName);
    if (doc && onAudit) onAudit('Re-uploaded identity document', `${doc.type} → pending re-verification`);
    if (doc) flash(`${doc.type} submitted — pending re-verification`);
  }

  if (!u) return null;
  const isOwner = u.role === 'owner';

  const Row = ({ label, value, action, locked }: any) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
      <div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>{value}</div>
      </div>
      {locked
        ? <span style={{ fontSize: 11, color: 'var(--muted)' }}>locked</span>
        : action}
    </div>
  );

  return (
    <>
      <div style={{ maxWidth: 640 }}>
        {/* Identity header */}
        <div className="card">
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ position: 'relative', width: 56, height: 56 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--forest)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 20, overflow: 'hidden' }}>
                {photo
                  ? <img src={photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : u.name.split(' ').map(p => p[0]).slice(0, 2).join('')}
              </div>
              <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} />
              <button onClick={() => fileRef.current?.click()} title="Upload profile photo"
                style={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', color: 'var(--forest)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, boxShadow: '0 1px 4px rgba(0,0,0,.15)' }}>
                <Icon name="camera" size={12} />
              </button>
            </div>
            <div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>{u.name}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{roleLabels[u.role]} · Greenfield College International</div>
            </div>
          </div>
        </div>

        {/* Account details */}
        <div className="card">
          <div className="card-header"><span className="card-title">Account details</span></div>
          <div className="card-body" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <Row label="Full name" value={u.name} action={<span style={{ fontSize: 11, color: 'var(--muted)' }}>contact owner to change</span>} />
            <Row label="Email" value={u.email} action={<button className="btn btn-outline btn-sm" onClick={() => setContactModal('email')}>Change</button>} />
            <Row label="Phone" value={u.phone} action={<button className="btn btn-outline btn-sm" onClick={() => setContactModal('phone')}>Change</button>} />
            <Row label="Role" value={roleLabels[u.role]} locked />
          </div>
        </div>

        {/* Security */}
        <div className="card">
          <div className="card-header"><span className="card-title">Security</span></div>
          <div className="card-body" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <Row label="Password" value="••••••••" action={<button className="btn btn-outline btn-sm" onClick={() => setPwModal(true)}>Change</button>} />
            {isOwner && (
              <>
                <Row label="Wallet PIN" value="•• •• ••" action={<button className="btn btn-outline btn-sm" onClick={() => flash('Wallet PIN change requires current PIN + OTP')}>Change</button>} />
                <Row label="Identity (BVN / NIN)" value="Verified — locked to wallet" locked />
              </>
            )}
          </div>
          {isOwner && (
            <div style={{ padding: '12px 18px', fontSize: 11, color: 'var(--muted)', borderTop: '1px solid var(--border)', lineHeight: 1.6 }}>
              As the owner, changing your phone or email additionally requires your wallet PIN and triggers a 24-hour withdrawal freeze as a safety measure. Your verified identity (BVN/NIN) can never be changed in-app — that requires re-verification with our compliance team.
            </div>
          )}
        </div>

        {/* Identity verification (KYC) — owner only. The owner's PERSONAL identity
            documents live here, scoped to the owner, not on the shared business
            profile. Business documents (CAC/MoE/TIN) live under School Profile. */}
        {isOwner && (
          <div className="card">
            <div className="card-header">
              <div>
                <span className="card-title">Identity verification</span>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Your personal KYC documents — private to you</div>
              </div>
              <span className="badge badge-gray">KYC · Personal</span>
            </div>
            {/* Verified identity factors (status only — values never shown) */}
            {kyc && (
              <div className="card-body" style={{ paddingTop: 8, paddingBottom: 4 }}>
                {['bvn', 'nin', 'liveness'].map(k => kyc[k] && (
                  <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #f3f3f3' }}>
                    <span style={{ fontSize: 13 }}>{kyc[k].label}</span>
                    <span className={`badge badge-${kyc[k].status === 'verified' ? 'green' : kyc[k].status === 'rejected' ? 'coral' : 'amber'}`}>
                      {kyc[k].status === 'verified' ? 'Verified' : kyc[k].status === 'rejected' ? 'Rejected' : 'Pending'}
                    </span>
                  </div>
                ))}
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>Identity numbers (BVN, NIN) and the liveness scan are encrypted and never displayed — only their verification status.</div>
              </div>
            )}
            {/* Personal documents — upload / replace / re-verification */}
            <DocumentsList
              documents={documents.filter(d => d.scope === 'owner')}
              onReupload={handleReupload}
              onViewDoc={onViewDoc}
              canEdit
              onAccessLogged={() => flash('Document access logged')}
            />
            <div style={{ padding: '0 18px 14px', fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
              These documents verify <strong>you</strong> as the proprietor. They’re kept private to your account and aren’t visible on the school’s business profile. Replacing a verified document submits the new copy for re-verification — the current copy stays in effect until approved.
            </div>
          </div>
        )}
      </div>

      {/* Password modal */}
      {pwModal && <PasswordModal userId={u.id} changePassword={changePassword} onDone={() => { setPwModal(false); flash('Password updated'); }} onClose={() => setPwModal(false)} />}

      {/* Contact modal */}
      {contactModal && (
        <ContactModal
          field={contactModal}
          current={contactModal === 'email' ? u.email : u.phone}
          isOwner={isOwner}
          onSave={(val) => { updateContact(u.id, { [contactModal]: val }); setContactModal(null); flash(`${contactModal === 'email' ? 'Email' : 'Phone'} updated · owner notified`); }}
          onClose={() => setContactModal(null)}
        />
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}

function PasswordModal({ userId, changePassword, onDone, onClose }: any) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState<any>(null);

  function submit() {
    setErr(null);
    if (next !== confirm) { setErr('New passwords don’t match.'); return; }
    const res = changePassword(userId, current, next);
    if (res.error) { setErr(res.error); return; }
    onDone();
  }

  return (
    <Modal title="Change password" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}>Update password</button>
      </>
    }>
      <div className="info-box">Changing your password needs your current one. No approval required — it affects sign-in only. (Demo current password: demo1234)</div>
      {err && <div className="warn-box">{err}</div>}
      <div className="form-group"><label className="form-label">Current password</label>
        <input className="form-input" type="password" value={current} onChange={e => setCurrent(e.target.value)} />
      </div>
      <div className="form-group"><label className="form-label">New password</label>
        <input className="form-input" type="password" placeholder="At least 6 characters" value={next} onChange={e => setNext(e.target.value)} />
      </div>
      <div className="form-group"><label className="form-label">Confirm new password</label>
        <input className="form-input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} />
      </div>
    </Modal>
  );
}

function ContactModal({ field, current, isOwner, onSave, onClose }: any) {
  const [step, setStep] = useState('enter'); // enter → verify
  const [value, setValue] = useState('');
  const [otpOld, setOtpOld] = useState(false);
  const [otpNew, setOtpNew] = useState(false);
  const label = field === 'email' ? 'Email' : 'Phone';

  return (
    <Modal title={`Change ${label.toLowerCase()}`} onClose={onClose} footer={
      step === 'enter'
        ? <>
            <button className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!value} onClick={() => setStep('verify')}>Continue</button>
          </>
        : <>
            <button className="btn btn-outline" onClick={() => setStep('enter')}>Back</button>
            <button className="btn btn-primary" disabled={!otpOld || !otpNew} onClick={() => onSave(value)}>Confirm change</button>
          </>
    }>
      {step === 'enter' ? (
        <>
          <div className="info-box">
            For security we verify both the old and new {label.toLowerCase()}, and the owner is notified of the change.
            {isOwner && ' As the owner, this also requires your wallet PIN and starts a 24-hour withdrawal freeze.'}
          </div>
          <div className="form-group"><label className="form-label">Current {label.toLowerCase()}</label>
            <input className="form-input" value={current} disabled />
          </div>
          <div className="form-group"><label className="form-label">New {label.toLowerCase()}</label>
            <input className="form-input" placeholder={field === 'email' ? 'new@email.com' : '0801 234 5678'} value={value} onChange={e => setValue(e.target.value)} />
          </div>
        </>
      ) : (
        <>
          <div className="info-box">Confirm the codes sent to both your old and new {label.toLowerCase()}. (Any input works for the demo.)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input className="form-input" placeholder={`Code sent to old ${label.toLowerCase()}`} disabled={otpOld} style={{ flex: 1 }} />
              <button className="btn btn-outline btn-sm" disabled={otpOld} onClick={() => setOtpOld(true)}>{otpOld ? '✓' : 'Verify'}</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input className="form-input" placeholder={`Code sent to new ${label.toLowerCase()}`} disabled={otpNew} style={{ flex: 1 }} />
              <button className="btn btn-outline btn-sm" disabled={otpNew} onClick={() => setOtpNew(true)}>{otpNew ? '✓' : 'Verify'}</button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
