import Icon from '../components/Icon';
import { useState } from 'react';
import { fmtDate } from '../utils/formatting';
import { Modal, EmptyState } from '../components/ui/index';
import { AUDIT_CATEGORIES } from '../hooks/useAuditLog';

const ROLE_DESC = {
  owner:      'Wallet, billing, user management, full access. The root of trust.',
  director:   'Approvals and full read access. No wallet, no user management.',
  bursar:     'Full operational access — students, fees, invoices. No wallet.',
  accountant: 'Read and export only — reconciliation and reports. No write access.',
};

// Role reference cards
const ROLE_CARDS = [
  { id: 'owner',      icon: 'shield',  tone: 'forest', title: 'Owner / Proprietor', sub: 'Root of trust',
    can: ['Full access to everything', 'Wallet & withdrawals', 'Authorise refunds', 'Manage users & roles', 'Verification & compliance'] },
  { id: 'director',   icon: 'user',    tone: 'sky', title: 'Director', sub: 'Oversight & approvals',
    can: ['Approve requests', 'Full read access', 'View reports', 'No wallet access', 'No user management'] },
  { id: 'bursar',     icon: 'calc',    tone: 'amber', title: 'Bursar', sub: 'Day-to-day operations',
    can: ['Students, fees & invoices', 'Record payments', 'Send reminders', 'Invoice branding', 'No wallet · no refunds'] },
  { id: 'accountant', icon: 'chart',   tone: 'purple', title: 'Accountant', sub: 'Reconcile & report',
    can: ['Resolve reconciliation', 'View all records', 'Export data', 'No write access', 'No wallet'] },
];

// Permission matrix. access: 'full' | 'view' | 'none'. sod = separation-of-duties
// control (locked, can't be toggled). safe = owner may toggle (non-money-movement).
const PERM_GROUPS = [
  { group: 'Operations', perms: [
    { label: 'Students & enrolment',    owner: 'full', director: 'view', bursar: 'full', accountant: 'view' },
    { label: 'Fees, plans & discounts', owner: 'full', director: 'view', bursar: 'full', accountant: 'view' },
    { label: 'Invoices & receipts',     owner: 'full', director: 'view', bursar: 'full', accountant: 'view' },
    { label: 'Invoice branding',        owner: 'full', director: 'none', bursar: 'full', accountant: 'none', safe: true },
    { label: 'Send parent messages',    owner: 'full', director: 'none', bursar: 'full', accountant: 'none', safe: true },
  ]},
  { group: 'Money movement', locked: true, perms: [
    { label: 'View wallet balance',     owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Withdraw to bank',        owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Authorise refunds',       owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Resolve reconciliation',  owner: 'full', director: 'none', bursar: 'none', accountant: 'full', sod: true },
  ]},
  { group: 'Governance', perms: [
    { label: 'Reports & exports',       owner: 'full', director: 'view', bursar: 'view', accountant: 'full', safe: true },
    { label: 'Approve requests',        owner: 'full', director: 'full', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Manage users & roles',    owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Verification & compliance', owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
    { label: 'Audit log',               owner: 'full', director: 'none', bursar: 'none', accountant: 'none', sod: true },
  ]},
];

function InviteModal({ seatsLeft, roleLabels, onInvite, onClose }: any) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('bursar');
  const [err, setErr] = useState<string | null>(null);

  function submit() {
    if (!name.trim() || !phone.trim()) { setErr('Name and phone are required.'); return; }
    const res = onInvite({ name, phone, role });
    if (res.error) { setErr(res.error); return; }
    onClose();
  }

  return (
    <Modal title="Invite a user" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}>Send invite</button>
      </>
    }>
      <div className="info-box">They’ll get an SMS link to set their own password. They count as a used seat once invited. {seatsLeft} seat{seatsLeft !== 1 ? 's' : ''} remaining.</div>
      {err && <div className="warn-box">{err}</div>}
      <div className="form-group"><label className="form-label">Full name</label>
        <input className="form-input" placeholder="e.g. Mr. Sina Okoro" value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div className="form-group"><label className="form-label">Phone number</label>
        <input className="form-input" placeholder="0801 234 5678" value={phone} onChange={e => setPhone(e.target.value)} />
      </div>
      <div className="form-group"><label className="form-label">Role</label>
        <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
          {['director', 'bursar', 'accountant'].map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
        </select>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>{ROLE_DESC[role]}</div>
      </div>
    </Modal>
  );
}

