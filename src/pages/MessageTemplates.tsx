import { useState, useRef } from 'react';
import { CAN } from '../constants';
import {
  VARIABLES, PHASES, SMS_LIMIT, renderTemplate, unknownVars, buildContext,
} from '../utils/messageTemplates';

const CHANNELS = {
  whatsapp: { label: 'WhatsApp', icon: 'message' },
  sms:      { label: 'SMS',      icon: 'phone' },
  email:    { label: 'Email',    icon: 'envelope' },
};

// Sample family for live previews
const SAMPLE = { guardian: 'Mr. Okonkwo', students: ['Adaeze', 'Emeka'], balance: 321500, key: 'sample' };

function sampleContext(offset) {
  const due = new Date('2025-04-28');
  const today = new Date(due.getTime() + offset * 86400000);
  return buildContext({ family: SAMPLE, dueDate: due, today });
}

// ── Channel-specific preview ─────────────────────────────────────────────────
function Preview({ channel, subject, body, ctx }: any) {
  const text = renderTemplate(body, ctx);
  const subj = renderTemplate(subject, ctx);

  if (channel === 'whatsapp') {
    return (
      <div style={{ background: '#e5ddd5', borderRadius: 10, padding: 14 }}>
        <div style={{ background: '#dcf8c6', borderRadius: 8, padding: '9px 11px', fontSize: 12.5, lineHeight: 1.5, whiteSpace: 'pre-wrap', boxShadow: '0 1px 1px rgba(0,0,0,0.1)' }}>
          {text}<div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'right', marginTop: 3 }}>now ✓✓</div>
        </div>
      </div>
    );
  }
  if (channel === 'sms') {
    const len = text.length, segs = Math.ceil(len / SMS_LIMIT);
    return (
      <>
        <div style={{ background: '#f0f0f0', borderRadius: 10, padding: 14 }}>
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, padding: '9px 13px', fontSize: 12.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{text}</div>
        </div>
        <div style={{ fontSize: 11, color: len > SMS_LIMIT ? 'var(--coral)' : 'var(--muted)', marginTop: 6 }}>
          {len} characters · {segs} SMS segment{segs !== 1 ? 's' : ''}{len > SMS_LIMIT ? ' — over one segment, billed as multiple' : ''}
        </div>
      </>
    );
  }
  // email
  return (
    <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>Subject</div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{subj || <em style={{ color: 'var(--coral)' }}>No subject set</em>}</div>
      </div>
      <div style={{ padding: '12px 14px', fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{text}</div>
    </div>
  );
}

// ── A single editable template card ──────────────────────────────────────────
function TemplateCard({ tpl, canEdit, onChange }: any) {
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const ctx = sampleContext(tpl.offset);
  const unknown = unknownVars(tpl.body);

  function insertVar(key) {
    if (!canEdit) return;
    const el = bodyRef.current;
    const token = `{{${key}}}`;
    if (el && el.selectionStart != null) {
      const s = el.selectionStart, e = el.selectionEnd;
      onChange({ body: tpl.body.slice(0, s) + token + tpl.body.slice(e) });
    } else {
      onChange({ body: tpl.body + token });
    }
  }

  const offsetLabel = tpl.offset < 0 ? `${-tpl.offset} days before due`
    : tpl.offset === 0 ? 'On the due date'
    : `${tpl.offset} days after due`;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <span className="card-title">{offsetLabel}</span>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Sent via {CHANNELS[tpl.channel].label}</div>
        </div>
        <select className="form-input" style={{ width: 140 }} disabled={!canEdit} value={tpl.channel} onChange={e => onChange({ channel: e.target.value })}>
          {Object.entries(CHANNELS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </div>
      <div className="card-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16 }}>
          {/* Editor */}
          <div>
            {tpl.channel === 'email' && (
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input className="form-input" disabled={!canEdit} value={tpl.subject} onChange={e => onChange({ subject: e.target.value })} />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Message</label>
              <textarea ref={bodyRef} className="form-input" rows={tpl.channel === 'email' ? 7 : 4} disabled={!canEdit}
                value={tpl.body} onChange={e => onChange({ body: e.target.value })} style={{ fontFamily: 'inherit', resize: 'vertical' }} />
            </div>
            {canEdit && (
              <div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>Click to insert a variable:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {VARIABLES.map(v => (
                    <button key={v.key} onClick={() => insertVar(v.key)} title={v.label}
                      style={{ fontSize: 11, padding: '3px 8px', borderRadius: 5, border: '1px solid var(--border)', background: 'var(--bg)', cursor: 'pointer', fontFamily: 'monospace' }}>
                      {`{{${v.key}}}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {unknown.length > 0 && <div className="warn-box" style={{ marginTop: 10 }}>Unknown variable{unknown.length > 1 ? 's' : ''}: {unknown.map(u => `{{${u}}}`).join(', ')} — won’t resolve.</div>}
          </div>
          {/* Live preview */}
          <div>
            <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>Preview</div>
            <Preview channel={tpl.channel} subject={tpl.subject} body={tpl.body} ctx={ctx} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function MessageTemplatesPage({ role, templates, schedule, updateTemplate, updateSchedule }: any) {
  const canEdit = CAN.operationalWrite(role);
  const [phase, setPhase] = useState('before');

  const phaseTemplates = templates.filter(t => t.phase === phase);
  const p = PHASES[phase];

  return (
    <>
      {!canEdit && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Message templates are configured by the Owner or Bursar. You’re viewing them read-only.</div>}

      {/* Phase selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
        {Object.entries(PHASES).map(([key, ph]) => (
          <div key={key} onClick={() => setPhase(key)}
            style={{ border: `1.5px solid ${phase === key ? `var(--${ph.toneColor})` : 'var(--border)'}`, background: phase === key ? `var(--${ph.toneColor}-light)` : '#fff', borderRadius: 10, padding: 14, cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`badge badge-${ph.toneColor}`}>{ph.tone}</span>
              {phase === key && <span style={{ marginLeft: 'auto', color: `var(--${ph.toneColor})` }}>✓</span>}
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, marginTop: 8 }}>{ph.label}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{ph.desc}</div>
          </div>
        ))}
      </div>

      {/* Phase intro */}
      <div className="info-box" style={{ marginBottom: 16 }}>
        <strong>{p.label} — {p.tone.toLowerCase()} tone.</strong> {
          phase === 'before' ? 'A courtesy heads-up before money is due, so parents can plan. Anchored to a negative offset from the due date.'
          : phase === 'on' ? 'A clear, neutral notice that payment is due today.'
          : 'Escalating follow-ups for parents who haven’t paid — each anchored to a number of days after the due date, hardening in tone.'
        } The schedule is computed per family from their invoice’s due date.
      </div>

      {/* Templates for this phase */}
      {phaseTemplates.map(tpl => (
        <TemplateCard key={tpl.id} tpl={tpl} canEdit={canEdit} onChange={patch => updateTemplate(tpl.id, patch)} />
      ))}

      {/* Delivery rules */}
      <div className="card">
        <div className="card-header"><span className="card-title">Delivery rules</span></div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group"><label className="form-label">Quiet hours start</label><input className="form-input" type="number" min="0" max="23" disabled={!canEdit} value={schedule.quietStart} onChange={e => updateSchedule({ quietStart: +e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Quiet hours end</label><input className="form-input" type="number" min="0" max="23" disabled={!canEdit} value={schedule.quietEnd} onChange={e => updateSchedule({ quietEnd: +e.target.value })} /></div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', margin: '6px 0' }}>
            <input type="checkbox" disabled={!canEdit} checked={schedule.fallbackToSms} onChange={e => updateSchedule({ fallbackToSms: e.target.checked })} style={{ accentColor: 'var(--forest-mid)' }} />
            Fall back to SMS if WhatsApp delivery fails
          </label>
          <div className="info-box" style={{ marginTop: 4 }}>
            Every message resolves its variables per family at send time, is sent once per stage (no duplicates), re-checks the balance first (never chases a paid family), and holds during quiet hours ({schedule.quietStart}:00–{schedule.quietEnd}:00).
          </div>
        </div>
      </div>
    </>
  );
}
