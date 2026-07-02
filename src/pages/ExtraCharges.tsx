import Icon from '../components/Icon';
import type { Levy, Student } from '../types';
import { useState } from 'react';
import { CAN } from '../constants';
import { fmt, fmtDate } from '../utils/formatting';
import { Modal, EmptyState } from '../components/ui/index';
import RosterAssignModal from '../components/RosterAssignModal';

// ── Levy modal ────────────────────────────────────────────────────────────
const EMPTY = { name: '', amount: '', dueDate: '', description: '' };

function LevyModal({ initial, onSave, onClose }: any) {
  const [f, setF] = useState(initial
    ? { ...initial, amount: String(initial.amount) }
    : { ...EMPTY });

  const valid = f.name.trim() && Number(f.amount) > 0 && f.dueDate;

  return (
    <Modal title={initial ? 'Edit extra charge' : 'Create extra charge'} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!valid} onClick={() => onSave({ ...f, amount: Number(f.amount) })}>
          {initial ? 'Save changes' : 'Continue to assign students'}
        </button>
      </>
    }>
      <div className="section-label">Charge details</div>
      <div className="form-group">
        <label className="form-label">Charge name</label>
        <input className="form-input" placeholder="e.g. Lekki Conservation Centre trip"
          value={f.name} onChange={e => setF(p => ({ ...p, name: e.target.value }))} />
      </div>
      <div className="form-group">
        <label className="form-label">Description (optional)</label>
        <input className="form-input" placeholder="Brief note for the bursar"
          value={f.description} onChange={e => setF(p => ({ ...p, description: e.target.value }))} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Amount per student (₦)</label>
          <div className="naira-wrap">
            <span className="naira-pre">₦</span>
            <input className="form-input naira-i" placeholder="0"
              value={f.amount} onChange={e => setF(p => ({ ...p, amount: e.target.value.replace(/\D/g, '') }))} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Due date</label>
          <input className="form-input" type="date" value={f.dueDate}
            onChange={e => setF(p => ({ ...p, dueDate: e.target.value }))} />
        </div>
      </div>

      <div className="info-box">
        Next, you’ll choose exactly which students this charge applies to — only assigned students are billed. Not every student in a class is charged.
      </div>
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
interface ExtraChargesProps {
  levies: Levy[];
  addLevy: (data: any) => any;
  updateLevy: (id: string, data: any) => void;
  deleteLevy: (id: string) => void;
  setLevyAssignment: (id: string, ids: string[]) => void;
  issueLevy: (levy: Levy) => any[];
  students: Student[];
  role: string;
}
export default function ExtraChargesPage({ levies, addLevy, updateLevy, deleteLevy, setLevyAssignment, issueLevy, students, role }: ExtraChargesProps) {
  const canEdit = CAN.operationalWrite(role);
  const [modal, setModal]       = useState<any>(null);   // null | 'add' | levy obj
  const [delConfirm, setDelConfirm] = useState<any>(null);
  const [assignFor, setAssignFor] = useState<any>(null); // levy being assigned
  const [toast, setToast] = useState<any>(null);
  const flashToast = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  function save(data) {
    if (modal === 'add') {
      const created = addLevy(data);
      setModal(null);
      // Flow straight into assigning students — a charge is never left billing no one.
      setAssignFor(created);
    } else {
      updateLevy(modal.id, data);
      setModal(null);
    }
  }

  const totalExposure = levies.reduce((s, levy) => s + (levy.assignedTo || []).length * levy.amount, 0);

  const affectedIds = [...new Set(levies.flatMap(l => l.assignedTo || []))];

  return (
    <>
      {!canEdit && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Extra charges are managed by the Owner or Bursar. You’re viewing them read-only.</div>}
      <div className="stats-row-3">
        <div className="stat">
          <div className="stat-label">Extra charges active</div>
          <div className="stat-val">{levies.filter(l => l.status === 'active').length}</div>
          <div className="stat-sub">This term</div>
        </div>
        <div className="stat">
          <div className="stat-label">Students affected</div>
          <div className="stat-val" style={{ color: 'var(--purple)' }}>{affectedIds.length}</div>
          <div className="stat-sub">of {students.length} enrolled</div>
        </div>
        <div className="stat">
          <div className="stat-label">Total charge exposure</div>
          <div className="stat-val" style={{ color: 'var(--amber)' }}>{fmt(totalExposure)}</div>
          <div className="stat-sub">If all collected</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Extra Charges</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Charges added on top of the term fee schedule</div>
          </div>
          {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setModal('add')}>+ Create charge</button>}
        </div>

        {levies.length === 0 && <EmptyState icon="pin" message="No extra charges yet." />}

        {levies.map(levy => {
          const assignedIds = levy.assignedTo || [];
          const affected = students.filter(s => assignedIds.includes(s.id));
          const total    = affected.length * levy.amount;
          const isOverdue = levy.dueDate && new Date(levy.dueDate) < new Date();

          return (
            <div key={levy.id} style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{levy.name}</span>
                    <span className={`badge ${isOverdue ? 'badge-coral' : 'badge-amber'}`}>
                      {isOverdue ? 'Overdue' : 'Active'}
                    </span>
                  </div>
                  {levy.description && (
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>{levy.description}</div>
                  )}
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}><span style={{ color: 'var(--muted)' }}><Icon name='calendar' size={12} /></span> Due {fmtDate(levy.dueDate)}</span>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}><span style={{ color: 'var(--muted)' }}><Icon name='people' size={12} /></span> {affected.length} assigned</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--forest-mid)' }}>
                      ₦{levy.amount.toLocaleString('en-NG')} per student
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>Total: {fmt(total)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setAssignFor(levy)}>Assign students</button>}
                  {canEdit && assignedIds.length > 0 && <button className="btn btn-outline btn-sm" onClick={() => { const n = issueLevy(levy); flashToast(`Invoice issued to ${n.length} student${n.length !== 1 ? "s" : ""}`); }}>Issue invoice</button>}
                  {canEdit && <button className="btn btn-outline btn-sm" onClick={() => setModal(levy)}>Edit</button>}
                  {canEdit && <button className="btn btn-danger btn-sm" onClick={() => setDelConfirm(levy)}>Remove</button>}
                </div>
              </div>

              {/* Assigned students */}
              <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>
                  Assigned students ({affected.length})
                </div>
                {affected.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    No students assigned yet — this charge bills no one. Use <strong>Assign students</strong> to choose who it applies to.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {affected.map(s => (
                      <span key={s.id} style={{ fontSize: 12, background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 6, padding: '3px 8px' }}>
                        {s.name} <span style={{ color: 'var(--muted)' }}>· {s.cls}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {assignFor && (
        <RosterAssignModal
          title={`Assign students — ${assignFor.name}`}
          subtitle="Pick a class to pull up its roster, then tick the students this charge applies to. Only assigned students are billed."
          amountLabel={`₦${assignFor.amount.toLocaleString('en-NG')} each`}
          students={students}
          initialAssigned={assignFor.assignedTo || []}
          onConfirm={(ids) => { setLevyAssignment(assignFor.id, ids); setAssignFor(null); }}
          onClose={() => setAssignFor(null)}
        />
      )}

      {(modal === 'add' || (modal && modal.id)) && (
        <LevyModal initial={modal === 'add' ? null : modal} onSave={save} onClose={() => setModal(null)} />
      )}

      {delConfirm && (
        <Modal title="Remove charge" onClose={() => setDelConfirm(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setDelConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => { deleteLevy(delConfirm.id); setDelConfirm(null); }}>
              Remove charge
            </button>
          </>
        }>
          <div className="warn-box">
            Removing "<strong>{delConfirm?.name}</strong>" will remove it from all affected student bills. This cannot be undone.
          </div>
        </Modal>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}
