import Icon from '../components/Icon';
import { useState, useMemo } from 'react';
import { fmt } from '../utils/formatting';
import { CAN } from '../constants';
import { Modal, EmptyState, Badge } from '../components/ui/index';
import RosterAssignModal from '../components/RosterAssignModal';

// ── Constants ─────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'transport',  label: 'Transport',   icon: 'bus', color: 'var(--forest-mid)',  bg: 'var(--forest-light)' },
  { id: 'meals',      label: 'Meals',       icon: 'meal', color: '#92610a',            bg: 'var(--amber-light)'  },
  { id: 'enrichment', label: 'Enrichment',  icon: 'music', color: 'var(--purple)',       bg: 'var(--purple-light)' },
];

const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

// ── Service catalogue modal (add / edit) ──────────────────────────────────
const EMPTY_SVC = {
  name: '', category: 'transport', description: '',
  price: '', applicableTo: 'day',
};

function ServiceModal({ initial, onSave, onClose }: any) {
  const [f, setF] = useState(initial
    ? { ...initial, price: String(initial.price) }
    : { ...EMPTY_SVC });

  const valid = f.name.trim() && Number(f.price) > 0;

  return (
    <Modal title={initial ? 'Edit service' : 'Add service'} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!valid}
          onClick={() => onSave({ ...f, price: Number(f.price) })}>
          {initial ? 'Save changes' : 'Add service'}
        </button>
      </>
    }>
      <div className="section-label">Service details</div>
      <div className="form-group">
        <label className="form-label">Service name</label>
        <input className="form-input" placeholder="e.g. School bus — Zone A"
          value={f.name} onChange={e => setF(p => ({ ...p, name: e.target.value }))} />
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <input className="form-input" placeholder="e.g. Covers Lekki Phase 1, Chevron, VGC"
          value={f.description} onChange={e => setF(p => ({ ...p, description: e.target.value }))} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-input" value={f.category}
            onChange={e => setF(p => ({ ...p, category: e.target.value }))}>
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Available to</label>
          <select className="form-input" value={f.applicableTo}
            onChange={e => setF(p => ({ ...p, applicableTo: e.target.value }))}>
            <option value="day">Day students only</option>
            <option value="boarding">Boarding students only</option>
            <option value="all">All students</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Price per term (₦)</label>
        <div className="naira-wrap">
          <span className="naira-pre">₦</span>
          <input className="form-input naira-i" placeholder="0" type="number"
            value={f.price} onChange={e => setF(p => ({ ...p, price: e.target.value }))} />
        </div>
      </div>
      <div className="info-box" style={{ marginBottom: 0 }}>
        This service will appear as a named line item on the bill of every student enrolled in it. It does not affect students who are not enrolled.
      </div>
    </Modal>
  );
}

// ── Student enrolment modal ────────────────────────────────────────────────
function EnrolModal({ student, services, enrolled, onSave, onClose }: any) {
  const [selected, setSelected] = useState(new Set(enrolled));
  const studentType = student.boarding ? 'boarding' : 'day';

  const available = services.filter(s =>
    s.active && (s.applicableTo === 'all' || s.applicableTo === studentType)
  );

  function toggle(id) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const totalAdded = [...selected]
    .map(id => services.find(s => s.id === id)?.price || 0)
    .reduce((s, v) => s + v, 0);

  return (
    <Modal title={`Services — ${student.name}`} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => onSave([...selected])}>
          Save enrolments
        </button>
      </>
    }>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
        {student.cls} · {student.boarding ? 'Boarding' : 'Day student'}
        {' · '}Services add <strong style={{ color: 'var(--forest-mid)' }}>{fmt(totalAdded)}</strong> to this student's bill this term.
      </div>

      {CATEGORIES.map(cat => {
        const catServices = available.filter(s => s.category === cat.id);
        if (catServices.length === 0) return null;
        return (
          <div key={cat.id} style={{ marginBottom: 16 }}>
            <div style={{
              fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
              letterSpacing: '.06em', color: cat.color,
              marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ color: 'var(--ink)' }}><Icon name={cat.icon} size={14} /></span> {cat.label}
            </div>
            {catServices.map(svc => {
              const isOn = selected.has(svc.id);
              return (
                <label key={svc.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', marginBottom: 6,
                  border: `1px solid ${isOn ? cat.color : 'var(--border)'}`,
                  borderRadius: 8, cursor: 'pointer',
                  background: isOn ? cat.bg : 'var(--white)',
                  transition: 'all .15s',
                }}>
                  <input type="checkbox" style={{ accentColor: cat.color, width: 16, height: 16 }}
                    checked={isOn} onChange={() => toggle(svc.id)} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{svc.name}</div>
                    {svc.description && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}>{svc.description}</div>}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: cat.color, whiteSpace: 'nowrap' }}>
                    {fmt(svc.price)}
                  </div>
                </label>
              );
            })}
          </div>
        );
      })}

      {available.length === 0 && (
        <EmptyState icon="bell" message={`No active services available for ${studentType} students.`} />
      )}
    </Modal>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────
