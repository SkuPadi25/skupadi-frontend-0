import { useState, useMemo } from 'react';
import { Modal } from './ui/index';
import Icon from './Icon';
import { CLASSES } from '../constants';
import { fmt } from '../utils/formatting';

/**
 * RosterAssignModal — the shared "select class → roster pulls up → tick affected"
 * assignment surface used by both Extra Charges (levies) and Services.
 *
 * Principles:
 *  - Class is a SELECTOR to narrow the roster, never the billed unit.
 *  - The result is a per-student set (assignedIds), not class-with-exceptions.
 *  - Current assignment state is shown (pre-ticked), so you adjust rather than
 *    start blank — assignment is ongoing across a term.
 *  - Select-all / none operate on the *currently visible* (filtered) roster.
 *
 * Props:
 *  - title, subtitle
 *  - students: full roster [{id,name,cls,boarding,guardian}]
 *  - initialAssigned: string[] of currently-assigned student IDs
 *  - amountLabel (optional): e.g. "₦8,500 each" shown as context
 *  - onConfirm(assignedIds), onClose
 */
export default function RosterAssignModal({ title, subtitle, students = [], initialAssigned = [], amountLabel, onConfirm, onClose }: any) {
  const [assigned, setAssigned] = useState(() => new Set(initialAssigned));
  const [clsFilter, setClsFilter] = useState('all');
  const [boardFilter, setBoardFilter] = useState('all');
  const [search, setSearch] = useState('');

  const hasBoarders = students.some(s => s.boarding);

  const visible = useMemo(() => students.filter(s =>
    (clsFilter === 'all' || s.cls === clsFilter) &&
    (boardFilter === 'all' || (boardFilter === 'boarding' ? s.boarding : !s.boarding)) &&
    (!search || s.name.toLowerCase().includes(search.toLowerCase()) || s.guardian?.toLowerCase().includes(search.toLowerCase()))
  ), [students, clsFilter, boardFilter, search]);

  const visibleIds = visible.map(s => s.id);
  const allVisibleAssigned = visibleIds.length > 0 && visibleIds.every(id => assigned.has(id));
  const someVisibleAssigned = visibleIds.some(id => assigned.has(id));

  function toggle(id) {
    setAssigned(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function selectAllVisible() {
    setAssigned(prev => { const n = new Set(prev); visibleIds.forEach(id => n.add(id)); return n; });
  }
  function clearVisible() {
    setAssigned(prev => { const n = new Set(prev); visibleIds.forEach(id => n.delete(id)); return n; });
  }

  const totalAssigned = assigned.size;

  return (
    <Modal wide title={title} onClose={onClose} footer={
      <>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => onConfirm([...assigned])}>
          Save assignment ({totalAssigned} student{totalAssigned !== 1 ? 's' : ''})
        </button>
      </>
    }>
      {subtitle && <div className="info-box" style={{ marginBottom: 14 }}>{subtitle}{amountLabel && <> · <strong>{amountLabel}</strong></>}</div>}

      {/* Selectors */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <select className="form-input" style={{ width: 'auto', minWidth: 140 }} value={clsFilter} onChange={e => setClsFilter(e.target.value)}>
          <option value="all">All classes</option>
          {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {hasBoarders && (
          <select className="form-input" style={{ width: 'auto', minWidth: 130 }} value={boardFilter} onChange={e => setBoardFilter(e.target.value)}>
            <option value="all">Day & boarding</option>
            <option value="boarding">Boarders only</option>
            <option value="day">Day students</option>
          </select>
        )}
        <input className="form-input" style={{ flex: 1, minWidth: 160 }} placeholder="Search name or guardian…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Select all / none for the visible roster */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg)', borderRadius: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{visible.length} student{visible.length !== 1 ? 's' : ''} shown · {totalAssigned} assigned in total</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={selectAllVisible} disabled={allVisibleAssigned}>Select all shown</button>
          <button className="btn btn-ghost btn-sm" onClick={clearVisible} disabled={!someVisibleAssigned}>Clear shown</button>
        </div>
      </div>

      {/* Roster */}
      <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
        {visible.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>No students match.</div>
        ) : visible.map(s => {
          const on = assigned.has(s.id);
          return (
            <div key={s.id} onClick={() => toggle(s.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', borderBottom: '1px solid #f3f3f3', cursor: 'pointer', background: on ? 'var(--forest-light)' : 'transparent' }}>
              <span style={{ width: 20, height: 20, borderRadius: 5, border: `1.5px solid ${on ? 'var(--forest-mid)' : 'var(--border)'}`, background: on ? 'var(--forest-mid)' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff' }}>
                {on && <Icon name="check" size={13} />}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{s.name}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.cls}{s.boarding ? ' · Boarder' : ''} · {s.guardian}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
