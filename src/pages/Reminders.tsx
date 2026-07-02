import { useState } from 'react';
import { fmt } from '../utils/formatting';
import { CAN } from '../constants';
import { renderTemplate } from '../utils/messageTemplates';
import { Modal, EmptyState } from '../components/ui/index';

const CHANNELS = { whatsapp: 'WhatsApp', sms: 'SMS', email: 'Email' };
const DUE_DATE = '2025-04-28';

export default function RemindersPage({
  role, families, totalOutstanding,
  templates, schedule, evaluate, recordSend, sentCount, alreadySent, onDispatch,
}: any) {
  const canSend = CAN.operationalWrite(role);
  const [simDays, setSimDays] = useState(7);  // simulate "today" = due + N days
  const [preview, setPreview] = useState<any>(null);
  const [toast, setToast] = useState<any>(null);
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2600); }

  // Evaluate the schedule as of the simulated "today"
  const today = new Date(new Date(DUE_DATE).getTime() + simDays * 86400000);
  const queue = evaluate(families, { dueDate: DUE_DATE, today });

  function sendOne(item) {
    if (onDispatch) onDispatch(item);
    recordSend(item.family.key, item.template.id, item.channel);
    flash(`${CHANNELS[item.channel]} sent to ${item.family.guardian}`);
  }
  function sendAll() {
    const pending = queue.filter(q => !q.alreadySent);
    pending.forEach(sendOne);
    flash(`${pending.length} reminders queued`);
  }

  const phaseLabel = simDays < 0 ? `${-simDays} days before due` : simDays === 0 ? 'on the due date' : `${simDays} days after due`;

  return (
    <>
      <div className="stats-row-3">
        <div className="stat"><div className="stat-label">Families owing</div><div className="stat-val">{families.length}</div></div>
        <div className="stat"><div className="stat-label">Total outstanding</div><div className="stat-val" style={{ color: 'var(--coral)' }}>{fmt(totalOutstanding)}</div></div>
        <div className="stat"><div className="stat-label">Reminders sent</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{sentCount}</div></div>
      </div>

      {!canSend && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Reminders are sent by the Owner or Bursar. You’re viewing them read-only.</div>}

      {/* Schedule simulator */}
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Run today’s schedule</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>The schedule is anchored to each invoice’s due date ({new Date(DUE_DATE).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}). Move the clock to see who gets chased, and with which message.</div></div>
        </div>
        <div className="card-body">
          <label className="form-label">Simulated date — {phaseLabel}</label>
          <input type="range" min="-5" max="20" value={simDays} onChange={e => setSimDays(+e.target.value)} style={{ width: '100%', accentColor: 'var(--forest-mid)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)' }}><span>5 days before</span><span>Due date</span><span>20 days after</span></div>
        </div>
      </div>

      {/* The queue */}
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Reminders that would send now</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>One consolidated message per family · stops when paid · sent once per stage</div></div>
          {canSend && queue.some(q => !q.alreadySent) && <button className="btn btn-primary btn-sm" onClick={sendAll}>Send all</button>}
        </div>
        {families.length === 0 ? <EmptyState icon="check" message="No outstanding balances — nobody to chase." /> :
         queue.length === 0 ? <EmptyState icon="dove" message="No reminders due at this point in the schedule." /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Family</th><th>Children</th><th>Outstanding</th><th>Stage</th><th>Channel</th><th></th></tr></thead>
              <tbody>
                {queue.map(item => (
                  <tr key={item.family.key} style={{ opacity: item.alreadySent ? 0.5 : 1 }}>
                    <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{item.family.guardian}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{item.family.phone}</div></td>
                    <td style={{ textAlign: 'left', fontSize: 12 }}>{item.family.students.join(', ')}</td>
                    <td style={{ fontWeight: 700, color: 'var(--coral)' }}>{fmt(item.family.balance)}</td>
                    <td><span className="badge badge-gray">{item.deltaDays < 0 ? `${-item.deltaDays}d before` : item.deltaDays === 0 ? 'due today' : `${item.deltaDays}d overdue`}</span></td>
                    <td><span className="badge badge-sky">{CHANNELS[item.channel]}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => setPreview(item)}>Preview</button>
                        {canSend && (item.alreadySent
                          ? <span style={{ fontSize: 11, color: 'var(--muted)' }}>sent ✓</span>
                          : <button className="btn btn-primary btn-sm" onClick={() => sendOne(item)}>Send</button>)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ padding: '12px 18px', fontSize: 11, color: 'var(--muted)', borderTop: '1px solid var(--border)', lineHeight: 1.6 }}>
          Messages and tone come from your templates (edit them in Message templates). A family already sent this stage shows “sent ✓” and won’t be messaged again. Quiet hours {schedule.quietStart}:00–{schedule.quietEnd}:00 are respected.
        </div>
      </div>

      {/* Preview */}
      {preview && (
        <Modal title="Reminder preview" onClose={() => setPreview(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setPreview(null)}>Close</button>
            {canSend && !preview.alreadySent && <button className="btn btn-primary" onClick={() => { sendOne(preview); setPreview(null); }}>Send now</button>}
          </>
        }>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>Via {CHANNELS[preview.channel]} · to {preview.family.guardian} ({preview.family.phone})</div>
          {preview.channel === 'email' ? (
            <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Subject</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{renderTemplate(preview.template.subject, preview.context)}</div>
              </div>
              <div style={{ padding: '12px 14px', fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{renderTemplate(preview.template.body, preview.context)}</div>
            </div>
          ) : preview.channel === 'sms' ? (
            <div style={{ background: '#f0f0f0', borderRadius: 10, padding: 14 }}>
              <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, padding: '9px 13px', fontSize: 12.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{renderTemplate(preview.template.body, preview.context)}</div>
            </div>
          ) : (
            <div style={{ background: '#e5ddd5', borderRadius: 10, padding: 14 }}>
              <div style={{ background: '#dcf8c6', borderRadius: 8, padding: '10px 12px', fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap', boxShadow: '0 1px 1px rgba(0,0,0,0.1)' }}>
                {renderTemplate(preview.template.body, preview.context)}
                <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'right', marginTop: 4 }}>now ✓✓</div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}