export default function ServicesPage({
  services, addService, updateService, toggleService, deleteService,
  enrolments, setStudentServices, setServiceRoster, issueServices,
  students, fees, discounts, levies, role,
}: any) {
  const canEdit = CAN.operationalWrite(role);
  const [tab, setTab]           = useState('catalogue');
  const [modal, setModal]       = useState<any>(null);   // null | 'add' | svc obj
  const [enrolModal, setEnrolModal] = useState<any>(null); // null | student obj
  const [assignFor, setAssignFor] = useState<any>(null);   // service being assigned
  const [toast, setToast] = useState<any>(null);
  const flashToast = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const [delConfirm, setDelConfirm] = useState<any>(null);
  const [filterCat, setFilterCat]   = useState('all');

  // ── Stats ────────────────────────────────────────────────────────────────
  const activeCount    = services.filter(s => s.active).length;
  const enrolCount     = Object.values<any>(enrolments).reduce((s, ids) => s + ids.length, 0);
  const totalRevenue   = students.reduce((sum, student) => {
    const svcs = (enrolments[student.id] || []).map(id => services.find(s => s.id === id)).filter(Boolean);
    return sum + svcs.reduce((s, svc) => s + svc.price, 0);
  }, 0);

  // ── Filtered catalogue ───────────────────────────────────────────────────
  const filteredServices = filterCat === 'all'
    ? services
    : services.filter(s => s.category === filterCat);

  // ── Enriched students for enrolment tab ──────────────────────────────────
  const enrichedStudents = useMemo(() => students.map(s => {
    const svcs = (enrolments[s.id] || [])
      .map(id => services.find(svc => svc.id === id))
      .filter(Boolean);
    const svcTotal = svcs.reduce((sum, svc) => sum + svc.price, 0);
    return { ...s, enrolledServices: svcs, svcTotal };
  }), [students, services, enrolments]);

  function saveEnrolment(studentId, serviceIds) {
    setStudentServices(studentId, serviceIds);
    setEnrolModal(null);
  }

  return (
    <>
      {!canEdit && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Services and enrolments are managed by the Owner or Bursar. You’re viewing them read-only.</div>}
      {/* Stats */}
      <div className="stats-row-3">
        <div className="stat">
          <div className="stat-label">Services in catalogue</div>
          <div className="stat-val">{activeCount}</div>
          <div className="stat-sub">{services.length - activeCount} inactive</div>
        </div>
        <div className="stat">
          <div className="stat-label">Enrolments this term</div>
          <div className="stat-val" style={{ color: 'var(--sky)' }}>{enrolCount}</div>
          <div className="stat-sub">Across {Object.keys(enrolments).filter(k => (enrolments[k] || []).length > 0).length} students</div>
        </div>
        <div className="stat">
          <div className="stat-label">Service revenue</div>
          <div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{fmt(totalRevenue)}</div>
          <div className="stat-sub">Added to student bills</div>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <div className={`tab ${tab === 'catalogue' ? 'active' : ''}`} onClick={() => setTab('catalogue')}>
            Service catalogue
          </div>
          <div className={`tab ${tab === 'enrolments' ? 'active' : ''}`} onClick={() => setTab('enrolments')}>
            Student enrolments
          </div>
        </div>

        {/* ── Catalogue tab ── */}
        {tab === 'catalogue' && (
          <>
            <div className="card-header">
              <div>
                <div className="card-title">Optional services — Third term 2024/2025</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Students are charged only for services they are enrolled in</div>
              </div>
              {canEdit && <button className="btn btn-outline btn-sm" onClick={() => { const n = issueServices(); flashToast(`Services invoices issued to ${n.length} student${n.length !== 1 ? 's' : ''}`); }}>Issue services invoices</button>}
              {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setModal('add')}>+ Add service</button>}
            </div>

            {/* Category filter */}
            <div style={{ display: 'flex', gap: 8, padding: '10px 18px', borderBottom: '1px solid var(--border)' }}>
              <button className={`btn btn-sm ${filterCat === 'all' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilterCat('all')}>All</button>
              {CATEGORIES.map(c => (
                <button key={c.id}
                  className={`btn btn-sm ${filterCat === c.id ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setFilterCat(c.id)}>
                  <span style={{ color: 'var(--ink)' }}><Icon name={c.icon} size={14} /></span> {c.label}
                </button>
              ))}
            </div>

            {filteredServices.length === 0 && <EmptyState icon="bell" message="No services in this category yet." />}

            {filteredServices.map(svc => {
              const cat = CAT[svc.category] || CATEGORIES[0];
              const enrolCount = Object.values<any>(enrolments).filter(ids => ids.includes(svc.id)).length;

              return (
                <div key={svc.id} style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '14px 18px', borderBottom: '1px solid var(--border)',
                  opacity: svc.active ? 1 : 0.5, transition: 'opacity .2s',
                }}>
                  {/* Category pill */}
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: cat.bg, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 18, flexShrink: 0,
                  }}>
                    <span style={{ color: 'var(--ink)' }}><Icon name={cat.icon} size={16} /></span>
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{svc.name}</span>
                      <span style={{
                        background: cat.bg, color: cat.color,
                        fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                      }}>{cat.label}</span>
                      <span className="badge badge-gray">
                        {svc.applicableTo === 'all' ? 'All students' : svc.applicableTo === 'day' ? 'Day only' : 'Boarding only'}
                      </span>
                      {!svc.active && <span className="badge badge-coral">Inactive</span>}
                    </div>
                    {svc.description && (
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{svc.description}</div>
                    )}
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                      <strong style={{ color: 'var(--ink)' }}>{enrolCount}</strong> student{enrolCount !== 1 ? 's' : ''} enrolled
                    </div>
                  </div>

                  {/* Price */}
                  <div style={{ fontWeight: 700, fontSize: 16, color: cat.color, whiteSpace: 'nowrap' }}>
                    {fmt(svc.price)}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {canEdit ? <>
                      <button className="btn btn-primary btn-sm" onClick={() => setAssignFor(svc)}>Assign students</button>
                      <button className={`btn btn-sm ${svc.active ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => toggleService(svc.id)}>
                        {svc.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => setModal(svc)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelConfirm(svc)}>Remove</button>
                    </> : <span style={{ fontSize: 11, color: 'var(--muted)' }}>{svc.active ? 'Active' : 'Inactive'}</span>}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* ── Enrolments tab ── */}
        {tab === 'enrolments' && (
          <>
            <div className="card-header">
              <div>
                <div className="card-title">Student service enrolments</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Click "Manage" to add or remove services for a student
                </div>
              </div>
            </div>

            {enrichedStudents.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '12px 18px', borderBottom: '1px solid var(--border)',
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>{s.cls}</span>
                    <span className={`badge ${s.boarding ? 'badge-purple' : 'badge-gray'}`}>
                      {s.boarding ? 'Boarding' : 'Day'}
                    </span>
                  </div>

                  {/* Enrolled service chips */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    {s.enrolledServices.length === 0 ? (
                      <span style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic' }}>
                        No services enrolled
                      </span>
                    ) : s.enrolledServices.map(svc => {
                      const cat = CAT[svc.category];
                      return (
                        <span key={svc.id} style={{
                          background: cat?.bg, color: cat?.color,
                          fontSize: 11, fontWeight: 500,
                          padding: '2px 8px', borderRadius: 4,
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                        }}>
                          {cat && <span style={{ color: 'var(--muted)' }}><Icon name={cat.icon} size={13} /></span>} {svc.name}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Services total */}
                {s.svcTotal > 0 && (
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>Services</div>
                    <div style={{ fontWeight: 700, color: 'var(--sky)', fontSize: 14 }}>
                      + {fmt(s.svcTotal)}
                    </div>
                  </div>
                )}

                {canEdit
                  ? <button className="btn btn-outline btn-sm" onClick={() => setEnrolModal(s)}>Manage</button>
                  : <span style={{ fontSize: 11, color: 'var(--muted)' }}>read-only</span>}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Modals */}
      {(modal === 'add' || (modal && modal.id)) && (
        <ServiceModal
          initial={modal === 'add' ? null : modal}
          onSave={data => {
            if (modal === 'add') addService(data);
            else updateService(modal.id, { ...data, id: modal.id, active: modal.active });
            setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      )}

      {delConfirm && (
        <Modal title="Remove service" onClose={() => setDelConfirm(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setDelConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => { deleteService(delConfirm.id); setDelConfirm(null); }}>
              Remove service
            </button>
          </>
        }>
          <div className="warn-box">
            Removing "<strong>{delConfirm?.name}</strong>" will unenrol all students from this service and remove it from their bills. This cannot be undone.
          </div>
        </Modal>
      )}

      {assignFor && (
        <RosterAssignModal
          title={`Assign students — ${assignFor.name}`}
          subtitle="Pick a class to pull up its roster, then tick the students subscribed to this service. Only assigned students are billed."
          amountLabel={`₦${assignFor.price.toLocaleString('en-NG')} / term`}
          students={students}
          initialAssigned={students.filter(s => (enrolments[s.id] || []).includes(assignFor.id)).map(s => s.id)}
          onConfirm={(ids) => { setServiceRoster(assignFor.id, ids); setAssignFor(null); }}
          onClose={() => setAssignFor(null)}
        />
      )}

      {enrolModal && (
        <EnrolModal
          student={enrolModal}
          services={services}
          enrolled={enrolments[enrolModal.id] || []}
          onSave={serviceIds => saveEnrolment(enrolModal.id, serviceIds)}
          onClose={() => setEnrolModal(null)}
        />
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}
