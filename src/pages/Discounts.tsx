import { useState, useMemo } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { CAN } from '../constants';
import { Modal, Toggle, EmptyState } from '../components/ui/index';

// ── Policy tab (owner configures) ────────────────────────────────────────────
function PolicyTab({ policy, updateRule, addScholarship, removeScholarship, activated, activate, canEdit, students }: any) {
  const [schModal, setSchModal] = useState(false);
  const poolPct = policy.bursaryPool.cap > 0 ? Math.round(policy.bursaryPool.allocated / policy.bursaryPool.cap * 100) : 0;

  return (
    <>
      {!canEdit && (
        <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
          Term discount policy is set by the Owner. You are viewing it read-only.
        </div>
      )}

      <div style={{ background: activated ? 'var(--forest-light)' : 'var(--amber-light)', border: `1px solid ${activated ? 'var(--forest-mid)' : 'var(--amber)'}`, borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className={`badge ${activated ? 'badge-green' : 'badge-amber'}`}>{activated ? 'Activated' : 'Not activated'}</span>
        <span style={{ fontSize: 13, color: activated ? 'var(--forest-mid)' : '#92610a' }}>
          {activated
            ? 'This term’s discount policy is active. Discounts apply automatically when invoices are generated.'
            : 'Review the policy, then activate it. Invoices cannot be generated until the policy is activated.'}
        </span>
        {canEdit && !activated && <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={activate}>Activate policy</button>}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Sibling discount</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Auto-applied to families with more than one child</div></div>
          <Toggle checked={policy.sibling.enabled} onChange={v => canEdit && updateRule('sibling', { enabled: v })} />
        </div>
        {policy.sibling.enabled && (
          <div className="card-body" style={{ display: 'flex', gap: 24 }}>
            <div><label className="form-label">2nd child</label><div className="naira-wrap" style={{ width: 110 }}><input className="form-input" type="number" disabled={!canEdit} value={policy.sibling.second} onChange={e => updateRule('sibling', { second: +e.target.value })} /><span className="naira-pre" style={{ left: 'auto', right: 10 }}>%</span></div></div>
            <div><label className="form-label">3rd+ child</label><div className="naira-wrap" style={{ width: 110 }}><input className="form-input" type="number" disabled={!canEdit} value={policy.sibling.third} onChange={e => updateRule('sibling', { third: +e.target.value })} /><span className="naira-pre" style={{ left: 'auto', right: 10 }}>%</span></div></div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Staff-child waiver</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>For children of school staff</div></div>
          <Toggle checked={policy.staffChild.enabled} onChange={v => canEdit && updateRule('staffChild', { enabled: v })} />
        </div>
        {policy.staffChild.enabled && (
          <div className="card-body" style={{ display: 'flex', gap: 24 }}>
            <div><label className="form-label">Teaching staff</label><div className="naira-wrap" style={{ width: 110 }}><input className="form-input" type="number" disabled={!canEdit} value={policy.staffChild.teaching} onChange={e => updateRule('staffChild', { teaching: +e.target.value })} /><span className="naira-pre" style={{ left: 'auto', right: 10 }}>%</span></div></div>
            <div><label className="form-label">Non-teaching</label><div className="naira-wrap" style={{ width: 110 }}><input className="form-input" type="number" disabled={!canEdit} value={policy.staffChild.nonTeaching} onChange={e => updateRule('staffChild', { nonTeaching: +e.target.value })} /><span className="naira-pre" style={{ left: 'auto', right: 10 }}>%</span></div></div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">⏱️ Early-payment incentive</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>For full payment before resumption</div></div>
          <Toggle checked={policy.earlyPay.enabled} onChange={v => canEdit && updateRule('earlyPay', { enabled: v })} />
        </div>
        {policy.earlyPay.enabled && (
          <div className="card-body"><div><label className="form-label">Discount</label><div className="naira-wrap" style={{ width: 110 }}><input className="form-input" type="number" disabled={!canEdit} value={policy.earlyPay.pct} onChange={e => updateRule('earlyPay', { pct: +e.target.value })} /><span className="naira-pre" style={{ left: 'auto', right: 10 }}>%</span></div></div></div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Bursary pool</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>A capped total for need-based bursaries this term</div></div>
          <Toggle checked={policy.bursaryPool.enabled} onChange={v => canEdit && updateRule('bursaryPool', { enabled: v })} />
        </div>
        {policy.bursaryPool.enabled && (
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
              <span style={{ color: 'var(--muted)' }}>Allocated {fmt(policy.bursaryPool.allocated)} of {fmt(policy.bursaryPool.cap)}</span>
              <strong style={{ color: poolPct > 90 ? 'var(--coral)' : 'var(--forest-mid)' }}>{poolPct}%</strong>
            </div>
            <div style={{ background: '#e8f4ef', borderRadius: 4, height: 8, overflow: 'hidden' }}>
              <div style={{ width: `${poolPct}%`, height: '100%', background: poolPct > 90 ? 'var(--coral)' : 'var(--forest-mid)' }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>When the pool is exhausted, no further bursaries can be approved without the owner extending it.</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><span className="card-title">Scholarship list</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Named students, individual amounts</div></div>
          {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setSchModal(true)}>+ Add</button>}
        </div>
        {policy.scholarships.length === 0 ? <EmptyState icon="student" message="No scholarships configured." /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Award</th><th>Note</th>{canEdit && <th></th>}</tr></thead>
              <tbody>
                {policy.scholarships.map(s => (
                  <tr key={s.id}>
                    <td style={{ textAlign: 'left', fontWeight: 500 }}>{s.name}</td>
                    <td><span className="badge badge-sky">{s.valueType === 'pct' ? `${s.value}% off` : fmt(s.value) + ' off'}</span></td>
                    <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)' }}>{s.note}</td>
                    {canEdit && <td><button className="btn btn-danger btn-sm" onClick={() => removeScholarship(s.id)}>Remove</button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {schModal && <ScholarshipModal students={students} onAdd={(s) => { addScholarship(s); setSchModal(false); }} onClose={() => setSchModal(false)} />}
    </>
  );
}

function ScholarshipModal({ students, onAdd, onClose }: any) {
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [valueType, setValueType] = useState('pct');
  const [value, setValue] = useState(25);
  const [note, setNote] = useState('');
  const student = students.find(s => s.id === studentId);
  return (
    <Modal title="Add scholarship" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => onAdd({ studentId, name: student?.name, valueType, value: +value, note })}>Add to list</button>
      </>
    }>
      <div className="form-group"><label className="form-label">Student</label>
        <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
          {students.map(s => <option key={s.id} value={s.id}>{s.name} · {s.cls}</option>)}
        </select>
      </div>
      <div className="form-row">
        <div className="form-group"><label className="form-label">Type</label>
          <select className="form-input" value={valueType} onChange={e => setValueType(e.target.value)}>
            <option value="pct">Percentage</option><option value="fixed">Fixed amount</option>
          </select>
        </div>
        <div className="form-group"><label className="form-label">{valueType === 'pct' ? 'Percent off' : 'Amount off'}</label>
          <input className="form-input" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} />
        </div>
      </div>
      <div className="form-group"><label className="form-label">Note</label>
        <input className="form-input" placeholder="e.g. Academic merit — top 3 last term" value={note} onChange={e => setNote(e.target.value)} />
      </div>
    </Modal>
  );
}

function AppliedTab({ students, billFor }: any) {
  const rows = useMemo(() => students.map(s => {
    const bill = billFor(s);
    return { ...s, adjs: bill.adjs, totalDeductions: bill.totalDeductions, subtotal: bill.subtotal, total: bill.total };
  }).filter(s => s.adjs.length > 0), [students, billFor]);
  const totalWaived = rows.reduce((sum, s) => sum + s.totalDeductions, 0);
  return (
    <>
      <div className="info-box" style={{ marginBottom: 14 }}>
        This is a read-only record of every discount the term policy applied when bills were generated. {rows.length} students received a concession totalling {fmt(totalWaived)}.
      </div>
      {rows.length === 0 ? <EmptyState icon="slider" message="No discounts applied yet." /> : (
        <div className="card">
          {rows.map(s => (
            <div key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', background: '#fafafa' }}>
                <div><span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span><span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>{s.id} · {s.cls}</span></div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>Fees {fmt(s.subtotal)}</span>
                  <span style={{ fontSize: 12, color: 'var(--coral)', fontWeight: 600 }}>− {fmt(s.totalDeductions)}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--forest-mid)' }}>= {fmt(s.total)}</span>
                </div>
              </div>
              {s.adjs.map((a, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 18px 8px 30px' }}>
                  <span style={{ fontSize: 13 }}>{a.label}</span>
                  <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--coral)' }}>− {fmt(a.deduction)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function ExceptionsTab({ students, requests, submitRequest, decideRequest, canApprove, canRequest, role }: any) {
  const [modal, setModal] = useState(false);
  const decider = role === 'director' ? 'Director' : role === 'owner' ? 'Owner' : 'Owner';
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          Mid-term discount requests outside the standing policy. {canApprove ? 'Approve or reject below.' : 'Submit a request for an owner or director to approve.'}
        </div>
        {canRequest && <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>+ Request exception</button>}
      </div>
      {requests.length === 0 ? <EmptyState icon="edit" message="No exception requests." /> : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Amount</th><th>Reason</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {requests.map(r => (
                  <tr key={r.id}>
                    <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{r.studentName}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.cls} · by {r.requestedBy} · {fmtDate(r.at)}</div></td>
                    <td><span className="badge badge-gray">{r.valueType === 'pct' ? `${r.value}%` : fmt(r.value)}</span></td>
                    <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)', maxWidth: 240 }}>{r.reason}</td>
                    <td><span className={`badge ${r.status === 'approved' ? 'badge-green' : r.status === 'rejected' ? 'badge-coral' : 'badge-amber'}`}>{r.status}</span></td>
                    <td>
                      {r.status === 'pending' && canApprove ? (
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          <button className="btn btn-primary btn-sm" onClick={() => decideRequest(r.id, 'approved', decider)}>Approve</button>
                          <button className="btn btn-danger btn-sm" onClick={() => decideRequest(r.id, 'rejected', decider)}>Reject</button>
                        </div>
                      ) : r.status === 'pending' ? <span style={{ fontSize: 11, color: 'var(--muted)' }}>awaiting approval</span>
                        : <span style={{ fontSize: 11, color: 'var(--muted)' }}>{r.decidedBy} · {fmtDate(r.decidedAt)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {modal && <RequestModal students={students} onSubmit={(req) => { submitRequest(req); setModal(false); }} onClose={() => setModal(false)} />}
    </>
  );
}

function RequestModal({ students, onSubmit, onClose }: any) {
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [valueType, setValueType] = useState('pct');
  const [value, setValue] = useState(10);
  const [reason, setReason] = useState('');
  const student = students.find(s => s.id === studentId);
  return (
    <Modal title="Request discount exception" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!reason.trim()} onClick={() => onSubmit({ studentId, studentName: student?.name, cls: student?.cls, valueType, value: +value, reason })}>Submit request</button>
      </>
    }>
      <div className="info-box">This creates a request for the owner to approve. No discount is applied until it’s approved.</div>
      <div className="form-group"><label className="form-label">Student</label>
        <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
          {students.map(s => <option key={s.id} value={s.id}>{s.name} · {s.cls}</option>)}
        </select>
      </div>
      <div className="form-row">
        <div className="form-group"><label className="form-label">Type</label>
          <select className="form-input" value={valueType} onChange={e => setValueType(e.target.value)}>
            <option value="pct">Percentage</option><option value="fixed">Fixed amount</option>
          </select>
        </div>
        <div className="form-group"><label className="form-label">{valueType === 'pct' ? 'Percent off' : 'Amount off'}</label>
          <input className="form-input" type="number" value={value} onChange={e => setValue(Number(e.target.value))} />
        </div>
      </div>
      <div className="form-group"><label className="form-label">Reason (required)</label>
        <input className="form-input" placeholder="e.g. Family lost primary income this term" value={reason} onChange={e => setReason(e.target.value)} />
      </div>
    </Modal>
  );
}

export default function DiscountsPage({
  role, students, billFor,
  policy, activated, requests, pendingCount,
  updateRule, addScholarship, removeScholarship, activate,
  submitRequest, decideRequest,
}: any) {
  const [tab, setTab] = useState('policy');
  const canEditPolicy = CAN.admin(role);                 // standing policy is owner-configured
  const canApprove = CAN.approveExceptions(role);        // owner + director sign off
  const canRequest = CAN.operationalWrite(role);         // owner + bursar raise requests
  const totalWaived = useMemo(() => students.reduce((sum, s) => sum + billFor(s).totalDeductions, 0), [students, billFor]);
  const withConcession = useMemo(() => students.filter(s => billFor(s).adjs.length > 0).length, [students, billFor]);

  return (
    <>
      <div className="stats-row-3">
        <div className="stat"><div className="stat-label">Policy status</div><div className="stat-val" style={{ color: activated ? 'var(--forest-mid)' : 'var(--amber)', fontSize: 18 }}>{activated ? 'Activated' : 'Draft'}</div></div>
        <div className="stat"><div className="stat-label">Total waived this term</div><div className="stat-val" style={{ color: 'var(--coral)' }}>{fmt(totalWaived)}</div><div className="stat-sub">{withConcession} students with a concession</div></div>
        <div className="stat"><div className="stat-label">Pending exception requests</div><div className="stat-val" style={{ color: pendingCount ? 'var(--amber)' : 'var(--forest-mid)' }}>{pendingCount}</div></div>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="tabs">
          <div className={`tab ${tab === 'policy' ? 'active' : ''}`} onClick={() => setTab('policy')}>Term policy</div>
          <div className={`tab ${tab === 'applied' ? 'active' : ''}`} onClick={() => setTab('applied')}>Applied discounts</div>
          <div className={`tab ${tab === 'requests' ? 'active' : ''}`} onClick={() => setTab('requests')}>Exception requests {pendingCount ? `(${pendingCount})` : ''}</div>
        </div>
      </div>
      {tab === 'policy' && <PolicyTab policy={policy} updateRule={updateRule} addScholarship={addScholarship} removeScholarship={removeScholarship} activated={activated} activate={activate} canEdit={canEditPolicy} students={students} />}
      {tab === 'applied' && <AppliedTab students={students} billFor={billFor} />}
      {tab === 'requests' && <ExceptionsTab students={students} requests={requests} submitRequest={submitRequest} decideRequest={decideRequest} canApprove={canApprove} canRequest={canRequest} role={role} />}
    </>
  );
}
