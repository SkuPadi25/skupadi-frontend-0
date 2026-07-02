import { useState, useMemo } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { CLASSES, BANK_NAME, TERM_LABEL } from '../constants';
import { Modal, EmptyState, ReadOnlyNotice, usePagination, PaginationBar } from '../components/ui/index';
import { INVOICE_TYPES } from '../hooks/useInvoices';

// Invoice-type badge styling (neutral/categorical — not a status)
const TYPE_BADGE = {
  essential: { label: 'Essential', cls: 'badge-sky' },
  services:  { label: 'Services',  cls: 'badge-purple' },
  levy:      { label: 'Charge',    cls: 'badge-amber' },
};
function TypeBadge({ type }: any) {
  const t = TYPE_BADGE[type || 'essential'] || TYPE_BADGE.essential;
  return <span className={`badge ${t.cls}`} style={{ fontSize: 10 }}>{t.label}</span>;
}

// ── Status badge for invoices ────────────────────────────────────────────────
const INV_STATUS = {
  draft:  { label: 'Draft',  cls: 'badge-gray' },
  sent:   { label: 'Sent',   cls: 'badge-sky' },
  viewed: { label: 'Viewed', cls: 'badge-purple' },
  paid:   { label: 'Paid',   cls: 'badge-green' },
  partial:{ label: 'Partial',cls: 'badge-amber' },
};
function InvStatus({ inv }: any) {
  const eff = inv.amountPaid > 0 && inv.status !== 'paid' ? 'partial' : inv.status;
  const m = INV_STATUS[eff] || INV_STATUS.draft;
  return <span className={`badge ${m.cls}`}>{m.label}</span>;
}

