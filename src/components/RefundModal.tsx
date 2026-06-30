import { useState } from 'react';
import Icon from "./Icon";
import { fmt } from '../utils/formatting';
import { REFUND_REASONS, REFUND_METHODS } from '../hooks/useRefunds';
import { Modal } from './ui/index';

export default function RefundModal({ receipt, alreadyRefunded = 0, availableBalance = Infinity, onConfirm, onClose }: any) {
  const maxRefund = Math.max(0, receipt.amount - alreadyRefunded);
  const [amount, setAmount] = useState(maxRefund);
  const [method, setMethod] = useState('cash');
  const [reason, setReason] = useState('overpayment');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);

  const overMax = amount > maxRefund;
  const overFunds = method === 'cash' && amount > availableBalance;
  const valid = amount > 0 && !overMax && !overFunds;

  const methodMeta = REFUND_METHODS.find(m => m.id === method);

  return (
    <Modal wide title={`Refund — ${receipt.id}`} onClose={onClose} footer={
      !confirm ? (
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => setConfirm(true)}>Review <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
        </>
      ) : (
        <>
          <button className="btn btn-outline" onClick={() => setConfirm(false)}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back</button>
          <button className="btn btn-primary" onClick={() => onConfirm({
            amount, method, reason, note,
            reasonLabel: REFUND_REASONS.find(r => r.id === reason)?.label,
            methodLabel: methodMeta?.label,
          })}>Authorise refund</button>
        </>
      )
    }>
      {!confirm ? (
        <>
          <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', fontSize: 13, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)' }}>Original payment</span><span style={{ fontWeight: 600 }}>{fmt(receipt.amount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)' }}>{receipt.studentName} · paid by {receipt.guardian}</span><span>{receipt.invoiceId}</span></div>
            {alreadyRefunded > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--coral)', marginTop: 4 }}><span>Already refunded</span><span>− {fmt(alreadyRefunded)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6, fontWeight: 700 }}><span>Refundable</span><span>{fmt(maxRefund)}</span></div>
          </div>

          <div className="form-group">
            <label className="form-label">Amount to refund</label>
            <input className="form-input" type="number" value={amount} onChange={e => setAmount(Math.max(0, +e.target.value))} />
            {overMax && <div style={{ fontSize: 11, color: 'var(--coral)', marginTop: 4 }}>Can’t exceed the refundable amount ({fmt(maxRefund)}).</div>}
            {overFunds && <div style={{ fontSize: 11, color: 'var(--coral)', marginTop: 4 }}>Exceeds available wallet funds ({fmt(availableBalance)}). Choose “credit to next term” or top up.</div>}
          </div>

          <div className="form-group">
            <label className="form-label">How to refund</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {REFUND_METHODS.map(m => (
                <div key={m.id} onClick={() => setMethod(m.id)}
                  style={{ border: `1.5px solid ${method === m.id ? 'var(--forest-mid)' : 'var(--border)'}`, background: method === m.id ? 'var(--forest-light)' : '#fff', borderRadius: 8, padding: 12, cursor: 'pointer' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{m.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{m.hint}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Reason</label>
            <select className="form-input" value={reason} onChange={e => setReason(e.target.value)}>
              {REFUND_REASONS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Note (recorded on the credit note)</label>
            <textarea className="form-input" rows={2} placeholder="e.g. Parent transferred twice for the same invoice." value={note} onChange={e => setNote(e.target.value)} />
          </div>
        </>
      ) : (
        <>
          <div className="info-box" style={{ marginBottom: 16 }}>
            Authorising creates an immutable credit note and a reversing transaction. The original receipt stays on record, marked refunded. This action is logged.
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
            {[
              ['Refund amount', fmt(amount)],
              ['Method', methodMeta?.label],
              ['Reason', REFUND_REASONS.find(r => r.id === reason)?.label],
              ['Student', `${receipt.studentName} · ${receipt.cls}`],
              ['To', receipt.guardian],
              ['Against receipt', receipt.id],
              ...(note ? [['Note', note]] : []),
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #f3f4f6', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>{k}</span><span style={{ fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
            {method === 'cash'
              ? 'The amount will be returned to the parent and debited from available wallet funds.'
              : 'The amount will be held as a credit on the student’s account toward next term. No money moves now.'}
          </div>
        </>
      )}
    </Modal>
  );
}
