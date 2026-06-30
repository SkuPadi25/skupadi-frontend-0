import { useState } from 'react';
import { fmtDate } from '../utils/formatting';
import { NOTIF_KINDS } from '../hooks/useNotifications';
import Icon from './Icon';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3.6e6);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}

export default function NotificationBell({ feed, unread, markRead, markAllRead, onNavigate }: any) {
  const [open, setOpen] = useState(false);

  function openItem(n) {
    markRead(n.id);
    if (n.link) { onNavigate(n.link); setOpen(false); }
  }

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} title="Notifications"
        style={{ position: 'relative', width: 36, height: 36, borderRadius: 8, border: '1px solid var(--border)', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)' }}>
        <Icon name="bell" size={17} />
        {unread > 0 && (
          <span style={{ position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, padding: '0 4px', borderRadius: 9, background: 'var(--coral)', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{unread}</span>
        )}
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 60 }} />
          <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 360, maxWidth: '90vw', background: '#fff', border: '1px solid var(--border)', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.15)', zIndex: 61, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
              {unread > 0 && <button onClick={markAllRead} style={{ fontSize: 11, color: 'var(--sky)', background: 'none', border: 'none', cursor: 'pointer' }}>Mark all read</button>}
            </div>

            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              {feed.length === 0 ? (
                <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>You’re all caught up.
                </div>
              ) : feed.map(n => {
                const k = NOTIF_KINDS[n.kind] || NOTIF_KINDS.system;
                return (
                  <div key={n.id} onClick={() => openItem(n)}
                    style={{ display: 'flex', gap: 12, padding: '12px 16px', borderBottom: '1px solid #f3f3f3', cursor: n.link ? 'pointer' : 'default', background: n.read ? '#fff' : 'var(--bg)' }}>
                    <div style={{ flexShrink: 0, color: `var(--${k.tone})` }}><Icon name={k.icon} size={17} /></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--coral)', flexShrink: 0 }} />}
                        <span style={{ fontWeight: n.read ? 500 : 700, fontSize: 13 }}>{n.title}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, lineHeight: 1.5 }}>{n.body}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{timeAgo(n.at)}</span>
                        {n.link && <span style={{ fontSize: 11, color: 'var(--sky)', fontWeight: 600 }}>View <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
