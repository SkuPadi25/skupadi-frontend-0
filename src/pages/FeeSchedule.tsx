import { useState } from 'react';
import { CLASSES, CAT_META } from '../constants';
import { classesFor } from '../utils/formatting';
import { fmt } from '../utils/formatting';
import { Modal, Toggle, EmptyState, ReadOnlyNotice } from '../components/ui/index';

// ── Fee modal (add / edit) ────────────────────────────────────────────────
const EMPTY = {
  name: '', category: 'Tuition', termly: true, applicableTo: 'all',
  amounts:      { 'JSS 1': '', 'JSS 2': '', 'JSS 3': '', 'SS 1': '', 'SS 2': '', 'SS 3': '' },
  boardingExtra:{ 'JSS 1': '', 'JSS 2': '', 'JSS 3': '', 'SS 1': '', 'SS 2': '', 'SS 3': '' },
  _showBoarding: false,
};

function FeeModal({ initial, onSave, onClose }: any) {
  const [f, setF] = useState(initial
    ? { ...initial, amounts: { ...initial.amounts }, boardingExtra: { ...(initial.boardingExtra || {}) }, _showBoarding: Object.values<any>(initial.boardingExtra || {}).some(v => v > 0) }
    : { ...EMPTY, amounts: { ...EMPTY.amounts }, boardingExtra: { ...EMPTY.boardingExtra } });

  const active = classesFor(f);
  const valid  = f.name.trim();

  function save() {
    const amounts = {}, boardingExtra = {};
    active.forEach(c => {
      amounts[c]       = Number(f.amounts[c]) || 0;
      boardingExtra[c] = Number(f.boardingExtra[c]) || 0;
    });
    onSave({ ...f, amounts, boardingExtra });
  }

  return (
    <Modal title={initial ? 'Edit fee item' : 'Add fee item'} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!valid} onClick={save}>
          {initial ? 'Save changes' : 'Add fee item'}
        </button>
      </>
    }>
      <div className="section-label">Basic details</div>
      <div className="form-group">
        <label className="form-label">Fee name</label>
        <input className="form-input" placeholder="e.g. Tuition fee" value={f.name} onChange={e => setF(p => ({ ...p, name: e.target.value }))} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-input" value={f.category} onChange={e => setF(p => ({ ...p, category: e.target.value }))}>
            {Object.keys(CAT_META).map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Frequency</label>
          <select className="form-input" value={f.termly ? 'termly' : 'once'} onChange={e => setF(p => ({ ...p, termly: e.target.value === 'termly' }))}>
            <option value="termly">Every term</option>
            <option value="once">One-time this term</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Applies to</label>
        <select className="form-input" value={f.applicableTo} onChange={e => setF(p => ({ ...p, applicableTo: e.target.value }))}>
          <option value="all">All classes</option>
          <option value="JSS">JSS only</option>
          <option value="SS">SS only</option>
          {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="section-label">Amount per class (₦)</div>
      <div className="class-grid">
        {active.map(cls => (
          <div key={cls}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--forest-mid)', marginBottom: 4 }}>{cls}</div>
            <div className="naira-wrap">
              <span className="naira-pre">₦</span>
              <input className="form-input naira-i" placeholder="0"
                value={f.amounts[cls] || ''}
                onChange={e => setF(p => ({ ...p, amounts: { ...p.amounts, [cls]: e.target.value.replace(/\D/g, '') } }))} />
            </div>
          </div>
        ))}
      </div>

      <Toggle
        checked={f._showBoarding || false}
        onChange={v => setF(p => ({ ...p, _showBoarding: v }))}
        label="Add boarding supplement"
      />

      {f._showBoarding && (
        <>
          <div className="section-label" style={{ marginTop: 8 }}>Boarding supplement per class (₦)</div>
          <div className="class-grid">
            {active.map(cls => (
              <div key={cls}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--forest-mid)', marginBottom: 4 }}>{cls}</div>
                <div className="naira-wrap">
                  <span className="naira-pre">₦</span>
                  <input className="form-input naira-i" placeholder="0"
                    value={f.boardingExtra[cls] || ''}
                    onChange={e => setF(p => ({ ...p, boardingExtra: { ...p.boardingExtra, [cls]: e.target.value.replace(/\D/g, '') } }))} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function FeeSchedulePage({ fees, addFee, updateFee, deleteFee, canEdit = true }: any) {
  const [tab, setTab]             = useState('items');
  const [modal, setModal]         = useState<any>(null);   // null | 'add' | fee obj
  const [delConfirm, setDelConfirm] = useState<any>(null);
  const [showBoarding, setShowBoarding] = useState(false);

  function save(data) {
    if (modal === 'add') addFee(data);
    else updateFee(modal.id, data);
    setModal(null);
  }

  const ss3Max = fees
    .filter(f => classesFor(f).includes('SS 3'))
    .reduce((s, f) => s + (f.amounts['SS 3'] || 0) + (f.boardingExtra['SS 3'] || 0), 0);

  return (
    <>
      {!canEdit && <ReadOnlyNotice message="You have view-only access to the fee schedule. Fees are set by the Owner or Bursar." />}
      <div className="stats-row-3">
        <div className="stat"><div className="stat-label">Fee items</div><div className="stat-val">{fees.length}</div><div className="stat-sub">{fees.filter(f => f.termly).length} recurring · {fees.filter(f => !f.termly).length} one-time</div></div>
        <div className="stat"><div className="stat-label">Categories</div><div className="stat-val">{[...new Set(fees.map(f => f.category))].length}</div><div className="stat-sub">of 4 available</div></div>
        <div className="stat"><div className="stat-label">Max bill — SS 3 boarding</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{fmt(ss3Max)}</div><div className="stat-sub">Highest total this term</div></div>
      </div>

      <div className="card">
        <div className="tabs">
          <div className={`tab ${tab === 'items' ? 'active' : ''}`} onClick={() => setTab('items')}>Fee items</div>
          <div className={`tab ${tab === 'breakdown' ? 'active' : ''}`} onClick={() => setTab('breakdown')}>Class breakdown</div>
        </div>

        {tab === 'items' && (
          <>
            <div className="card-header">
              <div>
                <div className="card-title">Third term 2024/2025</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Changes apply to all new bills this term</div>
              </div>
              {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setModal('add')}>+ Add fee item</button>}
            </div>

            {fees.length === 0 && <EmptyState icon="clipboard" message="No fee items yet." />}

            {fees.map(fee => {
              const cm = CAT_META[fee.category] || CAT_META.Other;
              return (
                <div key={fee.id} className="fee-row">
                  <div className="fee-dot" style={{ background: cm.dot }} />
                  <div className="fee-info">
                    <div className="fee-name">
                      {fee.name}
                      <span className={`badge ${cm.badge}`}>{fee.category}</span>
                      <span className="badge badge-gray">{fee.termly ? 'Per term' : 'One-time'}</span>
                      {fee.applicableTo !== 'all' && <span className="badge badge-amber">{fee.applicableTo} only</span>}
                    </div>
                    <div className="fee-amounts">
                      {classesFor(fee).map(cls => (
                        <div key={cls} className="class-chip">
                          {cls}: {fmt(fee.amounts[cls] || 0)}
                          {(fee.boardingExtra[cls] > 0) && <span style={{ opacity: .7 }}> +{fmt(fee.boardingExtra[cls])} boarding</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="fee-actions">
                    {canEdit && <button className="btn btn-outline btn-sm" onClick={() => setModal(fee)}>Edit</button>}
                    {canEdit && <button className="btn btn-danger btn-sm" onClick={() => setDelConfirm(fee)}>Remove</button>}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {tab === 'breakdown' && (
          <>
            <div className="card-header">
              <span className="card-title">Per-class breakdown</span>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <label className="tgl">
                  <input type="checkbox" checked={showBoarding} onChange={e => setShowBoarding(e.target.checked)} />
                  <div className="tgl-track" /><div className="tgl-thumb" />
                </label>
                Show boarding totals
              </label>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Fee item</th>{CLASSES.map(c => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>
                  {fees.map(fee => (
                    <tr key={fee.id}>
                      <td style={{ textAlign: 'left', fontWeight: 500 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: CAT_META[fee.category]?.dot || '#888', display: 'inline-block', flexShrink: 0 }} />
                          {fee.name}
                        </span>
                      </td>
                      {CLASSES.map(cls => {
                        const ok   = classesFor(fee).includes(cls);
                        if (!ok) return <td key={cls} style={{ color: 'var(--muted)' }}>—</td>;
                        const base  = fee.amounts[cls] || 0;
                        const extra = fee.boardingExtra[cls] || 0;
                        return (
                          <td key={cls}>
                            <div>{fmt(base)}</div>
                            {showBoarding && extra > 0 && <div style={{ fontSize: 11, color: 'var(--forest-mid)' }}>+{fmt(extra)}</div>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="total-row">
                    <td>Total {showBoarding ? '(boarding)' : '(day)'}</td>
                    {CLASSES.map(cls => {
                      const t = fees.filter(f => classesFor(f).includes(cls))
                        .reduce((s, f) => s + (f.amounts[cls] || 0) + (showBoarding ? f.boardingExtra[cls] || 0 : 0), 0);
                      return <td key={cls}>{fmt(t)}</td>;
                    })}
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      {(modal === 'add' || (modal && modal.id)) && (
        <FeeModal initial={modal === 'add' ? null : modal} onSave={save} onClose={() => setModal(null)} />
      )}
      {delConfirm && (
        <Modal title="Remove fee item" onClose={() => setDelConfirm(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setDelConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => { deleteFee(delConfirm.id); setDelConfirm(null); }}>Remove</button>
          </>
        }>
          <div className="warn-box">Removing "<strong>{delConfirm?.name}</strong>" will recalculate all student bills for this term.</div>
        </Modal>
      )}
    </>
  );
}