// ── Permission cell — SVG markers, no emoji ──────────────────────────────────
function PermCell({ access, safe, on, onToggle }: any) {
  if (safe && onToggle) {
    return (
      <td style={{ textAlign: 'center' }}>
        <button onClick={onToggle} title={on ? 'Enabled — click to disable' : 'Disabled — click to enable'}
          style={{ width: 34, height: 20, borderRadius: 20, border: 'none', background: on ? 'var(--forest-mid)' : 'var(--border)', position: 'relative', cursor: 'pointer', transition: 'background .15s', padding: 0 }}>
          <span style={{ position: 'absolute', top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left .15s' }} />
        </button>
      </td>
    );
  }
  const meta = access === 'full'
    ? { name: 'check', color: 'var(--forest-mid)', bg: 'var(--forest-light)' }
    : access === 'view'
    ? { name: 'search', color: 'var(--sky)', bg: 'var(--sky-light)' }
    : { name: 'close', color: 'var(--muted)', bg: 'var(--bg)' };
  return (
    <td style={{ textAlign: 'center' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: meta.bg, color: meta.color }}>
        <Icon name={meta.name} size={14} />
      </span>
      {access === 'view' && <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 1 }}>view</div>}
    </td>
  );
}

function RolesPermissionsTab({ roleLabels, safeToggles, onToggleSafe }: any) {
  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        Roles are fixed so that no single person can move money unchecked — this separation of duties is a built-in control. Money-movement permissions are locked for your protection; a few operational permissions can be adjusted.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 24 }}>
        {ROLE_CARDS.map(r => (
          <div key={r.id} className="card" style={{ margin: 0 }}>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--bg)', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon} size={17} /></span>
                <div><div style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.sub}</div></div>
              </div>
              {r.can.map((c, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, padding: '3px 0', color: c.startsWith('No') ? 'var(--muted)' : 'var(--ink)' }}>
                  <Icon name={c.startsWith('No') ? 'close' : 'check'} size={12} style={{ color: c.startsWith('No') ? 'var(--muted)' : 'var(--forest-mid)', flexShrink: 0 }} />
                  {c}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Permission matrix</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>What each role can do across the app</div></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Permission</th>
                {ROLE_CARDS.map(r => <th key={r.id}>{roleLabels[r.id] || r.title.split(' ')[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {PERM_GROUPS.map(g => [
                <tr key={g.group} style={{ background: 'var(--bg)' }}>
                  <td colSpan={5} style={{ textAlign: 'left', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--muted)', padding: '8px 12px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {g.locked && <Icon name="lock" size={11} />}{g.group}{g.locked && <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>· locked control</span>}
                    </span>
                  </td>
                </tr>,
                ...g.perms.map((p) => {
                  const isSafe = p.safe && !p.sod;
                  return (
                    <tr key={p.label}>
                      <td style={{ textAlign: 'left' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {p.label}
                          {p.sod && <span title="Separation-of-duties control — locked for your protection" style={{ color: 'var(--muted)', display: 'inline-flex' }}><Icon name="lock" size={11} /></span>}
                          {isSafe && <span className="badge badge-sky" style={{ fontSize: 9 }}>adjustable</span>}
                        </span>
                      </td>
                      {ROLE_CARDS.map(r => {
                        const togglable = isSafe && r.id === 'bursar';
                        return (
                          <PermCell key={r.id}
                            access={p[r.id]}
                            safe={togglable}
                            on={togglable ? (safeToggles[p.label] !== false) : undefined}
                            onToggle={togglable ? () => onToggleSafe(p.label) : undefined}
                          />
                        );
                      })}
                    </tr>
                  );
                }),
              ])}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 16, padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--muted)', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="check" size={12} style={{ color: 'var(--forest-mid)' }} /> Full access</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="search" size={12} style={{ color: 'var(--sky)' }} /> View only</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="close" size={12} /> No access</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="lock" size={12} /> Locked (separation of duties)</span>
        </div>
      </div>
    </>
  );
}

// ── Activity & sessions tab ──────────────────────────────────────────────────
function deviceIcon(device = '') {
  const d = device.toLowerCase();
  if (d.includes('iphone') || d.includes('android') || d.includes('phone')) return 'phone';
  return 'card'; // laptop/desktop — use a monitor-ish glyph
}

function ActivitySessionsTab({ events = [], users = [], sessions = [], roleLabels, onRevoke, onRevokeAll, onAudit }: any) {
  const [actor, setActor] = useState('all');
  const [cat, setCat] = useState('all');
  const [range, setRange] = useState('all');
  const [expandedUser, setExpandedUser] = useState<any>(null);

  function inRange(at) {
    if (range === 'all') return true;
    const days = ({ '24h': 1, '7d': 7, '30d': 30 } as Record<string, number>)[range] ?? 3650;
    return new Date(at) >= new Date(Date.now() - days * 86400000);
  }

  const filtered = events.filter(e =>
    (actor === 'all' || e.actor === actor) &&
    (cat === 'all' || e.cat === cat) &&
    inRange(e.at)
  );

  const actors = [...new Set(events.map((e: any) => e.actor))] as string[];

  function sessionsFor(userId) { return sessions.filter(s => s.userId === userId); }

  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        Track everything that happens in your school’s account — every action with its actor and timestamp, plus where each user is signed in from. Sign-in device, IP, and location are captured securely at login.
      </div>

      {/* Active sessions / recent logins per user */}
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Sessions &amp; recent logins</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Where each user is signed in — review and revoke access</div></div>
        </div>
        <div className="card-body" style={{ paddingTop: 4 }}>
          {users.filter(u => u.status === 'active').map(u => {
            const us = sessionsFor(u.id);
            const open = expandedUser === u.id;
            return (
              <div key={u.id} style={{ borderBottom: '1px solid #f3f3f3', padding: '10px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={() => setExpandedUser(open ? null : u.id)}>
                  <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--forest)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{u.name.split(' ').map(p => p[0]).slice(0, 2).join('')}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{u.name} <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>· {roleLabels[u.role]}</span></div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{us.length} active session{us.length !== 1 ? 's' : ''}{us[0] ? ` · last ${us[0].location}` : ''}</div>
                  </div>
                  <Icon name={open ? 'chevron-left' : 'chevron-right'} size={14} style={{ color: 'var(--muted)', transform: open ? 'rotate(90deg)' : 'none' }} />
                </div>
                {open && (
                  <div style={{ marginLeft: 42, marginTop: 8 }}>
                    {us.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>No active sessions.</div> : us.map(s => (
                      <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid #f7f7f7' }}>
                        <span style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--bg)', color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={deviceIcon(s.device)} size={14} /></span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 500 }}>{s.device} · {s.browser} {s.current && <span className="badge badge-green" style={{ fontSize: 9, marginLeft: 4 }}>This device</span>}</div>
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.location} · IP {s.ip} · {fmtDate(s.at)}</div>
                        </div>
                        {!s.current && <button className="btn btn-outline btn-sm" onClick={() => { onRevoke(s.id); onAudit && onAudit('Revoked session', `${u.name} · ${s.device} · ${s.location}`); }}>Revoke</button>}
                      </div>
                    ))}
                    {us.filter(s => !s.current).length > 0 && (
                      <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => { onRevokeAll(u.id); onAudit && onAudit('Revoked other sessions', u.name); }}>Sign out all other devices</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12, lineHeight: 1.6 }}>
            Device, IP, and approximate location are captured securely at sign-in. Revoking a session signs that device out immediately. Staff are informed that login activity is recorded.
          </div>
        </div>
      </div>

      {/* Activity timeline */}
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Activity timeline</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Every action, with actor and timestamp</div></div>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', paddingBottom: 8 }}>
          <select className="form-input" style={{ width: 'auto', minWidth: 160 }} value={actor} onChange={e => setActor(e.target.value)}>
            <option value="all">All users</option>
            {actors.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="form-input" style={{ width: 'auto', minWidth: 150 }} value={cat} onChange={e => setCat(e.target.value)}>
            <option value="all">All activity</option>
            {Object.entries(AUDIT_CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
          <select className="form-input" style={{ width: 'auto', minWidth: 130 }} value={range} onChange={e => setRange(e.target.value)}>
            <option value="all">All time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 'auto' }}>{filtered.length} event{filtered.length !== 1 ? 's' : ''}</span>
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon="search" message="No activity matches these filters." />
        ) : (
          <div style={{ padding: '0 4px 8px' }}>
            {filtered.map((e, i) => {
              const c = AUDIT_CATEGORIES[e.cat] || { tone: 'gray', icon: 'doc', label: e.cat };
              return (
                <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 14px', borderTop: i ? '1px solid #f3f3f3' : 'none' }}>
                  <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg)', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={c.icon} size={15} /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13 }}><strong>{e.actor}</strong> · {e.action}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{e.target}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap', textAlign: 'right' }}>{fmtDate(e.at)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

export default function UserManagementPage({
  role, users, seatsUsed, seatsLeft, maxSeats, roleLabels,
  inviteUser, changeRole, removeUser, acceptInvite,
  events = [], sessions = [], onRevokeSession, onRevokeAllSessions, onAudit,
}: any) {
  const [invite, setInvite] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<any>(null);
  const [tab, setTab] = useState('users');
  const [safeToggles, setSafeToggles] = useState<any>({});
  const toggleSafe = (label) => setSafeToggles(s => ({ ...s, [label]: s[label] === false ? true : false }));

  if (role !== 'owner') {
    return (
      <div style={{ maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
        <div style={{ marginBottom: 12, color: 'var(--muted)' }}><Icon name="lock" size={32} /></div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>User management is owner-only</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>Only the school owner can add, remove, or change the role of users. Switch to the Owner role (top-right) to manage them.</div>
      </div>
    );
  }

  const atLimit = seatsLeft <= 0;

  return (
    <>
      <div style={{ display: 'flex', gap: 4, marginBottom: 18, borderBottom: '1px solid var(--border)' }}>
        {[['users', 'Users'], ['roles', 'Roles & permissions'], ['activity', 'Activity & sessions']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            style={{ padding: '9px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
              color: tab === id ? 'var(--forest-mid)' : 'var(--muted)',
              borderBottom: `2px solid ${tab === id ? 'var(--forest-mid)' : 'transparent'}`, marginBottom: -1 }}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'roles' ? (
        <RolesPermissionsTab roleLabels={roleLabels} safeToggles={safeToggles} onToggleSafe={toggleSafe} />
      ) : tab === 'activity' ? (
        <ActivitySessionsTab events={events} users={users} sessions={sessions} roleLabels={roleLabels}
          onRevoke={onRevokeSession} onRevokeAll={onRevokeAllSessions} onAudit={onAudit} />
      ) : (
      <>
      <div className="stats-row-3">
        <div className="stat"><div className="stat-label">Seats used</div><div className="stat-val">{seatsUsed} <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 400 }}>of {maxSeats}</span></div></div>
        <div className="stat"><div className="stat-label">Active</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{users.filter(u => u.status === 'active').length}</div></div>
        <div className="stat"><div className="stat-label">Pending invites</div><div className="stat-val" style={{ color: 'var(--amber)' }}>{users.filter(u => u.status === 'pending').length}</div></div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Users</span>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{seatsUsed} of {maxSeats} seats used{atLimit ? ' — at limit' : ''}</div>
          </div>
          <button className="btn btn-primary btn-sm" disabled={atLimit} onClick={() => setInvite(true)}>
            {atLimit ? 'All seats in use' : '+ Invite user'}
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>User</th><th>Phone</th><th>Role</th><th>Status</th><th>Last login</th><th></th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 500 }}>{u.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.email}</div>
                  </td>
                  <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)' }}>{u.phone}</td>
                  <td style={{ textAlign: 'left' }}>
                    {u.role === 'owner'
                      ? <span className="badge badge-green" title="The owner role can't be reassigned in-app">Owner</span>
                      : (
                        <select className="form-input" style={{ width: 130, padding: '4px 8px', fontSize: 12 }}
                          value={u.role} onChange={e => changeRole(u.id, e.target.value)}>
                          {['director', 'bursar', 'accountant'].map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
                        </select>
                      )}
                  </td>
                  <td>
                    {u.status === 'active'
                      ? <span className="badge badge-green">Active</span>
                      : <span className="badge badge-amber">Pending</span>}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--muted)' }}>{u.lastLogin ? fmtDate(u.lastLogin) : '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {u.status === 'pending' && <button className="btn btn-outline btn-sm" onClick={() => acceptInvite(u.id)}>Simulate accept</button>}
                      {u.role !== 'owner' && <button className="btn btn-danger btn-sm" onClick={() => setConfirmRemove(u)}>Remove</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ padding: '12px 18px', fontSize: 11, color: 'var(--muted)', borderTop: '1px solid var(--border)', lineHeight: 1.6 }}>
          Roles are fixed and named after the job. The Owner role can’t be reassigned in-app; transfer is an off-platform re-KYC process. Removing a user invalidates their session immediately and frees the seat. See the Roles &amp; permissions tab for what each role can do.
        </div>
      </div>
      </>
      )}

      {invite && <InviteModal seatsLeft={seatsLeft} roleLabels={roleLabels} onInvite={inviteUser} onClose={() => setInvite(false)} />}

      {confirmRemove && (
        <Modal title="Remove user" onClose={() => setConfirmRemove(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setConfirmRemove(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => { removeUser(confirmRemove.id); setConfirmRemove(null); }}>Remove user</button>
          </>
        }>
          <p style={{ fontSize: 14 }}>Remove <strong>{confirmRemove.name}</strong> ({roleLabels[confirmRemove.role]})? Their session ends immediately and the seat is freed. This can’t be undone, but you can re-invite them later.</p>
        </Modal>
      )}
    </>
  );
}
