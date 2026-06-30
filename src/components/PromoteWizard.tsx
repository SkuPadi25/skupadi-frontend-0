import Icon from './Icon';
import { useState, useMemo } from 'react';
import { Modal } from './ui/index';

/**
 * PromoteWizard — the once-a-year cohort move-up (PRD §14).
 * Proposes each active student's next class from the configured class order;
 * the bursar marks repeaters; final-year students graduate. Confirming advances
 * everyone. New-term bills generate at the next term-open.
 */
export default function PromoteWizard({ students, classList, onPromote, onClose }: any) {
  const active = useMemo(() => students.filter(s => (s.lifecycle || 'active') === 'active'), [students]);

  // Proposed action per student: 'promote' | 'repeat' | 'graduate'
  const initial = useMemo(() => {
    const m = {};
    active.forEach(s => {
      const idx = classList.indexOf(s.cls);
      const isFinal = idx === classList.length - 1;
      m[s.id] = isFinal ? 'graduate' : 'promote';
    });
    return m;
  }, [active, classList]);

  const [actions, setActions] = useState(initial);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);

  const nextClassOf = (cls) => {
    const idx = classList.indexOf(cls);
    return idx >= 0 && idx < classList.length - 1 ? classList[idx + 1] : null;
  };

  const setAction = (id, a) => setActions(m => ({ ...m, [id]: a }));

  const summary = useMemo(() => {
    let promote = 0, repeat = 0, graduate = 0;
    Object.values(actions).forEach(a => { if (a === 'promote') promote++; else if (a === 'repeat') repeat++; else graduate++; });
    return { promote, repeat, graduate };
  }, [actions]);

  function confirm() {
    const promotions = active.map(s => ({
      studentId: s.id,
      action: actions[s.id],
      toClass: actions[s.id] === 'promote' ? nextClassOf(s.cls) : s.cls,
    }));
    onPromote(promotions);
    setDone(true);
    setStep(3);
  }

  return (
    <Modal wide title="Promote students — new academic year" onClose={onClose} footer={
      done ? <button className="btn btn-primary" onClick={onClose}>Done</button>
      : step === 1 ? <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => setStep(2)}>Review summary</button>
        </>
      : <>
          <button className="btn btn-outline" onClick={() => setStep(1)}>Back</button>
          <button className="btn btn-primary" onClick={confirm}>Confirm promotion</button>
        </>
    }>
      {/* Stepper */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {['Review & adjust', 'Confirm', 'Done'].map((l, i) => {
          const n = i + 1, state = n < step || done ? 'done' : n === step ? 'current' : 'todo';
          return (
            <div key={l} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ height: 4, borderRadius: 2, marginBottom: 6, background: state === 'todo' ? 'var(--border)' : 'var(--forest-mid)' }} />
              <div style={{ fontSize: 11, fontWeight: state === 'current' ? 700 : 500, color: state === 'todo' ? 'var(--muted)' : 'var(--forest-mid)' }}>{n}. {l}</div>
            </div>
          );
        })}
      </div>

      {step === 1 && !done && (
        <>
          <div className="info-box">Each student is proposed to move up one class. Mark anyone repeating. Final-year students graduate (archived, no new bills). New-term bills generate when you open the next term.</div>
          <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
            <table>
              <thead><tr><th>Student</th><th>Current</th><th><Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px" }} /></th><th>Action</th></tr></thead>
              <tbody>
                {active.map(s => {
                  const next = nextClassOf(s.cls);
                  const a = actions[s.id];
                  return (
                    <tr key={s.id}>
                      <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{s.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.id}</div></td>
                      <td>{s.cls}</td>
                      <td style={{ color: 'var(--muted)' }}><Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px" }} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          {next && <button className={`btn btn-sm ${a === 'promote' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setAction(s.id, 'promote')}>{next}</button>}
                          <button className={`btn btn-sm ${a === 'repeat' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setAction(s.id, 'repeat')}>Repeat {s.cls}</button>
                          {!next && <button className={`btn btn-sm ${a === 'graduate' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setAction(s.id, 'graduate')}>Graduate</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {step === 2 && !done && (
        <>
          <div className="info-box">Confirm the cohort move-up. This advances every student’s class. It can’t be auto-undone, so review the counts.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
            <div style={{ background: 'var(--forest-light)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--forest-mid)' }}>{summary.promote}</div>
              <div style={{ fontSize: 12, color: 'var(--forest-mid)' }}>promoted</div>
            </div>
            <div style={{ background: 'var(--amber-light)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#92610a' }}>{summary.repeat}</div>
              <div style={{ fontSize: 12, color: '#92610a' }}>repeating</div>
            </div>
            <div style={{ background: 'var(--purple-light)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--purple)' }}>{summary.graduate}</div>
              <div style={{ fontSize: 12, color: 'var(--purple)' }}>graduating</div>
            </div>
          </div>
        </>
      )}

      {done && (
        <div style={{ textAlign: 'center', padding: '28px 0' }}>
          <div style={{ marginBottom: 12, color: 'var(--muted)' }}><Icon name='student' size={40} /></div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 18 }}>Cohort promoted</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8, maxWidth: 400, margin: '8px auto 0' }}>
            {summary.promote} students moved up, {summary.repeat} repeating, {summary.graduate} graduated. Open the next term to generate their new bills.
          </div>
        </div>
      )}
    </Modal>
  );
}
