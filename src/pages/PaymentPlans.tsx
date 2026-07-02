import { useState } from 'react';
import Icon from "../components/Icon";
import { CLASSES, PLAN_COLORS } from '../constants';
import { fmt, fmtDate } from '../utils/formatting';
import { milestoneStatuses } from '../utils/billing';
import { Modal, MilestoneDot, EmptyState, StatusBadge, ReadOnlyNotice } from '../components/ui/index';

// ── Plan modal ────────────────────────────────────────────────────────────
function PlanModal({ initial, onSave, onClose }: any) {
  const [f, setF] = useState(initial
    ? { ...initial, milestones: initial.milestones.map(m => ({ ...m })) }
    : { name: '', description: '', milestones: [{ label: 'Full payment', pct: 100, dueOffset: 'Before resumption', dueDate: '' }] });

  const totalPct = f.milestones.reduce((s, m) => s + Number(m.pct), 0);
  const valid    = f.name.trim() && totalPct === 100 && f.milestones.every(m => m.label && m.dueDate);

  function updMs(i, val) { setF(p => ({ ...p, milestones: p.milestones.map((m, j) => j === i ? val : m) })); }

  return (
    <Modal title={initial ? 'Edit payment plan' : 'Create payment plan'} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(f)}>
          {initial ? 'Save changes' : 'Create plan'}
        </button>
      </>
    }>
      <div className="section-label">Plan details</div>
      <div className="form-group">
        <label className="form-label">Plan name</label>
        <input className="form-input" placeholder="e.g. Three-part plan" value={f.name} onChange={e => setF(p => ({ ...p, name: e.target.value }))} />
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <input className="form-input" placeholder="Internal description" value={f.description} onChange={e => setF(p => ({ ...p, description: e.target.value }))} />
      </div>

      <div className="section-label">Milestones</div>
      <div className="info-box">Percentages must sum to exactly 100%. Each milestone triggers reminders 7 days and 1 day before its due date.</div>

      {f.milestones.map((ms, i) => (
        <div key={i} className="ms-editor">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <MilestoneDot index={i} size={22} /> Milestone {i + 1}
            </span>
            {f.milestones.length > 1 && (
              <button className="btn btn-ghost btn-sm" onClick={() => setF(p => ({ ...p, milestones: p.milestones.filter((_, j) => j !== i) }))}>Remove</button>
            )}
          </div>
          <div className="form-row" style={{ marginBottom: 10 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Label</label>
              <input className="form-input" value={ms.label} onChange={e => updMs(i, { ...ms, label: e.target.value })} placeholder="e.g. First instalment" />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">% of total bill</label>
              <div className="pct-wrap">
                <input className="form-input" style={{ paddingRight: 28 }} type="number" min={1} max={100}
                  value={ms.pct} onChange={e => updMs(i, { ...ms, pct: Number(e.target.value) })} />
                <span className="pct-suf">%</span>
              </div>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Parent-facing label</label>
              <input className="form-input" value={ms.dueOffset} onChange={e => updMs(i, { ...ms, dueOffset: e.target.value })} placeholder="Before resumption" />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Due date</label>
              <input className="form-input" type="date" value={ms.dueDate} onChange={e => updMs(i, { ...ms, dueDate: e.target.value })} />
            </div>
          </div>
        </div>
      ))}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
        <button className="btn btn-outline btn-sm"
          onClick={() => setF(p => ({ ...p, milestones: [...p.milestones, { label: '', pct: 0, dueOffset: '', dueDate: '' }] }))}
          disabled={f.milestones.length >= 5}>
          + Add milestone
        </button>
        <span style={{ fontSize: 13, fontWeight: 600, color: totalPct === 100 ? 'var(--forest-mid)' : 'var(--coral)' }}>
          Total: {totalPct}%{totalPct !== 100 && ` (${totalPct > 100 ? 'remove' : 'add'} ${Math.abs(100 - totalPct)}%)`}
        </span>
      </div>
    </Modal>
  );
}

