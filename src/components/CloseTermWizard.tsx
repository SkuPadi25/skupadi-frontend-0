import { useState, useMemo } from 'react';
import Icon from "./Icon";
import { fmt } from '../utils/formatting';
import { Modal } from './ui/index';

export default function CloseTermWizard({ activeTerm, nextTerm, roster, onConfirm, onClose }: any) {
  const [step, setStep] = useState(1);

  const data = useMemo(() => {
    const live = roster.filter(s => !['withdrawn', 'graduated'].includes(s.lifecycle));
    const billed = live.reduce((s, x) => s + x.total, 0);
    const collected = live.reduce((s, x) => s + Math.min(x.paid, x.total), 0);
    const arrears = live.filter(s => s.balance > 0).map(s => ({ id: s.id, name: s.name, cls: s.cls, amount: s.balance }))
      .sort((a, b) => b.amount - a.amount);
    const arrearsOut = arrears.reduce((s, a) => s + a.amount, 0);
    const rate = billed > 0 ? Math.round(collected / billed * 100) : 0;
    return { billed, collected, rate, arrears, arrearsOut };
  }, [roster]);

  return (
    <Modal wide title={`Close ${activeTerm?.label || 'term'}`} onClose={onClose} footer={
      step === 1 ? (
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => setStep(2)}>Review carry-forward <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
        </>
      ) : (
        <>
          <button className="btn btn-outline" onClick={() => setStep(1)}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back</button>
          <button className="btn btn-primary" onClick={() => onConfirm({ billed: data.billed, collected: data.collected })}>
            Close term &amp; roll forward
          </button>
        </>
      )
    }>
      {step === 1 && (
        <>
          <div className="info-box" style={{ marginBottom: 16 }}>
            Closing freezes this term as read-only history. Its outstanding balances carry forward to {nextTerm?.label || 'the next term'} as a single “brought forward” line per student.
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Closing summary</div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', marginBottom: 8 }}>
            {[
              ['Total billed', fmt(data.billed)],
              ['Total collected', fmt(data.collected)],
              ['Collection rate', `${data.rate}%`],
              ['Outstanding (carries forward)', fmt(data.arrearsOut)],
            ].map(([k, v], i) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: i < 3 ? '1px solid #f3f4f6' : 'none', fontSize: 13, fontWeight: i === 3 ? 700 : 400 }}>
                <span style={{ color: i === 3 ? 'var(--coral)' : 'var(--muted)' }}>{k}</span>
                <span style={{ fontWeight: 600, color: i === 3 ? 'var(--coral)' : 'var(--ink)' }}>{v}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="info-box" style={{ marginBottom: 16 }}>
            {data.arrears.length === 0
              ? 'Every student is fully paid — nothing carries forward. The term will simply close.'
              : `${data.arrears.length} student${data.arrears.length > 1 ? 's' : ''} owe ${fmt(data.arrearsOut)}. Each gets one “Brought forward (${activeTerm?.label})” line on their ${nextTerm?.label || 'next-term'} bill.`}
          </div>
          {data.arrears.length > 0 && (
            <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
              <table>
                <thead><tr><th>Student</th><th>Class</th><th>Carries forward</th></tr></thead>
                <tbody>
                  {data.arrears.map(a => (
                    <tr key={a.id}>
                      <td style={{ textAlign: 'left', fontWeight: 500 }}>{a.name}</td>
                      <td style={{ textAlign: 'left' }}>{a.cls}</td>
                      <td style={{ fontWeight: 700, color: 'var(--coral)' }}>{fmt(a.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="total-row"><td colSpan={2} style={{ textAlign: 'left' }}>Total carried forward</td><td>{fmt(data.arrearsOut)}</td></tr></tfoot>
              </table>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