// ── Invoice detail modal ─────────────────────────────────────────────────────
function InvoiceModal({ inv, onSend, onView, onPay, onClose, canEdit = true }: any) {
  const balance = inv.totalDue - inv.amountPaid;
  return (
    <Modal wide title={`Invoice ${inv.id}`} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Close</button>
        {canEdit && inv.status === 'draft' && <button className="btn btn-primary" onClick={() => onSend(inv.id)}>Send invoice</button>}
        {canEdit && inv.status === 'sent'  && <button className="btn btn-outline" onClick={() => onView(inv.id)}>Simulate parent view</button>}
        {canEdit && inv.status !== 'paid'  && <button className="btn btn-primary" onClick={() => onPay(inv.id)}>Simulate payment</button>}
      </>
    }>
      {/* Header band */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, paddingBottom: 14, borderBottom: '2px solid var(--forest)' }}>
        <div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 16, color: 'var(--forest)' }}>Greenfield College International</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Lekki Phase 1, Lagos · MoE/LA/2019/0421</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{inv.id}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{TERM_LABEL}</div>
          <InvStatus inv={inv} />
        </div>
      </div>

      {/* Bill-to */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {[
          ['Student', `${inv.studentName} · ${inv.cls}`],
          ['Guardian', inv.guardian || '—'],
          ['Issue date', fmtDate(inv.createdAt)],
          ['Due date', fmtDate(inv.dueDate)],
        ].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500 }}>{k}</div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Line items (the frozen snapshot) */}
      <div className="section-label">Invoice items (snapshot)</div>
      {inv.lines.map((l, i) => (
        <div key={'f' + i} className="bill-line"><span>{l.label}</span><span style={{ fontWeight: 500 }}>{fmt(l.base)}</span></div>
      ))}
      {inv.adjs.map((a, i) => (
        <div key={'a' + i} className="bill-line" style={{ color: 'var(--coral)' }}><span style={{ paddingLeft: 12 }}>− {a.label}</span><span>({fmt(a.deduction)})</span></div>
      ))}
      {inv.levyLines.map((l, i) => (
        <div key={'l' + i} className="bill-line" style={{ color: 'var(--amber)' }}><span style={{ paddingLeft: 12 }}>+ {l.label}</span><span>{fmt(l.amount)}</span></div>
      ))}
      {inv.serviceLines.map((l, i) => (
        <div key={'s' + i} className="bill-line" style={{ color: 'var(--sky)' }}><span style={{ paddingLeft: 12 }}>+ {l.label}</span><span>{fmt(l.amount)}</span></div>
      ))}
      <div className="bill-line total"><span>Total due</span><span style={{ color: 'var(--forest-mid)' }}>{fmt(inv.totalDue)}</span></div>

      {/* Payment status */}
      <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        {[
          { label: 'Total due', value: fmt(inv.totalDue), bg: 'var(--forest-light)', color: 'var(--forest)' },
          { label: 'Paid', value: fmt(inv.amountPaid), bg: 'var(--sky-light)', color: 'var(--sky)' },
          { label: 'Balance', value: fmt(Math.max(0, balance)), bg: balance > 0 ? 'var(--coral-light)' : 'var(--forest-light)', color: balance > 0 ? 'var(--coral)' : 'var(--forest-mid)' },
        ].map(({ label, value, bg, color }) => (
          <div key={label} style={{ background: bg, borderRadius: 8, padding: '10px 14px', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color, fontWeight: 500 }}>{label}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Payment instruction (locked structure) — parents pay via the app */}
      <div style={{ marginTop: 14, background: 'linear-gradient(135deg, var(--forest) 0%, var(--forest-mid) 100%)', borderRadius: 8, padding: 14, color: '#fff' }}>
        <div style={{ fontSize: 10, opacity: .6, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 3 }}>How to pay</div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, fontWeight: 700 }}>Open this invoice in the SkuPadi app</div>
        <div style={{ fontSize: 11, opacity: .75, marginTop: 4 }}>Pay securely from your wallet · or scan the QR code to pay</div>
      </div>

      {/* State timeline */}
      <div style={{ marginTop: 14, display: 'flex', gap: 6, fontSize: 11 }}>
        {[['Draft', inv.createdAt], ['Sent', inv.sentAt], ['Viewed', inv.viewedAt], ['Paid', inv.paidAt]].map(([k, ts]) => (
          <div key={k} style={{ flex: 1, textAlign: 'center', padding: '6px 4px', borderRadius: 6, background: ts ? 'var(--forest-light)' : 'var(--bg)', color: ts ? 'var(--forest-mid)' : 'var(--muted)', fontWeight: ts ? 600 : 400 }}>
            <div>{k}</div>
            <div style={{ fontSize: 10 }}>{ts ? fmtDate(ts) : '—'}</div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── CREATE INVOICE sub-module ────────────────────────────────────────────────
function CreateInvoice({ students, billFor, invoiceFor, generateDrafts, generateAndSend }: any) {
  const [search, setSearch] = useState('');
  const [filterCls, setFilterCls] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selected, setSelected] = useState(() => new Set());
  const [dueDate, setDueDate] = useState('2025-04-28');
  const [toast, setToast] = useState<any>(null);

  const rows = useMemo(() => students.map(s => {
    const bill = billFor(s);
    const existing = invoiceFor(s.id);
    return { ...s, totalDue: bill.total, invStatus: existing ? existing.status : 'none' };
  }), [students, billFor, invoiceFor]);

  const filtered = rows.filter(s => {
    const mS = s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase());
    const mC = filterCls === 'all' || s.cls === filterCls;
    const mSt = filterStatus === 'all'
      || (filterStatus === 'uninvoiced' && s.invStatus === 'none')
      || (filterStatus === s.invStatus);
    return mS && mC && mSt;
  });

  const selectableIds = filtered.filter(s => s.invStatus === 'none').map(s => s.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every(id => selected.has(id));

  function toggle(id) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function toggleAll() {
    setSelected(prev => {
      if (allSelected) { const n = new Set(prev); selectableIds.forEach(id => n.delete(id)); return n; }
      return new Set([...prev, ...selectableIds]);
    });
  }

  const selectedRows = rows.filter(s => selected.has(s.id));
  const selectedTotal = selectedRows.reduce((sum, s) => sum + s.totalDue, 0);
  const previewStudent = selectedRows[0];

  function flash(msg) { setToast(msg); setTimeout(() => setToast(null), 2600); }

  function doDrafts() {
    const ids = [...selected];
    if (!ids.length) return;
    const created = generateDrafts(ids, { dueDate });
    setSelected(new Set());
    flash(`${created.length} draft invoice${created.length !== 1 ? 's' : ''} generated`);
  }
  function doSend() {
    const ids = [...selected];
    if (!ids.length) return;
    generateAndSend(ids, { dueDate });
    setSelected(new Set());
    flash(`${ids.length} invoice${ids.length !== 1 ? 's' : ''} generated & sent`);
  }

  return (
    <div className="two-col" style={{ alignItems: 'start' }}>
      {/* Left: student selection */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Select students</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Generate invoices for the current term</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" onClick={toggleAll}>{allSelected ? 'Clear' : 'Select all'}</button>
          </div>
        </div>

        <div className="filter-bar">
          <input className="search-input" placeholder="Search student or ID…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-input" style={{ width: 120 }} value={filterCls} onChange={e => setFilterCls(e.target.value)}>
            <option value="all">All classes</option>
            {CLASSES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="form-input" style={{ width: 150 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="uninvoiced">Not invoiced</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {/* Bulk action bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 18px', background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}><strong style={{ color: 'var(--ink)' }}>{selected.size}</strong> selected · {fmt(selectedTotal)}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" disabled={!selected.size} onClick={doDrafts}>Generate drafts</button>
            <button className="btn btn-primary btn-sm" disabled={!selected.size} onClick={doSend}>Generate &amp; send</button>
          </div>
        </div>

        <div className="table-wrap" style={{ maxHeight: 460, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: 36 }}></th>
                <th>Student</th>
                <th>Class</th>
                <th>Total due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => {
                const disabled = s.invStatus !== 'none';
                return (
                  <tr key={s.id} style={{ opacity: disabled ? 0.55 : 1 }}>
                    <td>
                      <input type="checkbox" style={{ accentColor: 'var(--forest-mid)', width: 15, height: 15 }}
                        disabled={disabled} checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
                    </td>
                    <td style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 500 }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.id}</div>
                    </td>
                    <td style={{ textAlign: 'left' }}>{s.cls}</td>
                    <td style={{ fontWeight: 500 }}>{fmt(s.totalDue)}</td>
                    <td>{s.invStatus === 'none' ? <span className="badge badge-gray">Not invoiced</span> : <span className={`badge ${INV_STATUS[s.invStatus]?.cls || 'badge-gray'}`}>{INV_STATUS[s.invStatus]?.label}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState icon="search" message="No students match." />}
        </div>
      </div>

      {/* Right: settings + live preview */}
      <div>
        <div className="card">
          <div className="card-header"><span className="card-title">Invoice settings</span></div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Term</label>
              <input className="form-input" value={TERM_LABEL} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Due date</label>
              <input className="form-input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
            <label className="form-label" style={{ marginTop: 4 }}>Delivery channels</label>
            {['WhatsApp (guardian phone)', 'SMS fallback', 'Parent portal'].map((ch, i) => (
              <label key={ch} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: '4px 0', cursor: 'pointer' }}>
                <input type="checkbox" defaultChecked={i < 2 || i === 2} style={{ accentColor: 'var(--forest-mid)' }} /> {ch}
              </label>
            ))}
            <div style={{ marginTop: 12, padding: '12px 14px', background: 'var(--forest-light)', borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500 }}>Selected</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{selected.size} student{selected.size !== 1 ? 's' : ''}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500, marginTop: 6 }}>Total invoiceable</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--forest-mid)' }}>{fmt(selectedTotal)}</div>
            </div>
          </div>
        </div>

        {/* Live preview */}
        <div className="card">
          <div className="card-header"><span className="card-title">Live preview</span>{previewStudent && <span className="badge badge-sky">{previewStudent.name}</span>}</div>
          <div className="card-body">
            {!previewStudent ? (
              <EmptyState icon="doc" message="Select a student to preview their invoice" />
            ) : (() => {
              const bill = billFor(previewStudent);
              return (
                <>
                  {bill.lines.map((l, i) => <div key={i} className="bill-line"><span>{l.label}</span><span>{fmt(l.base)}</span></div>)}
                  {bill.adjs.map((a, i) => <div key={'a' + i} className="bill-line" style={{ color: 'var(--coral)' }}><span style={{ paddingLeft: 10 }}>− {a.label}</span><span>({fmt(a.deduction)})</span></div>)}
                  {bill.levyLines.map((l, i) => <div key={'l' + i} className="bill-line" style={{ color: 'var(--amber)' }}><span style={{ paddingLeft: 10 }}>+ {l.label}</span><span>{fmt(l.amount)}</span></div>)}
                  {bill.serviceLines.map((l, i) => <div key={'s' + i} className="bill-line" style={{ color: 'var(--sky)' }}><span style={{ paddingLeft: 10 }}>+ {l.label}</span><span>{fmt(l.amount)}</span></div>)}
                  <div className="bill-line total"><span>Total due</span><span style={{ color: 'var(--forest-mid)' }}>{fmt(bill.total)}</span></div>
                  <div style={{ marginTop: 10, fontSize: 11, color: 'var(--muted)', textAlign: 'center' }}>Payable in the SkuPadi app</div>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 300 }}>
          ✓ {toast}
        </div>
      )}
    </div>
  );
}

// ── ALL INVOICES sub-module ──────────────────────────────────────────────────
function AllInvoices({ invoices, sendInvoice, sendAllDrafts, markViewed, simulatePayment, voidInvoice, canEdit = true }: any) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [open, setOpen] = useState<any>(null);

  const filtered = invoices.filter(iv => {
    const mS = iv.studentName.toLowerCase().includes(search.toLowerCase()) || iv.id.toLowerCase().includes(search.toLowerCase());
    const eff = iv.amountPaid > 0 && iv.status !== 'paid' ? 'partial' : iv.status;
    const mSt = filterStatus === 'all' || filterStatus === eff;
    const mT = filterType === 'all' || (iv.type || 'essential') === filterType;
    return mS && mSt && mT;
  });

  const draftCount = invoices.filter(i => i.status === 'draft').length;
  const pg = usePagination(filtered, 25, `${search}|${filterStatus}|${filterType}`);
  const openInv = open ? invoices.find(i => i.id === open) : null;

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">All invoices</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{invoices.length} this term</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {canEdit && <button className="btn btn-outline btn-sm" disabled={!draftCount} onClick={sendAllDrafts}>Send all drafts ({draftCount})</button>}
          </div>
        </div>
        <div className="filter-bar">
          <input className="search-input" placeholder="Search invoice or student…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-input" style={{ width: 150 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="viewed">Viewed</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
          <select className="form-input" style={{ width: 150 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="all">All types</option>
            <option value="essential">Essential fees</option>
            <option value="services">Services</option>
            <option value="levy">Extra charges</option>
          </select>
        </div>

        {invoices.length === 0 ? (
          <EmptyState icon="doc" message="No invoices yet. Create some from the Create Invoice tab." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Type</th>
                  <th>Student</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pg.pageItems.map(iv => (
                  <tr key={iv.id}>
                    <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 12 }}>{iv.id}</td>
                    <td><TypeBadge type={iv.type} /></td>
                    <td style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 500 }}>{iv.studentName}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{iv.cls}</div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{fmt(iv.totalDue)}</td>
                    <td style={{ color: 'var(--forest-mid)' }}>{fmt(iv.amountPaid)}</td>
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(iv.dueDate)}</td>
                    <td><InvStatus inv={iv} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => setOpen(iv.id)}>Open</button>
                        {canEdit && iv.status === 'draft' && <button className="btn btn-primary btn-sm" onClick={() => sendInvoice(iv.id)}>Send</button>}
                        {canEdit && iv.status !== 'paid' && iv.status !== 'draft' && <button className="btn btn-primary btn-sm" onClick={() => simulatePayment(iv.id)}>Mark paid</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 0 && <PaginationBar {...pg} onPage={pg.go} unit="invoices" />}
      </div>

      {openInv && (
        <InvoiceModal
          inv={openInv}
          canEdit={canEdit}
          onSend={(id) => { sendInvoice(id); }}
          onView={(id) => { markViewed(id); }}
          onPay={(id) => { simulatePayment(id); }}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

// ── PAGE ─────────────────────────────────────────────────────────────────────
// ── By-student grouped view ──────────────────────────────────────────────────
function ByStudent({ invoices, students, sendInvoice, simulatePayment, markViewed, canEdit = true }: any) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<any>(null);

  // Group invoices by student
  const groups = useMemo(() => {
    const byStudent = {};
    invoices.forEach(iv => {
      (byStudent[iv.studentId] ||= { studentId: iv.studentId, name: iv.studentName, cls: iv.cls, guardian: iv.guardian, invs: [] }).invs.push(iv);
    });
    // order each student's invoices: essential, services, then levies
    const order = { essential: 0, services: 1, levy: 2 };
    Object.values<any>(byStudent).forEach(g => g.invs.sort((a, b) => (order[a.type || 'essential'] - order[b.type || 'essential'])));
    return Object.values<any>(byStudent).sort((a, b) => a.name.localeCompare(b.name));
  }, [invoices]);

  const filtered = groups.filter(g =>
    !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.cls.toLowerCase().includes(search.toLowerCase())
  );

  const openInv = open ? invoices.find(i => i.id === open) : null;

  function typeChipTone(iv) {
    const eff = iv.amountPaid > 0 && iv.status !== 'paid' ? 'partial' : iv.status;
    if (eff === 'paid') return { bg: 'var(--green-light)', fg: 'var(--green)', dot: 'var(--green)' };
    if (eff === 'partial') return { bg: 'var(--amber-light)', fg: '#92610a', dot: 'var(--amber)' };
    if (eff === 'draft') return { bg: 'var(--bg)', fg: 'var(--muted)', dot: 'var(--muted)' };
    return { bg: 'var(--sky-light)', fg: 'var(--sky)', dot: 'var(--sky)' }; // sent/viewed
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Invoices by student</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Each student’s full set of invoices — essential, services and extra charges — at a glance</div>
          </div>
        </div>
        <div className="filter-bar">
          <input className="search-input" placeholder="Search student or class…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="search" message="No students match." />
        ) : (
          <div style={{ padding: '4px 0' }}>
            {filtered.map(g => {
              const totalDue = g.invs.reduce((s, i) => s + i.totalDue, 0);
              const totalPaid = g.invs.reduce((s, i) => s + i.amountPaid, 0);
              const outstanding = Math.max(0, totalDue - totalPaid);
              const allPaid = outstanding === 0 && g.invs.length > 0;
              return (
                <div key={g.studentId} style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 180 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{g.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{g.cls} · {g.guardian}</div>
                    </div>
                    <div style={{ flex: 1, display: 'flex', gap: 8, flexWrap: 'wrap', minWidth: 240 }}>
                      {g.invs.map(iv => {
                        const tone = typeChipTone(iv);
                        const t = (INVOICE_TYPES[iv.type || 'essential'] || INVOICE_TYPES.essential);
                        const label = iv.type === 'levy' ? iv.title : t.label;
                        return (
                          <button key={iv.id} onClick={() => setOpen(iv.id)} title={`${iv.id} · ${fmt(iv.totalDue)}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: tone.bg, cursor: 'pointer', fontSize: 12 }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: tone.dot, flexShrink: 0 }} />
                            <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{label}</span>
                            <span style={{ color: 'var(--muted)' }}>{fmt(iv.totalDue)}</span>
                            <span style={{ color: tone.fg, fontWeight: 600, textTransform: 'capitalize' }}>
                              {iv.amountPaid > 0 && iv.status !== 'paid' ? 'partial' : iv.status}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ textAlign: 'right', minWidth: 130 }}>
                      {allPaid
                        ? <span className="badge badge-green">All settled</span>
                        : <><div style={{ fontSize: 11, color: 'var(--muted)' }}>Outstanding</div><div style={{ fontWeight: 700, color: 'var(--coral)' }}>{fmt(outstanding)}</div></>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {openInv && (
        <InvoiceModal
          inv={openInv}
          canEdit={canEdit}
          onSend={(id) => { sendInvoice(id); setOpen(null); }}
          onView={(id) => markViewed(id)}
          onPay={(id) => { simulatePayment(id); setOpen(null); }}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

export default function InvoicesPage(props) {
  const canEdit = props.canEdit !== false;
  const [tab, setTab] = useState(canEdit ? 'create' : 'all');
  const { invoices } = props;

  const counts = {
    total: invoices.length,
    sent: invoices.filter(i => i.status === 'sent' || i.status === 'viewed').length,
    paid: invoices.filter(i => i.status === 'paid').length,
    outstanding: invoices.filter(i => i.status !== 'paid').reduce((s, i) => s + (i.totalDue - i.amountPaid), 0),
  };

  return (
    <>
      {!canEdit && <ReadOnlyNotice message="You have view-only access to invoices. Invoices are issued by the Owner or Bursar." />}
      <div className="stats-row">
        <div className="stat"><div className="stat-label">Invoices this term</div><div className="stat-val">{counts.total}</div></div>
        <div className="stat"><div className="stat-label">Sent / viewed</div><div className="stat-val" style={{ color: 'var(--sky)' }}>{counts.sent}</div></div>
        <div className="stat"><div className="stat-label">Paid</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{counts.paid}</div></div>
        <div className="stat"><div className="stat-label">Outstanding</div><div className="stat-val" style={{ color: 'var(--coral)' }}>{fmt(counts.outstanding)}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="tabs">
          {canEdit && <div className={`tab ${tab === 'create' ? 'active' : ''}`} onClick={() => setTab('create')}>Create invoice</div>}
          <div className={`tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>All invoices ({invoices.length})</div>
          <div className={`tab ${tab === 'student' ? 'active' : ''}`} onClick={() => setTab('student')}>By student</div>
        </div>
      </div>

      {tab === 'create' && canEdit && <CreateInvoice {...props} />}
      {tab === 'all' && <AllInvoices {...props} />}
      {tab === 'student' && <ByStudent {...props} />}
    </>
  );
}