// ── Assign modal ──────────────────────────────────────────────────────────
function AssignModal({ plans, students, onSave, onClose }: any) {
  const [search, setSearch] = useState('');
  const [filterCls, setFilterCls] = useState('all');
  const [asgn, setAsgn] = useState(Object.fromEntries(students.map(s => [s.id, s.planId])));

  const shown = students.filter(s =>
    (filterCls === 'all' || s.cls === filterCls) &&
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  function bulkAssign(planId) {
    const ids = shown.map(s => s.id);
    setAsgn(a => ({ ...a, ...Object.fromEntries(ids.map(id => [id, planId])) }));
  }

  return (
    <Modal wide title="Assign payment plans" onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => onSave(asgn)}>Save assignments</button>
      </>
    }>
      <div className="info-box">Students with no plan assigned will have their full bill due before resumption.</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>Bulk assign visible:</span>
        {plans.map(p => <button key={p.id} className="btn btn-outline btn-sm" onClick={() => bulkAssign(p.id)}><Icon name="arrow-right" size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />{p.name}</button>)}
        <button className="btn btn-ghost btn-sm" onClick={() => bulkAssign(null)}>Clear</button>
      </div>
      <div className="filter-bar" style={{ padding: '0 0 12px' }}>
        <input className="search-input" placeholder="Search student…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-input" style={{ width: 130 }} value={filterCls} onChange={e => setFilterCls(e.target.value)}>
          <option value="all">All classes</option>
          {CLASSES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="assign-list">
        {shown.map(s => (
          <div key={s.id} className="assign-item">
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: 13 }}>{s.name}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.id} · {s.cls}</div>
            </div>
            <select className="form-input" style={{ width: 180, fontSize: 12 }}
              value={asgn[s.id] || ''}
              onChange={e => setAsgn(a => ({ ...a, [s.id]: e.target.value || null }))}>
              <option value="">No plan</option>
              {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function PaymentPlansPage({ plans, addPlan, updatePlan, deletePlan, students, bulkAssignPlans, canEdit = true }: any) {
  const [selPlan, setSelPlan] = useState<any>(null);
  const [modal, setModal]     = useState<any>(null);   // null | 'add' | 'assign' | plan obj

  function savePlan(data) {
    if (modal === 'add') addPlan(data);
    else updatePlan(modal.id, data);
    setModal(null);
  }

  function handleDeletePlan(id) {
    deletePlan(id);
    bulkAssignPlans(Object.fromEntries(students.filter(s => s.planId === id).map(s => [s.id, null])));
    if (selPlan === id) setSelPlan(null);
  }

  function handleSaveAssign(asgn) {
    bulkAssignPlans(asgn);
    setModal(null);
  }

  const sel      = plans.find(p => p.id === selPlan);
  const assigned = students.filter(s => s.planId).length;
  const noplan   = students.length - assigned;

  return (
    <>
      {!canEdit && <ReadOnlyNotice message="You have view-only access to payment plans. Plans are configured by the Owner or Bursar." />}
      <div className="stats-row">
        <div className="stat"><div className="stat-label">Plans configured</div><div className="stat-val">{plans.length}</div></div>
        <div className="stat"><div className="stat-label">Students assigned</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{assigned}</div><div className="stat-sub">of {students.length}</div></div>
        <div className="stat"><div className="stat-label">On instalment</div><div className="stat-val" style={{ color: 'var(--purple)' }}>{students.filter(s => s.planId && s.planId !== 'plan-full').length}</div></div>
        <div className="stat"><div className="stat-label">No plan yet</div><div className="stat-val" style={{ color: noplan > 0 ? 'var(--coral)' : 'var(--forest-mid)' }}>{noplan}</div></div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Payment plans</span>
            <div style={{ display: 'flex', gap: 8 }}>
              {canEdit && <button className="btn btn-outline btn-sm" onClick={() => setModal('assign')}>Assign to students</button>}
              {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setModal('add')}>+ New plan</button>}
            </div>
          </div>
          <div className="card-body" style={{ paddingBottom: 6 }}>
            {plans.length === 0 && <EmptyState icon="calendar" message="No plans yet." />}
            {plans.map(plan => {
              const cnt = students.filter(s => s.planId === plan.id).length;
              return (
                <div key={plan.id} className={`plan-card ${selPlan === plan.id ? 'selected' : ''}`} onClick={() => setSelPlan(plan.id)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{plan.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{plan.description}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                      {canEdit && <button className="btn btn-outline btn-sm" onClick={() => setModal(plan)}>Edit</button>}
                      {canEdit && <button className="btn btn-danger btn-sm" onClick={() => handleDeletePlan(plan.id)}>Remove</button>}
                    </div>
                  </div>
                  <div className="prog-wrap">
                    {plan.milestones.map((ms, i) => <div key={i} className="prog-seg" style={{ width: ms.pct + '%', background: PLAN_COLORS[i] || '#888' }} />)}
                  </div>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                    {plan.milestones.map((ms, i) => (
                      <span key={i} style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: PLAN_COLORS[i], display: 'inline-block' }} />
                        {ms.pct}% — {ms.dueOffset}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}><strong style={{ color: 'var(--ink)' }}>{cnt}</strong> student{cnt !== 1 ? 's' : ''} assigned</span>
                    <span className={`badge ${cnt > 0 ? 'badge-green' : 'badge-gray'}`}>{plan.milestones.length} milestone{plan.milestones.length !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail panel */}
        <div className="card">
          {sel ? (
            <>
              <div className="card-header">
                <span className="card-title">{sel.name}</span>
                <span className="badge badge-sky">{sel.milestones.length} milestones</span>
              </div>
              <div className="card-body">
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Sample: SS 1 day student (₦255,000)</div>
                <div className="ms-list">
                  {sel.milestones.map((ms, i) => {
                    const amt = Math.round(255000 * ms.pct / 100);
                    return (
                      <div key={i} className="ms-item">
                        <MilestoneDot index={i} />
                        <div className="ms-body">
                          <div className="ms-label">{ms.label}<span style={{ marginLeft: 'auto', fontWeight: 700, color: 'var(--forest-mid)' }}>{fmt(amt)}</span></div>
                          <div className="ms-meta">Due {fmtDate(ms.dueDate)} · {ms.dueOffset}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 14, padding: '12px 14px', background: 'var(--forest-light)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--forest-mid)', marginBottom: 6 }}>Auto reminders</div>
                  {sel.milestones.map((ms, i) => {
                    const d  = ms.dueDate ? new Date(ms.dueDate) : null;
                    const r7 = d ? new Date(+d - 7 * 864e5).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }) : '—';
                    const r1 = d ? new Date(+d - 864e5).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }) : '—';
                    return <div key={i} style={{ fontSize: 12, color: 'var(--forest)', marginBottom: 3 }}>Milestone {i + 1}: SMS + WhatsApp on {r7} and {r1}</div>;
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="card-body"><EmptyState icon="help" message="Select a plan to see its milestone breakdown" /></div>
          )}
        </div>
      </div>

      {/* Student schedule list */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Student payment schedules</span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{assigned}/{students.length} assigned</span>
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {students.map(s => {
            const plan    = plans.find(p => p.id === s.planId);
            const msItems = plan ? milestoneStatuses(s, plan, s.paid + (s.totalDue - s.paid)) : [];
            return (
              <div key={s.id} style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
                    <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>{s.cls}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {plan ? <span className="badge badge-green">{plan.name}</span> : <span className="badge badge-coral">No plan</span>}
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Paid: {fmt(s.paid)}</div>
                  </div>
                </div>
                {!plan && <div style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic', paddingLeft: 4 }}>Full bill due on resumption.</div>}
              </div>
            );
          })}
        </div>
      </div>

      {(modal === 'add' || (modal && modal !== 'assign')) && (
        <PlanModal initial={modal === 'add' ? null : modal} onSave={savePlan} onClose={() => setModal(null)} />
      )}
      {modal === 'assign' && (
        <AssignModal plans={plans} students={students} onSave={handleSaveAssign} onClose={() => setModal(null)} />
      )}
    </>
  );
}
