import { useState } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { milestoneStatuses } from '../utils/billing';
import { Modal, StatusBadge, MilestoneDot } from './ui/index';
import { BANK_NAME } from '../constants';
import { downloadInvoicePdf } from '../utils/pdf';

const TYPE_META = {
  fee:      { label: 'Fee',      color: 'var(--forest-mid)' },
  discount: { label: 'Discount', color: 'var(--coral)' },
  waiver:   { label: 'Waiver',   color: 'var(--coral)' },
  charge:   { label: 'Charge',   color: 'var(--amber)' },
  service:  { label: 'Service',  color: 'var(--sky)' },
};

export function BillPreviewModal({ student, bill, plan, levies, role, config, invoice, onRecordPayment, onSendReminder, onClose }: any) {
  const [tab, setTab] = useState('breakdown');
  const [toast, setToast] = useState<any>(null);
  const balance = bill.total - student.paid;
  const studentLevies = levies.filter(l => (l.assignedTo || []).includes(student.id));
  const items = bill.items || [];
  const canAct = role === 'owner' || role === 'bursar';
  const hasBalance = balance > 0 && !['withdrawn', 'graduated'].includes(student.lifecycle);

  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2400); }

  return (
    <Modal wide title={student.name} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Close</button>
        <button className="btn btn-outline" onClick={() => downloadInvoicePdf({
          invoice: invoice || { id: `INV-${student.id.replace(/\W/g, '')}`, term: '2024/2025 — Third Term', dueDate: '2025-04-28' },
          student, bill, config: config || {},
        })}>Export PDF</button>
        {hasBalance && canAct && onSendReminder && (
          <button className="btn btn-outline" onClick={() => { onSendReminder(); flash('Reminder sent to guardian'); }}>Send reminder</button>
        )}
        {hasBalance && canAct && onRecordPayment && (
          <button className="btn btn-primary" onClick={onRecordPayment}>Record payment</button>
        )}
      </>
    }>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
      {/* Meta */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {[
          ['Student ID',       student.id],
          ['Class',            student.cls],
          ['Guardian',         student.guardian || '—'],
          ['Type',             student.boarding ? 'Boarding' : 'Day student'],
          ['Payment plan',     plan?.name || 'None assigned'],
          ['Payment',          student.parentLinked ? 'Linked to parent wallet (in app)' : 'Parent not yet linked'],
        ].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500, marginBottom: 2 }}>{k}</div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 14 }}>
        {[['breakdown', 'Bill breakdown'], ['ledger', `Ledger items (${items.length})`]].map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: '7px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              background: 'none', border: 'none',
              borderBottom: `2px solid ${tab === id ? 'var(--forest-mid)' : 'transparent'}`,
              color: tab === id ? 'var(--forest-mid)' : 'var(--muted)', marginBottom: -1,
            }}
          >{lbl}</button>
        ))}
      </div>

      {tab === 'ledger' && (
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 10, lineHeight: 1.5 }}>
            Every charge and deduction is an append-only billable item. The bill is the sum of these — debits add, credits reduce.
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--muted)' }}>
                <th style={{ padding: '6px 4px', fontWeight: 600 }}>Type</th>
                <th style={{ padding: '6px 4px', fontWeight: 600 }}>Item</th>
                <th style={{ padding: '6px 4px', fontWeight: 600 }}>Source</th>
                <th style={{ padding: '6px 4px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const tm = TYPE_META[it.type] || { label: it.type, color: 'var(--muted)' };
                const sign = it.direction === 'credit' ? '−' : '+';
                return (
                  <tr key={it.id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '7px 4px' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: tm.color, textTransform: 'uppercase', letterSpacing: '.04em' }}>{tm.label}</span>
                    </td>
                    <td style={{ padding: '7px 4px' }}>{it.label}</td>
                    <td style={{ padding: '7px 4px', color: 'var(--muted)', fontFamily: 'monospace', fontSize: 11 }}>
                      {it.addedBy === 'system' ? 'auto' : it.addedBy}
                    </td>
                    <td style={{ padding: '7px 4px', textAlign: 'right', fontWeight: 600, color: it.direction === 'credit' ? 'var(--coral)' : 'var(--ink)' }}>
                      {sign}{fmt(it.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border)' }}>
                <td colSpan={3} style={{ padding: '8px 4px', fontWeight: 700 }}>Total due</td>
                <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 700, color: 'var(--forest-mid)' }}>{fmt(bill.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {tab === 'breakdown' && (<>
      {/* Fee lines */}
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>
        Bill breakdown
      </div>

      {bill.lines.map((l, i) => (
        <div key={i} className="bill-line">
          <span>{l.label}</span>
          <span style={{ fontWeight: 500 }}>{fmt(l.base)}</span>
        </div>
      ))}

      <div className="bill-line" style={{ fontWeight: 600, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 8 }}>
        <span>Fee subtotal</span><span>{fmt(bill.subtotal)}</span>
      </div>

      {bill.adjs.map((a, i) => (
        <div key={i} className="bill-line deduction">
          <span style={{ paddingLeft: 12 }}>− {a.label}</span>
          <span>({fmt(a.deduction)})</span>
        </div>
      ))}

      {studentLevies.map(l => (
        <div key={l.id} className="bill-line" style={{ color: 'var(--amber)' }}>
          <span style={{ paddingLeft: 12 }}>+ {l.name}</span>
          <span>{fmt(l.amount)}</span>
        </div>
      ))}

      {bill.serviceLines && bill.serviceLines.length > 0 && (
        <>
          {bill.serviceLines.map(l => (
            <div key={l.serviceId} className="bill-line" style={{ color: 'var(--sky)' }}>
              <span style={{ paddingLeft: 12 }}>+ {l.label}</span>
              <span>{fmt(l.amount)}</span>
            </div>
          ))}
          <div className="bill-line" style={{ color: 'var(--sky)', fontWeight: 600 }}>
            <span>Total services</span>
            <span>{fmt(bill.totalServices)}</span>
          </div>
        </>
      )}

      <div className="bill-line total">
        <span>Total due this term</span>
        <span style={{ color: 'var(--forest-mid)' }}>{fmt(bill.total)}</span>
      </div>

      {/* Summary strip */}
      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        {[
          { label: 'Total due', value: fmt(bill.total), bg: 'var(--forest-light)', color: 'var(--forest)' },
          { label: 'Paid',      value: fmt(student.paid), bg: 'var(--sky-light)',    color: 'var(--sky)' },
          { label: 'Balance',   value: fmt(Math.max(0, balance)), bg: balance > 0 ? 'var(--coral-light)' : 'var(--forest-light)', color: balance > 0 ? 'var(--coral)' : 'var(--forest-mid)' },
        ].map(({ label, value, bg, color }) => (
          <div key={label} style={{ background: bg, borderRadius: 8, padding: '10px 14px', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color, fontWeight: 500 }}>{label}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>
      </>)}

      {/* Milestone status — shown in both tabs */}
      {plan && (
        <>
          <div className="section-label" style={{ marginTop: 16 }}>Payment milestones</div>
          <div className="ms-list">
            {milestoneStatuses(student, plan, bill.total).map((ms, i) => (
              <div key={i} className="ms-item">
                <MilestoneDot index={i} size={24} />
                <div className="ms-body">
                  <div className="ms-label">
                    {ms.label} — {fmt(ms.amt)}
                    <StatusBadge status={ms.status} />
                  </div>
                  <div className="ms-meta">Due {fmtDate(ms.dueDate)}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
