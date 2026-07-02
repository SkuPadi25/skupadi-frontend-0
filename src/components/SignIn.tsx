import Icon from './Icon';
import { useState } from 'react';

/**
 * SignIn — the auth entry screen. Three modes:
 *   signin → email + password, with error + lockout handling
 *   forgot → enter email to receive a reset code
 *   reset  → enter code + new password
 */
export default function SignIn({ onSignIn, onReset, onNewSchool }: any) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('owner@greenfield.ng');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<any>(null);
  const [locked, setLocked] = useState(false);

  // reset flow
  const [resetEmail, setResetEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [resetMsg, setResetMsg] = useState<any>(null);

  function submitSignIn() {
    setError(null);
    const res = onSignIn(email, password);
    if (res.error) { setError(res.error); setLocked(!!res.locked); setPassword(''); }
  }

  function submitForgot() {
    setResetMsg(null);
    const res = onReset ? onReset(resetEmail, 'request') : { ok: true };
    if (res.error) { setResetMsg({ type: 'err', text: res.error }); return; }
    setResetMsg({ type: 'ok', text: 'A 6-digit reset code has been sent. (Demo code: 123456)' });
    setMode('reset');
  }

  function submitReset() {
    setResetMsg(null);
    if (code !== '123456') { setResetMsg({ type: 'err', text: 'Incorrect reset code. Try 123456 for the demo.' }); return; }
    if (newPass.length < 6) { setResetMsg({ type: 'err', text: 'New password must be at least 6 characters.' }); return; }
    if (onReset) onReset(resetEmail, 'confirm');
    setMode('signin');
    setLocked(false);
    setError(null);
    setResetMsg(null);
    alert('Password reset. Sign in with your new password (or the demo password: demo1234).');
  }

  const card = {
    width: 400, maxWidth: '92vw', background: '#fff', borderRadius: 14,
    boxShadow: '0 8px 40px rgba(0,0,0,0.12)', padding: '32px 32px 28px',
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, var(--forest) 0%, var(--forest-mid) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={card}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 22, color: 'var(--forest)' }}>SkuPadi</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
            {mode === 'signin' ? 'Sign in to your school' : mode === 'forgot' ? 'Reset your password' : 'Set a new password'}
          </div>
        </div>

        {/* ── SIGN IN ── */}
        {mode === 'signin' && (
          <>
            {error && (
              <div style={{ background: locked ? 'var(--coral-light)' : '#fdf3e6', border: `1px solid ${locked ? '#f5c0bb' : '#f0d9a8'}`, borderRadius: 8, padding: '10px 12px', fontSize: 12, color: locked ? 'var(--coral)' : '#92610a', marginBottom: 16, display: 'flex', gap: 8 }}>
                <span style={{ display: 'inline-flex' }}><Icon name={locked ? 'lock' : 'warning'} size={14} /></span><span>{error}</span>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitSignIn()} />
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Password</label>
                <button onClick={() => { setMode('forgot'); setResetEmail(email); }} style={{ fontSize: 11, color: 'var(--sky)', background: 'none', border: 'none', cursor: 'pointer' }}>Forgot password?</button>
              </div>
              <input className="form-input" type="password" placeholder="Enter your password" value={password}
                onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitSignIn()} />
            </div>

            <button className="btn btn-primary" onClick={submitSignIn} disabled={locked} style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>Sign in</button>

            {locked && (
              <button className="btn btn-outline" onClick={() => { setMode('forgot'); setResetEmail(email); }} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Reset password to unlock</button>
            )}

            <div style={{ marginTop: 18, padding: '10px 12px', background: 'var(--bg)', borderRadius: 8, fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--ink)' }}>Demo accounts</strong> — password <code style={{ color: 'var(--forest-mid)' }}>demo1234</code><br />
              owner@greenfield.ng · bursar@greenfield.ng · accounts@greenfield.ng<br />
              <span style={{ color: 'var(--coral)' }}>Try a wrong password 3× to see lockout.</span>
            </div>

            <div style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: 'var(--muted)' }}>
              New school? <button onClick={onNewSchool} style={{ color: 'var(--forest-mid)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Create an account</button>
            </div>
          </>
        )}

        {/* ── FORGOT ── */}
        {mode === 'forgot' && (
          <>
            {resetMsg && <div style={{ background: resetMsg.type === 'err' ? 'var(--coral-light)' : 'var(--forest-light)', borderRadius: 8, padding: '10px 12px', fontSize: 12, color: resetMsg.type === 'err' ? 'var(--coral)' : 'var(--forest-mid)', marginBottom: 16 }}>{resetMsg.text}</div>}
            <div className="form-group">
              <label className="form-label">Account email</label>
              <input className="form-input" placeholder="you@school.com" value={resetEmail} onChange={e => setResetEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitForgot()} />
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>We’ll send a 6-digit code to your email and phone.</div>
            </div>
            <button className="btn btn-primary" onClick={submitForgot} disabled={!resetEmail} style={{ width: '100%', justifyContent: 'center' }}>Send reset code</button>
            <div style={{ textAlign: 'center', marginTop: 16, fontSize: 12 }}>
              <button onClick={() => setMode('signin')} style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back to sign in</button>
            </div>
          </>
        )}

        {/* ── RESET ── */}
        {mode === 'reset' && (
          <>
            {resetMsg && <div style={{ background: resetMsg.type === 'err' ? 'var(--coral-light)' : 'var(--forest-light)', borderRadius: 8, padding: '10px 12px', fontSize: 12, color: resetMsg.type === 'err' ? 'var(--coral)' : 'var(--forest-mid)', marginBottom: 16 }}>{resetMsg.text}</div>}
            <div className="form-group">
              <label className="form-label">Reset code</label>
              <input className="form-input" placeholder="6-digit code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            </div>
            <div className="form-group">
              <label className="form-label">New password</label>
              <input className="form-input" type="password" placeholder="At least 6 characters" value={newPass} onChange={e => setNewPass(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitReset()} />
            </div>
            <button className="btn btn-primary" onClick={submitReset} style={{ width: '100%', justifyContent: 'center' }}>Set new password</button>
            <div style={{ textAlign: 'center', marginTop: 16, fontSize: 12 }}>
              <button onClick={() => setMode('signin')} style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back to sign in</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
