import Icon from './Icon';
import { useState, useMemo } from 'react';
import { fmt } from '../utils/formatting';
import { CLASSES, TERM_LABEL } from '../constants';
import { Modal } from './ui/index';

/**
 * TermOpenWizard — the owner's once-per-term ritual (PRD §7 term-open flow).
 *
 * Four steps: review fees → review & activate discount policy → preview
 * expected collection → open term (generate bills + draft invoices).
 *
 * Props:
 *  - students, fees, billFor    (to compute the preview)
 *  - policy, activated, activate (the discount policy)
 *  - onOpenTerm()               (generates draft invoices for all students)
 *  - onClose()
 */
export default function TermOpenWizard({
  students, fees, billFor,
  policy, activated, activate,
  onOpenTerm, onClose,
}: any) {
  const [step, setStep] = useState(1);
  const [opened, setOpened] = useState(false);

  // ── Preview numbers (computed from the ledger via billFor) ────────────────
  const preview = useMemo(() => {
    let gross = 0, discounts = 0, net = 0;
    const byClass = {};
    students.forEach(s => {
      const b = billFor(s);
      gross += b.subtotal + b.totalLevies + b.totalServices;
      discounts += b.totalDeductions;
      net += b.total;
      byClass[s.cls] = (byClass[s.cls] || 0) + b.total;
    });
    return { gross, discounts, net, byClass, count: students.length };
  }, [students, billFor]);

  const feeSummary = useMemo(() => fees.map(f => {
    const applicable = CLASSES.filter(c => {
      if (f.applicableTo === 'all') return true;
      if (f.applicableTo === 'JSS') return c.startsWith('JSS');
      if (f.applicableTo === 'SS') return c.startsWith('SS');
      return c === f.applicableTo;
    });
    const min = Math.min(...applicable.map(c => f.amounts[c] || 0).filter(Boolean));
    const max = Math.max(...applicable.map(c => f.amounts[c] || 0));
    return { ...f, range: min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}` };
  }), [fees]);

  const activeRules = [
    policy.sibling.enabled && `Sibling (${policy.sibling.second}% / ${policy.sibling.third}%)`,
    policy.staffChild.enabled && `Staff child (${policy.staffChild.teaching}% / ${policy.staffChild.nonTeaching}%)`,
    policy.earlyPay.enabled && `Early payment (${policy.earlyPay.pct}%)`,
    policy.bursaryPool.enabled && `Bursary pool (${fmt(policy.bursaryPool.cap)})`,
    policy.scholarships.length > 0 && `${policy.scholarships.length} scholarship${policy.scholarships.length !== 1 ? 's' : ''}`,
  ].filter(Boolean);

  function finish() {
    onOpenTerm();
    setOpened(true);
    setStep(4);
  }

  const steps = ['Review fees', 'Discount policy', 'Preview', 'Open term'];

  return (
    <Modal wide title={`Open term — ${TERM_LABEL}`} onClose={onClose} footer={
      opened ? <button className="btn btn-primary" onClick={onClose}>Done</button>
      : <>
        {step > 1 && <button className="btn btn-outline" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 && <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Continue</button>}
        {step === 3 && <button className="btn btn-primary" disabled={!activated} onClick={finish}>Open term &amp; generate bills</button>}
      </>
    }>
      {/* Stepper */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
        {steps.map((label, i) => {
          const n = i + 1;
          const state = n < step || opened ? 'done' : n === step ? 'current' : 'todo';
          return (
            <div key={label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                height: 4, borderRadius: 2, marginBottom: 6,
                background: state === 'todo' ? 'var(--border)' : 'var(--forest-mid)',
              }} />
              <div style={{ fontSize: 11, fontWeight: state === 'current' ? 700 : 500, color: state === 'todo' ? 'var(--muted)' : 'var(--forest-mid)' }}>
                {n}. {label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Step 1 — Review fees */}
      {step === 1 && !opened && (
        <>
          <div className="info-box">Confirm the fee schedule for this term. Changes here affect every bill generated when you open the term.</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fee item</th><th>Category</th><th>Applies to</th><th>Amount</th></tr></thead>
              <tbody>
                {feeSummary.map(f => (
                  <tr key={f.id}>
                    <td style={{ textAlign: 'left', fontWeight: 500 }}>{f.name}</td>
                    <td style={{ textAlign: 'left' }}><span className="badge badge-gray">{f.category}</span></td>
                    <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)' }}>{f.applicableTo === 'all' ? 'All classes' : f.applicableTo}</td>
                    <td style={{ fontWeight: 500 }}>{f.range}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Step 2 — Discount policy */}
      {step === 2 && !opened && (
        <>
          <div className="info-box">Review the discount policy. It must be activated before you can open the term — this is the deliberate sign-off on who receives concessions.</div>
          <div style={{ background: activated ? 'var(--forest-light)' : 'var(--amber-light)', border: `1px solid ${activated ? 'var(--forest-mid)' : 'var(--amber)'}`, borderRadius: 10, padding: '14px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className={`badge ${activated ? 'badge-green' : 'badge-amber'}`}>{activated ? 'Activated' : 'Not activated'}</span>
            <span style={{ fontSize: 13, color: activated ? 'var(--forest-mid)' : '#92610a' }}>
              {activated ? 'Policy is active — discounts will apply automatically.' : 'Activate the policy to proceed.'}
            </span>
            {!activated && <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={activate}>Activate policy</button>}
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>Active rules</div>
          {activeRules.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic' }}>No discount rules enabled — all students pay full fees.</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {activeRules.map((r, i) => <span key={i} className="badge badge-purple" style={{ fontSize: 12, padding: '4px 10px' }}>{r}</span>)}
            </div>
          )}
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 14 }}>To change these, close this wizard and edit them on the Discounts &amp; Waivers page.</div>
        </>
      )}

      {/* Step 3 — Preview */}
      {step === 3 && !opened && (
        <>
          <div className="info-box">This is what you’ll bill across all {preview.count} students once the term opens. Confirm the number, then open the term.</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Gross billable</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(preview.gross)}</div>
            </div>
            <div style={{ background: 'var(--coral-light)', borderRadius: 8, padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--coral)' }}>Less discounts</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--coral)' }}>− {fmt(preview.discounts)}</div>
            </div>
            <div style={{ background: 'var(--forest-light)', borderRadius: 8, padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--forest-mid)' }}>Expected collection</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--forest-mid)' }}>{fmt(preview.net)}</div>
            </div>
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>By class</div>
          {CLASSES.filter(c => preview.byClass[c]).map(c => {
            const pct = Math.round((preview.byClass[c] / preview.net) * 100);
            return (
              <div key={c} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                  <span style={{ fontWeight: 500 }}>{c}</span><span style={{ color: 'var(--muted)' }}>{fmt(preview.byClass[c])}</span>
                </div>
                <div style={{ background: '#e8f4ef', borderRadius: 3, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--forest-mid)' }} />
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* Step 4 — Done */}
      {opened && (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div style={{ marginBottom: 12, color: 'var(--forest-mid)' }}><Icon name='check' size={40} /></div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>Term opened</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8, maxWidth: 380, marginLeft: 'auto', marginRight: 'auto' }}>
            Bills have been generated for all {preview.count} students and a draft invoice created for each.
            Expected collection this term: <strong style={{ color: 'var(--forest-mid)' }}>{fmt(preview.net)}</strong>.
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>The bursar can now review and send invoices from the Invoices tab.</div>
        </div>
      )}
    </Modal>
  );
}
