import Icon from '../components/Icon';
import type { Fee, Student, DiscountMap, Levy, Service, Enrolments, Bill, Invoice } from '../types';
import { useState, useMemo } from 'react';
import { CLASSES } from '../constants';
import { fmt, fmtDate } from '../utils/formatting';
import { milestoneStatuses } from '../utils/billing';
import { Modal, StatusBadge, EmptyState, MilestoneDot, ReadOnlyNotice, usePagination, PaginationBar } from '../components/ui/index';
import { BillPreviewModal } from '../components/BillPreview';
import WithdrawModal from '../components/WithdrawModal';
import { BANK_NAME } from '../constants';

// ── Add Student modal ─────────────────────────────────────────────────────
function AddStudentModal({ students, plans, onSave, onClose }: any) {
  const [step, setStep] = useState(1);
  const [showSecond, setShowSecond] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', cls: 'JSS 1', dob: '', boarding: false, planId: '',
    // Primary parent/guardian (the billing + family contact)
    guardian: '', relationship: 'Mother', phone: '', email: '',
    // Optional second parent/guardian (additional notification recipient)
    guardian2: '', relationship2: 'Father', phone2: '', email2: '',
    // Family
    address: '',
  });
  const upd = (patch) => setForm(f => ({ ...f, ...patch }));

  const fullName    = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const emailOk     = !form.email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email);
  const step1Valid  = form.firstName.trim() && form.lastName.trim() && form.guardian.trim() && form.phone.trim() && emailOk;

  const previewIdSuffix = String((students.filter(s => s.cls === form.cls).length) + 1).padStart(3, '0');
  const previewId = `GCI/${form.cls.replace(' ', '')}/${previewIdSuffix}`;

  const RELATIONSHIPS = ['Mother', 'Father', 'Grandparent', 'Aunt / Uncle', 'Sponsor', 'Legal guardian', 'Other'];

  return (
    <Modal wide title="Add new student" onClose={onClose} footer={
      step === 1
        ? <>
            <button className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!step1Valid} onClick={() => setStep(2)}>Review &amp; confirm <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
          </>
        : <>
            <button className="btn btn-outline" onClick={() => setStep(1)}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back</button>
            <button className="btn btn-primary" onClick={() => onSave(form)}>Add student</button>
          </>
    }>
      {step === 1 && (
        <>
          <div className="section-label">Student details</div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">First name</label>
              <input className="form-input" placeholder="e.g. Adaeze" value={form.firstName} onChange={e => upd({ firstName: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Last name</label>
              <input className="form-input" placeholder="e.g. Okonkwo" value={form.lastName} onChange={e => upd({ lastName: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Class</label>
              <select className="form-input" value={form.cls} onChange={e => upd({ cls: e.target.value })}>{CLASSES.map(c => <option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Date of birth</label>
              <input className="form-input" type="date" value={form.dob} onChange={e => upd({ dob: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Student type</label>
            <select className="form-input" value={form.boarding ? 'boarding' : 'day'} onChange={e => upd({ boarding: e.target.value === 'boarding' })}>
              <option value="day">Day student</option><option value="boarding">Boarding student</option>
            </select></div>

          <div className="section-label">Primary parent/guardian <span style={{ fontWeight: 400, color: 'var(--muted)', textTransform: 'none', letterSpacing: 0 }}>· billing &amp; main contact</span></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Full name</label>
              <input className="form-input" placeholder="e.g. Mrs. Ngozi Okonkwo" value={form.guardian} onChange={e => upd({ guardian: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Relationship to student</label>
              <select className="form-input" value={form.relationship} onChange={e => upd({ relationship: e.target.value })}>{RELATIONSHIPS.map(r => <option key={r}>{r}</option>)}</select></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Phone number</label>
              <input className="form-input" placeholder="e.g. 08031234567" value={form.phone} onChange={e => upd({ phone: e.target.value.replace(/\D/g, '').slice(0, 11) })} /></div>
            <div className="form-group"><label className="form-label">Email address</label>
              <input className="form-input" placeholder="e.g. ngozi@example.com" value={form.email} onChange={e => upd({ email: e.target.value })} />
              {!emailOk && <div style={{ fontSize: 11, color: 'var(--coral)', marginTop: 4 }}>Enter a valid email or leave blank.</div>}</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>This contact receives invoices and reminders, and is the family’s billing identity (siblings group under it).</div>

          {!showSecond
            ? <button className="btn btn-ghost btn-sm" style={{ marginTop: 4 }} onClick={() => setShowSecond(true)}>+ Add a second parent/guardian</button>
            : (
              <>
                <div className="section-label" style={{ marginTop: 16 }}>Second parent/guardian <span style={{ fontWeight: 400, color: 'var(--muted)', textTransform: 'none', letterSpacing: 0 }}>· optional, also notified</span></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Full name</label>
                    <input className="form-input" placeholder="e.g. Mr. Chuka Okonkwo" value={form.guardian2} onChange={e => upd({ guardian2: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Relationship</label>
                    <select className="form-input" value={form.relationship2} onChange={e => upd({ relationship2: e.target.value })}>{RELATIONSHIPS.map(r => <option key={r}>{r}</option>)}</select></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Phone number</label>
                    <input className="form-input" placeholder="optional" value={form.phone2} onChange={e => upd({ phone2: e.target.value.replace(/\D/g, '').slice(0, 11) })} /></div>
                  <div className="form-group"><label className="form-label">Email address</label>
                    <input className="form-input" placeholder="optional" value={form.email2} onChange={e => upd({ email2: e.target.value })} /></div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => { setShowSecond(false); upd({ guardian2: '', phone2: '', email2: '' }); }} style={{ color: 'var(--coral)' }}>Remove second guardian</button>
              </>
            )}

          <div className="section-label" style={{ marginTop: 16 }}>Home address</div>
          <div className="form-group">
            <input className="form-input" placeholder="e.g. 14 Admiralty Way, Lekki Phase 1, Lagos" value={form.address} onChange={e => upd({ address: e.target.value })} />
          </div>

          <div className="section-label" style={{ marginTop: 16 }}>Payment plan (optional)</div>
          <div className="form-group">
            <select className="form-input" value={form.planId} onChange={e => upd({ planId: e.target.value })}>
              <option value="">Assign later</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="info-box" style={{ marginBottom: 16 }}>
            Review before saving. The parent links this child in the mobile app, where their KYC-verified wallet handles payment.
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', marginBottom: 14 }}>
            {[
              ['Full name', fullName],
              ['Class', form.cls],
              ['Date of birth', form.dob || '—'],
              ['Student type', form.boarding ? 'Boarding' : 'Day student'],
              ['Primary contact', `${form.guardian} (${form.relationship})`],
              ['Phone', form.phone],
              ['Email', form.email || '—'],
              ...(form.guardian2 ? [['Second contact', `${form.guardian2} (${form.relationship2})`], ['Second phone', form.phone2 || '—']] : []),
              ['Address', form.address || '—'],
              ['Payment plan', plans.find(p => p.id === form.planId)?.name || 'None — assign later'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #f3f4f6', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)', fontWeight: 500 }}>{k}</span>
                <span style={{ fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ background: 'var(--forest-light)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--forest-mid)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Auto-generated on save</div>
            {[['Student ID', previewId], ['Parent app', 'Parent links this child to pay'], ['Settlement', 'Direct to school account']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: 'var(--forest-mid)' }}>{k}</span><span style={{ fontWeight: 700, fontFamily: 'monospace' }}>{v}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
interface StudentsProps {
  fees: Fee[];
  students: Student[];
  addStudent: (p: any) => void;
  discounts: DiscountMap;
  plans: any[];
  levies: Levy[];
  services: Service[];
  enrolments: Enrolments;
  billFor: (s: Student, term?: string) => Bill;
  onImport: (...a: any[]) => void;
  onPromote: (...a: any[]) => void;
  setLifecycle?: (id: string, l: any) => void;
  onWithdraw?: (...a: any[]) => void;
  role: string;
  canEdit?: boolean;
  simulatePayment: (invId: string, amount?: number) => void;
  onSendReminder?: (s: Student) => void;
  invoices: Invoice[];
  invoiceBranding?: any;
}
export default function StudentsPage({ fees, students, addStudent, discounts, plans, levies, services, enrolments, billFor, onImport, onPromote, setLifecycle, onWithdraw, role, canEdit, simulatePayment, onSendReminder, invoices, invoiceBranding }: StudentsProps) {
  const [search, setSearch]         = useState('');
  const [filterCls, setFilterCls]   = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [selected, setSelected]     = useState<any>(null);
  const [showAdd, setShowAdd]       = useState(false);
  const [withdrawing, setWithdrawing] = useState<any>(null);
  const [menuFor, setMenuFor]       = useState<any>(null);

  // Enrich each student with computed bill + status — sourced from the ledger
  const enriched = useMemo(() => students.map(s => {
    const bill    = billFor(s);
    const balance = bill.total - s.paid;
    const status  = s.paid >= bill.total ? 'paid' : s.paid > 0 ? 'partial' : 'unpaid';
    const lifecycle = s.lifecycle || 'active';
    return { ...s, bill, balance, status, lifecycle, totalDue: bill.total };
  }), [students, billFor]);

  const filtered = enriched.filter(s => {
    const archived = s.lifecycle === 'withdrawn' || s.lifecycle === 'graduated';
    if (archived && !showArchived) return false;
    const mS  = s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase());
    const mC  = filterCls === 'all' || s.cls === filterCls;
    const mSt = filterStatus === 'all' || s.status === filterStatus;
    return mS && mC && mSt;
  });

  const pg = usePagination(filtered, 25, `${search}|${filterCls}|${filterStatus}|${showArchived}`);

  function handleAdd(formData) {
    addStudent(formData);
    setShowAdd(false);
  }

  const selectedEnriched = selected ? enriched.find(s => s.id === selected.id) : null;

  return (
    <>
      {!canEdit && <ReadOnlyNotice message="You have view-only access to students. Enrolment changes are made by the Owner or Bursar." />}
      <div className="stats-row">
        <div className="stat"><div className="stat-label">Total enrolled</div><div className="stat-val">{students.length}</div></div>
        <div className="stat"><div className="stat-label">Fully settled</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{enriched.filter(s => s.status === 'paid').length}</div></div>
        <div className="stat"><div className="stat-label">Partial payment</div><div className="stat-val" style={{ color: 'var(--amber)' }}>{enriched.filter(s => s.status === 'partial').length}</div></div>
        <div className="stat"><div className="stat-label">No payment yet</div><div className="stat-val" style={{ color: 'var(--coral)' }}>{enriched.filter(s => s.status === 'unpaid').length}</div></div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">All students</span>
          <div style={{ display: 'flex', gap: 8 }}>
            {canEdit && onPromote && <button className="btn btn-outline btn-sm" onClick={onPromote}><Icon name="student" size={14} /> Promote students</button>}
            {canEdit && onImport && <button className="btn btn-outline btn-sm" onClick={onImport}>⬆ Import students</button>}
            {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add student</button>}
          </div>
        </div>
        <div className="filter-bar">
          <input className="search-input" placeholder="Search name or ID…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-input" style={{ width: 130 }} value={filterCls} onChange={e => setFilterCls(e.target.value)}>
            <option value="all">All classes</option>
            {CLASSES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="form-input" style={{ width: 140 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} style={{ accentColor: 'var(--forest-mid)' }} />
            Show archived
          </label>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Class</th>
                <th>Parent app</th>
                <th>Total due</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pg.pageItems.map(s => {
                const archived = s.lifecycle === 'withdrawn' || s.lifecycle === 'graduated';
                return (
                <tr key={s.id} style={{ opacity: archived ? 0.6 : 1 }}>
                  <td style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {s.name}
                      {s.lifecycle === 'withdrawn' && <span className="badge badge-coral" style={{ fontSize: 10 }}>Withdrawn</span>}
                      {s.lifecycle === 'graduated' && <span className="badge badge-purple" style={{ fontSize: 10 }}>Graduated</span>}
                      {s.lifecycle === 'suspended' && <span className="badge badge-amber" style={{ fontSize: 10 }}>Suspended</span>}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.id}</div>
                  </td>
                  <td style={{ textAlign: 'left' }}>{s.cls}</td>
                  <td>
                    {s.parentLinked
                      ? <span className="badge badge-green">Linked</span>
                      : <span className="badge badge-gray">Not linked</span>}
                  </td>
                  <td style={{ fontWeight: 500 }}>{fmt(s.totalDue)}</td>
                  <td style={{ color: 'var(--forest-mid)', fontWeight: 500 }}>{fmt(s.paid)}</td>
                  <td style={{ color: s.balance > 0 ? 'var(--coral)' : 'var(--forest-mid)', fontWeight: 600 }}>
                    {fmt(Math.max(0, s.balance))}
                  </td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', position: 'relative' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setSelected(s)}>View</button>
                      {canEdit && !archived && (setLifecycle || onWithdraw) && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setMenuFor(menuFor === s.id ? null : s.id)}>⋯</button>
                      )}
                      {canEdit && s.lifecycle === 'suspended' && setLifecycle && (
                        <button className="btn btn-outline btn-sm" onClick={() => setLifecycle(s.id, 'active')}>Reinstate</button>
                      )}
                      {menuFor === s.id && (
                        <>
                          <div onClick={() => setMenuFor(null)} style={{ position: 'fixed', inset: 0, zIndex: 50 }} />
                          <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 4px)', background: '#fff', border: '1px solid var(--border)', borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,0.12)', zIndex: 51, minWidth: 150, overflow: 'hidden' }}>
                            {onWithdraw && <button onClick={() => { setWithdrawing(s); setMenuFor(null); }} style={rowMenuItem}>Withdraw (pro-rata)</button>}
                            {setLifecycle && <button onClick={() => { setLifecycle(s.id, 'suspended'); setMenuFor(null); }} style={rowMenuItem}>Suspend</button>}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState icon="search" message="No students match your filters." />}
          <PaginationBar {...pg} onPage={pg.go} unit="students" />
        </div>
      </div>

      {selectedEnriched && (() => {
        const plan = plans.find(p => p.id === selectedEnriched.planId);
        const inv = (invoices || []).find(i => i.studentId === selectedEnriched.id && i.status !== 'paid');
        return (
          <BillPreviewModal
            student={selectedEnriched}
            bill={selectedEnriched.bill}
            plan={plan}
            levies={levies}
            role={role}
            config={invoiceBranding}
            onRecordPayment={inv && simulatePayment ? () => { simulatePayment(inv.id); setSelected(null); } : null}
            onSendReminder={onSendReminder ? () => onSendReminder(selectedEnriched) : null}
            onClose={() => setSelected(null)}
          />
        );
      })()}

      {withdrawing && (
        <WithdrawModal
          student={withdrawing}
          fullBill={billFor(withdrawing).total}
          paid={withdrawing.paid}
          onConfirm={({ weeksAttended }) => { onWithdraw?.(withdrawing, weeksAttended); setWithdrawing(null); }}
          onClose={() => setWithdrawing(null)}
        />
      )}

      {showAdd && (
        <AddStudentModal
          students={students}
          plans={plans}
          onSave={handleAdd}
          onClose={() => setShowAdd(false)}
        />
      )}
    </>
  );
}

const rowMenuItem = {
  display: 'block', width: '100%', textAlign: 'left', padding: '9px 14px',
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--ink)',
} as const;
