import { useState } from 'react';
import { NAV_GROUPS, TERM_LABEL } from '../constants';
import NotificationBell from './NotificationBell';
import NavIcon from './NavIcon';
import Icon from './Icon';

const ROLE_LABELS = {
  owner: 'Owner / Proprietor', director: 'Director', bursar: 'Bursar', accountant: 'Accountant',
};

export function Sidebar({ page, onNavigate, role, onHelp }: any) {
  const [collapsed, setCollapsed] = useState(false);
  const Item = ({ id, label }: any) => (
    <div className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => onNavigate(id)} title={collapsed ? label : undefined}>
      <NavIcon name={id} />
      <span>{label}</span>
    </div>
  );

  // For each group, keep only items the role may see; drop groups left empty.
  const groups = NAV_GROUPS
    .map(g => ({ ...g, items: g.items.filter((it: any) =>
      (!it.ownerOnly || role === 'owner') && (!it.roles || it.roles.includes(role))) }))
    .filter(g => g.items.length > 0);

  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">S</div>
        <div className="sidebar-logo-text">
          <div className="school-name">SkuPadi</div>
          <div className="school-tag">School payments</div>
        </div>
      </div>
      <button className="sidebar-toggle" onClick={() => setCollapsed(c => !c)} title={collapsed ? 'Expand menu' : 'Collapse menu'}>
        <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size={16} />
      </button>

      {groups.map((g, i) => (
        <div key={i}>
          {g.label && <div className="nav-label">{g.label}</div>}
          {g.items.map((it: any) => <Item key={it.id} id={it.id} label={it.label} />)}
        </div>
      ))}

      {onHelp && (
        <div className="nav-item nav-help" onClick={onHelp} title="Help & support">
          <Icon name="help" size={18} />
          <span>Help &amp; support</span>
        </div>
      )}
    </div>
  );
}

// Persistent verification status chip — visible on every page, links to the
// Verification ladder. Distinct states: fully verified, in-progress, action-needed.
function VerificationBadge({ tier, tierProgress, rejectedDocs = [], onClick }: any) {
  const hasRejection = (rejectedDocs && rejectedDocs.length > 0) || tierProgress?.hasRejection;
  const fullyVerified = tier === 3 && !hasRejection;

  let bg, fg, dot, label, sub;
  if (hasRejection) {
    bg = 'var(--coral-light)'; fg = 'var(--coral)'; dot = 'var(--coral)';
    label = 'Action needed'; sub = `Tier ${tier}`;
  } else if (fullyVerified) {
    bg = 'var(--green-light)'; fg = 'var(--green)'; dot = 'var(--green)';
    label = 'Verified'; sub = 'Tier 3';
  } else {
    bg = 'var(--forest-light)'; fg = 'var(--forest-mid)'; dot = 'var(--amber)';
    label = `Tier ${tier}`;
    sub = tierProgress && !tierProgress.complete ? `${tierProgress.done}/${tierProgress.total} to T${tierProgress.nextTier}` : 'In review';
  }

  return (
    <button onClick={onClick} title="View verification status"
      style={{ display: 'flex', alignItems: 'center', gap: 7, background: bg, color: fg, border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontWeight: 600 }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot, flexShrink: 0 }} />
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
        <span style={{ fontSize: 12 }}>{label}</span>
        <span style={{ fontSize: 10, opacity: 0.8, fontWeight: 500 }}>{sub}</span>
      </span>
    </button>
  );
}

export function Topbar({ title, subtitle, role, currentUser, notifications, onNavigate, onProfile, onSignOut, onReplayOnboarding, onHelp, soundOn = true, onToggleSound, tier, tierProgress, rejectedDocs = [] }: any) {
  const [menu, setMenu] = useState(false);
  const initials = currentUser ? currentUser.name.split(' ').map(p => p[0]).slice(0, 2).join('') : '?';

  return (
    <div className="topbar">
      <div className="topbar-titleblock">
        <div className="topbar-title">{title}</div>
        {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
      </div>
      <div className="topbar-right">
        {onReplayOnboarding && (
          <button onClick={onReplayOnboarding} style={{ fontSize: 12, color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
            View onboarding
          </button>
        )}
        {role === 'owner' && tier != null && (
          <VerificationBadge tier={tier} tierProgress={tierProgress} rejectedDocs={rejectedDocs} onClick={() => onNavigate('verification')} />
        )}
        <span className="term-badge">{TERM_LABEL}</span>

        {notifications && <NotificationBell {...notifications} onNavigate={onNavigate} />}

        {onToggleSound && (
          <button onClick={onToggleSound} title={soundOn ? 'Mute notification sounds' : 'Unmute notification sounds'} aria-label={soundOn ? 'Mute sounds' : 'Unmute sounds'}
            style={{ width: 34, height: 34, borderRadius: 8, border: '1px solid var(--border)', background: '#fff', color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon name={soundOn ? 'volume-on' : 'volume-off'} size={17} />
          </button>
        )}

        {onHelp && (
          <button onClick={onHelp} title="Help" aria-label="Help"
            style={{ width: 34, height: 34, borderRadius: 8, border: '1px solid var(--border)', background: '#fff', color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon name="help" size={17} />
          </button>
        )}

        {/* User menu */}
        <div style={{ position: 'relative' }}>
          <button onClick={() => setMenu(m => !m)} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 8px 4px 4px', cursor: 'pointer' }}>
            <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--forest)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{initials}</span>
            <span style={{ fontSize: 12, textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontWeight: 600 }}>{currentUser?.name?.split(' ').slice(0, 2).join(' ')}</div>
              <div style={{ color: 'var(--muted)', fontSize: 10 }}>{ROLE_LABELS[role]}</div>
            </span>
            <span style={{ fontSize: 9, color: 'var(--muted)' }}>▼</span>
          </button>
          {menu && (
            <>
              <div onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 50 }} />
              <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', background: '#fff', border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 8px 30px rgba(0,0,0,0.12)', minWidth: 200, zIndex: 51, overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{currentUser?.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{currentUser?.email}</div>
                </div>
                <button onClick={() => { setMenu(false); onProfile(); }} style={menuItem}><Icon name='user' size={14} /> My profile</button>
                <button onClick={() => { setMenu(false); onSignOut(); }} style={{ ...menuItem, color: 'var(--coral)' }}>↪ Sign out</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const menuItem = {
  display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px',
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--ink)',
} as const;
