import { useState } from 'react';
import { fmt } from '../utils/formatting';
import { Modal } from './ui/index';

const TERM_WEEKS = 13;

/**
 * WithdrawModal — mid-term withdrawal with pro-rata (PRD §14).
 * The student owes only the portion of term attended; any overpayment becomes
 * a refundable wallet credit.
 */
export default function WithdrawModal({ student, fullBill, paid, onConfirm, onClose }: any) {
  const [weeks, setWeeks] = useState(6);
  const owed = Math.round(fullBill * Math.min(weeks, TERM_WEEKS) / TERM_WEEKS);
  const waiver = Math.max(0, fullBill - owed);
  const refundCredit = Math.max(0, paid - owed);
  const stillOwes = Math.max(0, owed - paid);

  return (
    <Modal title={`Withdraw — ${student.name}`} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-danger" onClick={() => onConfirm({ weeksAttended: weeks })}>Confirm withdrawal</button>
      </>
    }>
      <div className="info-box">A withdrawn student owes only the portion of the term attended. Any overpayment becomes a refundable credit on the family wallet. The student is archived, not deleted.</div>

      <div className="form-group">
        <label className="form-label">Weeks attended (of {TERM_WEEKS})</label>
        <input type="range" min="0" max={TERM_WEEKS} value={weeks} onChange={e => setWeeks(+e.target.value)} style={{ width: '100%', accentColor: 'var(--forest-mid)' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)' }}>
          <span>Week 0</span><strong style={{ color: 'var(--forest-mid)' }}>Week {weeks} — {Math.round(weeks / TERM_WEEKS * 100)}%</strong><span>Week {TERM_WEEKS}</span>
        </div>
      </div>

      <div style={{ background: 'var(--bg)', borderRadius: 10, padding: 14, fontSize: 13 }}>
        <Row label="Full term bill" value={fmt(fullBill)} />
        <Row label="Pro-rata waiver (unused term)" value={`− ${fmt(waiver)}`} color="var(--coral)" />
        <Row label="Pro-rata owed" value={fmt(owed)} bold />
        <Row label="Already paid" value={fmt(paid)} />
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8 }}>
          {refundCredit > 0
            ? <Row label="Refundable credit" value={fmt(refundCredit)} bold color="var(--forest-mid)" />
            : <Row label="Outstanding balance" value={fmt(stillOwes)} bold color={stillOwes > 0 ? 'var(--coral)' : 'var(--forest-mid)'} />}
        </div>
      </div>
    </Modal>
  );
}

function Row({ label, value, bold, color }: any) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span style={{ fontWeight: bold ? 700 : 500, color: color || 'var(--ink)' }}>{value}</span>
    </div>
  );
}
