import { useState, useMemo } from 'react';
import { fmtDate } from '../utils/formatting';
import { DELIVERY_STATES, CHANNEL_LABEL } from '../hooks/useOutbox';
import { Modal, EmptyState } from '../components/ui/index';
import Icon from '../components/Icon';

const CHANNEL_ICON = { whatsapp: 'message', sms: 'phone', email: 'envelope' };

function timeAgo(iso) {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3.6e6);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}

export default function OutboxPage({ messages = [], stats = {} }: any) {
  const [channel, setChannel] = useState('all');
  const [status, setStatus] = useState('all');
  const [open, setOpen] = useState<any>(null);

  const filtered = useMemo(() => (messages as any[]).filter((m: any) =>
    (channel === 'all' || m.channel === channel) &&
    (status === 'all' || m.status === status)
  ), [messages, channel, status]);

  return (
    <>
      <div className="stats-row-3" style={{ marginBottom: 4 }}>
        <div className="stat"><div className="stat-label">Messages sent</div><div className="stat-val">{stats.total || 0}</div></div>
        <div className="stat"><div className="stat-label">Delivered</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{stats.delivered || 0}</div></div>
        <div className="stat"><div className="stat-label">Failed / fell back</div><div className="stat-val" style={{ color: stats.failed ? 'var(--coral)' : 'var(--ink)' }}>{stats.failed || 0}{stats.fellBack ? ` / ${stats.fellBack}` : ''}</div></div>
      </div>

      <div className="info-box" style={{ margin: '16px 0' }}>
        Every message sent to a parent — invoice notices, receipts, and reminders — is logged here with its delivery status. WhatsApp messages that can’t be delivered fall back to SMS automatically.
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="form-input" style={{ width: 170 }} value={channel} onChange={e => setChannel(e.target.value)}>
            <option value="all">All channels</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="sms">SMS</option>
            <option value="email">Email</option>
          </select>
          <select className="form-input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
          </select>
          <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 'auto' }}>{filtered.length} message{filtered.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="inbox" message="No messages sent yet. Issue an invoice or run reminders to send messages to parents." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>To</th><th>Message</th><th>Channel</th><th>Status</th><th>When</th></tr></thead>
              <tbody>
                {filtered.map((m: any) => {
                  const st = DELIVERY_STATES[m.status] || DELIVERY_STATES.queued;
                  return (
                    <tr key={m.id} onClick={() => setOpen(m)} style={{ cursor: 'pointer' }}>
                      <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{m.to}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.phone}</div></td>
                      <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.body}</td>
                      <td><span className="badge badge-sky" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name={CHANNEL_ICON[m.channel]} size={11} /> {CHANNEL_LABEL[m.channel]}</span>{m.fellBackFrom && <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>via SMS fallback</div>}</td>
                      <td><span className={`badge badge-${st.tone}`}>{st.label}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--muted)' }}>{timeAgo(m.at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {open && (
        <Modal title="Message detail" onClose={() => setOpen(null)} footer={<button className="btn btn-outline" onClick={() => setOpen(null)}>Close</button>}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
            To {open.to} ({open.phone}) · via {CHANNEL_LABEL[open.channel]}{open.fellBackFrom ? ' (fell back from WhatsApp)' : ''} · {DELIVERY_STATES[open.status]?.label}
            {open.reason && <span style={{ color: 'var(--coral)' }}> — {open.reason}</span>}
          </div>
          {open.channel === 'email' ? (
            <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}><div style={{ fontSize: 11, color: 'var(--muted)' }}>Subject</div><div style={{ fontSize: 13, fontWeight: 600 }}>{open.subject}</div></div>
              <div style={{ padding: '12px 14px', fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{open.body}</div>
            </div>
          ) : open.channel === 'sms' ? (
            <div style={{ background: '#f0f0f0', borderRadius: 10, padding: 14 }}><div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, padding: '9px 13px', fontSize: 12.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{open.body}</div></div>
          ) : (
            <div style={{ background: '#e5ddd5', borderRadius: 10, padding: 14 }}><div style={{ background: '#dcf8c6', borderRadius: 8, padding: '10px 12px', fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{open.body}<div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'right', marginTop: 4 }}>{timeAgo(open.at)} ✓✓</div></div></div>
          )}
        </Modal>
      )}
    </>
  );
}
