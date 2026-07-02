import Icon from '../components/Icon';
import { useState } from 'react';
import { INSTITUTION_TYPES } from '../hooks/useAcademicConfig';
import { Modal, EmptyState } from '../components/ui/index';

// ── Inline rename ─────────────────────────────────────────────────────────────
function Editable({ value, onSave, canEdit, style }: any) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (editing) {
    return (
      <input autoFocus className="form-input" style={{ padding: '3px 8px', fontSize: 13, width: 160, ...style }}
        value={draft} onChange={e => setDraft(e.target.value)}
        onBlur={() => { onSave(draft || value); setEditing(false); }}
        onKeyDown={e => { if (e.key === 'Enter') { onSave(draft || value); setEditing(false); } if (e.key === 'Escape') setEditing(false); }} />
    );
  }
  return (
    <span onClick={() => canEdit && (setDraft(value), setEditing(true))}
      style={{ cursor: canEdit ? 'text' : 'default', ...style }} title={canEdit ? 'Click to rename' : ''}>
      {value}{canEdit && <span style={{ opacity: 0.3, marginLeft: 4, display: 'inline-flex' }}><Icon name='edit' size={11} /></span>}
    </span>
  );
}

export default function AcademicConfigPage({
  role, institutionType, structureModel, groups, tiers, locked, studentsExist,
  studentCountByClass, simulatePreOnboarding, setSimulatePreOnboarding,
  changeType, changeModel, addGroup, addClass, addSubclass, renameNode,
  deleteGroup, deleteClass, deleteSubclass,
}: any) {
  const [toast, setToast] = useState<any>(null);
  const [addClassFor, setAddClassFor] = useState<any>(null);
  const [addSubFor, setAddSubFor] = useState<any>(null);
  const [newName, setNewName] = useState('');
  const canEdit = role === 'owner';
  const hasSub = structureModel === 'class-subclass';

  function flash(m, err) { setToast({ m, err }); setTimeout(() => setToast(null), 2800); }
  function tryChange(fn, ...args) { const r = fn(...args); if (r?.error) flash(r.error, true); }

  return (
    <>
      {/* Lock banner */}
      {locked ? (
        <div style={{ background: 'var(--amber-light)', border: '1px solid var(--amber)', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--muted)' }}><Icon name="lock" size={15} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#92610a' }}>Structure locked — students are onboarded</div>
            <div style={{ fontSize: 12, color: '#92610a' }}>Institution type and structure model can’t change (it would break student records and bills). You can still add new {tiers.group.toLowerCase()}s, {tiers.cls.toLowerCase()}es{hasSub ? `, ${tiers.subclass.toLowerCase()}es` : ''}, and rename them.</div>
          </div>
          {canEdit && (
            <label style={{ fontSize: 11, color: '#92610a', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <input type="checkbox" checked={simulatePreOnboarding} onChange={e => setSimulatePreOnboarding(e.target.checked)} />
              Demo: simulate pre-onboarding
            </label>
          )}
        </div>
      ) : (
        <div className="info-box" style={{ marginBottom: 16 }}>
          Set up your structure before onboarding students. Once the first student is added, the institution type and structure model lock — so get the shape right first. {simulatePreOnboarding && <strong> (Demo override active — showing the editable pre-onboarding state.)</strong>}
          {canEdit && studentsExist === false && simulatePreOnboarding && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={simulatePreOnboarding} onChange={e => setSimulatePreOnboarding(e.target.checked)} /> Demo: simulate pre-onboarding
            </label>
          )}
        </div>
      )}

      {!canEdit && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Academic structure is configured by the Owner. You’re viewing it read-only.</div>}

      {/* Institution type */}
      <div className="card">
        <div className="card-header"><span className="card-title">Institution type</span>{locked && <span className="badge badge-gray">Locked</span>}</div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {Object.entries(INSTITUTION_TYPES).map(([key, t]) => {
              const active = institutionType === key;
              const disabled = locked || !canEdit;
              return (
                <div key={key} onClick={() => !disabled && tryChange(changeType, key)}
                  style={{
                    border: `1.5px solid ${active ? 'var(--forest-mid)' : 'var(--border)'}`,
                    background: active ? 'var(--forest-light)' : disabled ? 'var(--bg)' : '#fff',
                    borderRadius: 10, padding: 14, cursor: disabled ? 'default' : 'pointer',
                    opacity: disabled && !active ? 0.55 : 1,
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: 'var(--ink)' }}><Icon name={t.icon} size={18} /></span>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.label}</div>
                    {active && <span style={{ marginLeft: 'auto', color: 'var(--forest-mid)' }}>✓</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{t.sub}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8, fontFamily: 'monospace' }}>{t.tiers.group} › {t.tiers.cls} › {t.tiers.subclass}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Structure model */}
      <div className="card">
        <div className="card-header"><span className="card-title">Structure model</span>{locked && <span className="badge badge-gray">Locked</span>}</div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { key: 'class-only', title: `${tiers.cls} only`, desc: `Each ${tiers.group.toLowerCase()} holds ${tiers.cls.toLowerCase()}es directly. Students attach to a ${tiers.cls.toLowerCase()}.`, ex: `${tiers.cls}: JSS 1, JSS 2, JSS 3` },
              { key: 'class-subclass', title: `${tiers.cls} + ${tiers.subclass}`, desc: `Each ${tiers.cls.toLowerCase()} splits into ${tiers.subclass.toLowerCase()}es. Students attach to a ${tiers.subclass.toLowerCase()}.`, ex: `${tiers.subclass}: JSS 1A, JSS 1B` },
            ].map(opt => {
              const active = structureModel === opt.key;
              const disabled = locked || !canEdit;
              return (
                <div key={opt.key} onClick={() => !disabled && tryChange(changeModel, opt.key)}
                  style={{
                    border: `1.5px solid ${active ? 'var(--forest-mid)' : 'var(--border)'}`,
                    background: active ? 'var(--forest-light)' : disabled ? 'var(--bg)' : '#fff',
                    borderRadius: 10, padding: 14, cursor: disabled ? 'default' : 'pointer',
                    opacity: disabled && !active ? 0.55 : 1,
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{opt.title}</div>
                    {active && <span style={{ marginLeft: 'auto', color: 'var(--forest-mid)' }}>✓</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{opt.desc}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8, fontFamily: 'monospace' }}>{opt.ex}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* The tree */}
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">{tiers.group}s &amp; {tiers.cls}es</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>{INSTITUTION_TYPES[institutionType].example}</div></div>
          {canEdit && <button className="btn btn-primary btn-sm" onClick={() => addGroup()}>+ Add {tiers.group.toLowerCase()}</button>}
        </div>
        <div className="card-body">
          {groups.length === 0 ? <EmptyState icon="layers" message={`No ${tiers.group.toLowerCase()}s yet. Add one to begin.`} /> : groups.map(grp => (
            <div key={grp.id} style={{ border: '1px solid var(--border)', borderRadius: 10, marginBottom: 12, overflow: 'hidden' }}>
              {/* Group header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><Icon name='folder' size={13} /></span>
                <Editable value={grp.name} canEdit={canEdit} onSave={n => renameNode('group', { groupId: grp.id }, n)} style={{ fontWeight: 600, fontSize: 14 }} />
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>· {grp.classes.length} {tiers.cls.toLowerCase()}{grp.classes.length !== 1 ? 'es' : ''}</span>
                {canEdit && (
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => { setAddClassFor(grp.id); setNewName(''); }}>+ {tiers.cls}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => tryChange(deleteGroup, grp.id)} style={{ color: 'var(--coral)' }}>Delete</button>
                  </div>
                )}
              </div>

              {/* Classes */}
              <div style={{ padding: '6px 14px' }}>
                {grp.classes.length === 0 && <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>No {tiers.cls.toLowerCase()}es yet.</div>}
                {grp.classes.map(c => {
                  const count = studentCountByClass[c.name] || 0;
                  return (
                    <div key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #f3f3f3' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><Icon name='book' size={12} /></span>
                        <Editable value={c.name} canEdit={canEdit} onSave={n => renameNode('class', { groupId: grp.id, classId: c.id }, n)} style={{ fontWeight: 500, fontSize: 13 }} />
                        {count > 0 && <span className="badge badge-sky" style={{ fontSize: 10 }}>{count} student{count !== 1 ? 's' : ''}</span>}
                        {canEdit && (
                          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                            {hasSub && <button className="btn btn-outline btn-sm" onClick={() => { setAddSubFor({ groupId: grp.id, classId: c.id }); setNewName(''); }}>+ {tiers.subclass}</button>}
                            <button className="btn btn-ghost btn-sm" onClick={() => tryChange(deleteClass, grp.id, c.id)} style={{ color: count > 0 ? 'var(--border)' : 'var(--coral)', cursor: count > 0 ? 'not-allowed' : 'pointer' }} title={count > 0 ? 'Has students — move them first' : ''}>Delete</button>
                          </div>
                        )}
                      </div>
                      {/* Subclasses */}
                      {hasSub && c.subclasses.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, marginLeft: 26 }}>
                          {c.subclasses.map(s => (
                            <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--purple-light)', color: 'var(--purple)', borderRadius: 6, padding: '3px 8px', fontSize: 12 }}>
                              <Editable value={s.name} canEdit={canEdit} onSave={n => renameNode('subclass', { groupId: grp.id, classId: c.id, subId: s.id }, n)} />
                              {canEdit && <span onClick={() => deleteSubclass(grp.id, c.id, s.id)} style={{ cursor: 'pointer', opacity: 0.5 }}>✕</span>}
                            </span>
                          ))}
                        </div>
                      )}
                      {hasSub && c.subclasses.length === 0 && <div style={{ fontSize: 11, color: 'var(--coral)', marginTop: 6, marginLeft: 26 }}>No {tiers.subclass.toLowerCase()}es yet — students can’t be assigned until you add one.</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add class modal */}
      {addClassFor && (
        <Modal title={`Add ${tiers.cls.toLowerCase()}`} onClose={() => setAddClassFor(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setAddClassFor(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => { addClass(addClassFor, newName); setAddClassFor(null); }}>Add</button>
          </>
        }>
          <div className="form-group"><label className="form-label">{tiers.cls} name</label>
            <input autoFocus className="form-input" placeholder={`e.g. ${tiers.cls === 'Class' ? 'JSS 1' : tiers.cls === 'Year' ? 'Year 7' : tiers.cls === 'Department' ? 'Computer Science' : '2025 Cohort'}`}
              value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && (addClass(addClassFor, newName), setAddClassFor(null))} />
          </div>
        </Modal>
      )}

      {/* Add subclass modal */}
      {addSubFor && (
        <Modal title={`Add ${tiers.subclass.toLowerCase()}`} onClose={() => setAddSubFor(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setAddSubFor(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => { addSubclass(addSubFor.groupId, addSubFor.classId, newName); setAddSubFor(null); }}>Add</button>
          </>
        }>
          <div className="form-group"><label className="form-label">{tiers.subclass} name</label>
            <input autoFocus className="form-input" placeholder={`e.g. ${tiers.subclass === 'Subclass' ? 'A' : tiers.subclass === 'Stream' ? '7 Blue' : tiers.subclass === 'Level' ? '200 Level' : 'Batch B'}`}
              value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && (addSubclass(addSubFor.groupId, addSubFor.classId, newName), setAddSubFor(null))} />
          </div>
        </Modal>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: toast.err ? 'var(--coral)' : 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400, maxWidth: 420 }}>
          {toast.err ? '' : ''}{toast.m}
        </div>
      )}
    </>
  );
}
