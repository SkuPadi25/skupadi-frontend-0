import Icon from './Icon';
import { useState, useMemo } from 'react';
import { fmt } from '../utils/formatting';
import { TERM_LABEL } from '../constants';
import {
  parseCSV, buildTemplate, IMPORT_FIELDS, matchClass, validateRows,
} from '../utils/studentImport';

const STEPS = ['Upload', 'Map columns', 'Resolve classes', 'Review', 'Done'];

export default function StudentImportWizard({
  classList, groups, tiers, structureModel, locked, studentsExist,
  students, termOpen, onCommit, onClose,
}: any) {
  const [step, setStep] = useState(0);
  const [rawRows, setRawRows] = useState<any>(null);   // parsed CSV (incl header)
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState<any>({});      // fieldKey -> col index
  const [classMap, setClassMap] = useState<any>({});    // rawClass -> realClass
  const [committed, setCommitted] = useState<any>(null);

  const hasSub = structureModel === 'class-subclass';
  const fields = IMPORT_FIELDS.filter(f => !f.modelOnly || f.modelOnly === structureModel);
  const header = rawRows?.[0] || [];
  const dataRows = useMemo(() => (rawRows ? rawRows.slice(1) : []), [rawRows]);

  // ── Template download ─────────────────────────────────────────────────────
  function downloadTemplate() {
    const csv = buildTemplate({ structureModel, classList, groups, tiers });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'student-import-template.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  // ── File upload ───────────────────────────────────────────────────────────
  function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCSV(String(reader.result));
      setRawRows(rows);
      // auto-map columns by fuzzy header match
      const hdr = rows[0] || [];
      const auto: any = {};
      fields.forEach(f => {
        const idx = (hdr as any[]).findIndex(h => {
          const a = h.toLowerCase().replace(/[^a-z]/g, '');
          const b = f.label.toLowerCase().replace(/[^a-z]/g, '');
          const k = f.key.toLowerCase();
          return a.includes(b.slice(0, 5)) || a.includes(k) || b.includes(a);
        });
        if (idx >= 0) auto[f.key] = idx;
      });
      setMapping(auto);
    };
    reader.readAsText(file);
  }

  // Load the bundled sample (so the demo works without a real file).
  function loadSample() {
    const csv = buildTemplate({ structureModel, classList, groups, tiers });
    // add a couple of messy rows to show validation
    const extra = [
      ['Tunde', 'Bello', classList[0] || 'JSS 1', hasSub ? 'A' : '', 'Mrs. Bello', '08039998888', 'no', '0', '0'],
      ['Ngozi', '', 'Basic 9', hasSub ? '' : '', 'Mr. Eze', '0701', 'no', '', ''],
    ];
    const rows = parseCSV(csv).concat(extra.map(r => r.slice(0, fields.length)));
    setRawRows(rows);
    setFileName('sample-students.csv');
    const hdr = rows[0];
    const auto: any = {};
    fields.forEach((f, i) => { auto[f.key] = i; });
    setMapping(auto);
  }

  // ── Distinct class values + their auto-match ──────────────────────────────
  const distinctClasses = useMemo(() => {
    if (mapping.cls == null) return [];
    const set = new Set<string>(dataRows.map((r: any) => (r[mapping.cls] || '').trim()).filter(Boolean));
    return [...set];
  }, [dataRows, mapping.cls]);

  function autoMapClasses() {
    const m = {};
    distinctClasses.forEach(rc => { m[rc] = matchClass(rc, classList) || ''; });
    setClassMap(m);
  }

  // ── Validation ────────────────────────────────────────────────────────────
  const validated = useMemo(() => {
    if (step < 3) return [];
    return validateRows({ dataRows, mapping, classMap, structureModel, existingStudents: students, existingPhones: [] });
  }, [step, dataRows, mapping, classMap, structureModel, students]);

  const counts = useMemo(() => ({
    valid: validated.filter(r => r.status === 'valid').length,
    warning: validated.filter(r => r.status === 'warning').length,
    error: validated.filter(r => r.status === 'error').length,
  }), [validated]);

  const importable = validated.filter(r => r.status !== 'error');
  const families = useMemo(() => new Set(importable.map(r => r.data.phone.replace(/\D/g, ''))).size, [importable]);
  const openingTotal = importable.reduce((s, r) => s + (r.data.openingBalance || 0), 0);

  function commit() {
    const result = onCommit(importable.map(r => {
      const [firstName, ...rest] = r.data.name.split(' ');
      return { ...r.data, firstName, lastName: rest.join(' ') };
    }));
    setCommitted({ count: importable.length, families, openingTotal });
    setStep(4);
  }

  // ── Navigation gating ─────────────────────────────────────────────────────
  const canNext = () => {
    if (step === 0) return !!rawRows;
    if (step === 1) return mapping.firstName != null && mapping.lastName != null && mapping.cls != null && mapping.guardian != null && mapping.phone != null;
    if (step === 2) return distinctClasses.every(rc => classMap[rc]);
    return true;
  };

  function next() {
    if (step === 1 && Object.keys(classMap).length === 0) autoMapClasses();
    setStep(s => Math.min(s + 1, 4));
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 200, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px', background: '#fff', borderBottom: '1px solid var(--border)' }}>
        <div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 17 }}>Import students</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Bulk-onboard from a spreadsheet</div>
        </div>
        <button className="btn btn-ghost" onClick={onClose}>✕ Close</button>
      </div>

      {/* Stepper */}
      <div style={{ display: 'flex', gap: 8, padding: '14px 28px', background: '#fff', borderBottom: '1px solid var(--border)' }}>
        {STEPS.map((label, i) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: i <= step ? 1 : 0.4 }}>
            <span style={{ width: 22, height: 22, borderRadius: '50%', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', background: i < step ? 'var(--forest-mid)' : i === step ? 'var(--forest)' : 'var(--border)', color: i <= step ? '#fff' : 'var(--muted)' }}>{i < step ? '✓' : i + 1}</span>
            <span style={{ fontSize: 12, fontWeight: i === step ? 700 : 500 }}>{label}</span>
            {i < STEPS.length - 1 && <span style={{ color: 'var(--border)', marginLeft: 4, display: 'inline-flex', verticalAlign: 'middle' }}><Icon name="arrow-right" size={13} /></span>}
          </div>
        ))}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px', maxWidth: 900, margin: '0 auto', width: '100%' }}>

        {/* STEP 0 — Upload */}
        {step === 0 && (
          <>
            {locked && (
              <div className="info-box" style={{ marginBottom: 16 }}>
                Your academic structure is set. Imported students will attach to your configured classes. {termOpen ? 'A term is open — new students will be billed immediately.' : 'No term is open yet — bills generate when you open the term.'}
              </div>
            )}
            <div className="card">
              <div className="card-header"><span className="card-title">1 · Start with the template</span></div>
              <div className="card-body">
                <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
                  Download a CSV template pre-built for <strong>your</strong> setup — it lists your real {tiers.cls.toLowerCase()} names{hasSub ? ` and ${tiers.subclass.toLowerCase()}es` : ''} so the columns line up.
                </p>
                <button className="btn btn-outline" onClick={downloadTemplate}>⬇ Download CSV template</button>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><span className="card-title">2 · Upload your file</span></div>
              <div className="card-body">
                <label style={{ display: 'block', border: '1.5px dashed var(--border)', borderRadius: 10, padding: '28px', textAlign: 'center', cursor: 'pointer', background: 'var(--bg)' }}>
                  <input type="file" accept=".csv" onChange={onFile} style={{ display: 'none' }} />
                  <div style={{ marginBottom: 8, color: 'var(--muted)' }}><Icon name='doc' size={24} /></div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{fileName || 'Choose a CSV file'}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{rawRows ? `${dataRows.length} rows detected` : 'or click to browse'}</div>
                </label>
                <div style={{ textAlign: 'center', marginTop: 12 }}>
                  <button className="btn btn-ghost btn-sm" onClick={loadSample}>Or load a sample file for the demo</button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* STEP 1 — Map columns */}
        {step === 1 && (
          <div className="card">
            <div className="card-header"><span className="card-title">Match your columns to our fields</span></div>
            <div className="card-body">
              <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>We’ve guessed from your headers — confirm or adjust. Required fields are marked.</p>
              {fields.map(f => (
                <div key={f.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f3f3f3' }}>
                  <div style={{ width: 200, fontSize: 13, fontWeight: 500 }}>{f.label}{f.required && <span style={{ color: 'var(--coral)' }}> *</span>}</div>
                  <select className="form-input" style={{ flex: 1 }} value={mapping[f.key] ?? ''} onChange={e => setMapping(m => ({ ...m, [f.key]: e.target.value === '' ? null : +e.target.value }))}>
                    <option value="">— not in file —</option>
                    {header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — Resolve classes */}
        {step === 2 && (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Match the classes in your file to your setup</span>
              <button className="btn btn-outline btn-sm" onClick={autoMapClasses}>Auto-match</button>
            </div>
            <div className="card-body">
              <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
                Each distinct class value in your file must map to one of your configured {tiers.cls.toLowerCase()}es. Unmapped values block the import — we never invent a class.
              </p>
              {distinctClasses.map(rc => (
                <div key={rc} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f3f3f3' }}>
                  <div style={{ width: 200, fontSize: 13 }}><code style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{rc}</code></div>
                  <span style={{ color: 'var(--muted)', display: 'inline-flex', verticalAlign: 'middle' }}><Icon name="arrow-right" size={13} /></span>
                  <select className="form-input" style={{ flex: 1, borderColor: classMap[rc] ? 'var(--border)' : 'var(--coral)' }} value={classMap[rc] ?? ''} onChange={e => setClassMap(m => ({ ...m, [rc]: e.target.value }))}>
                    <option value="">— choose a {tiers.cls.toLowerCase()} —</option>
                    {classList.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              ))}
              {distinctClasses.some(rc => !classMap[rc]) && <div className="warn-box" style={{ marginTop: 12 }}>Some classes are unmapped. Map them all, or fix the file. If a class doesn’t exist yet, add it in Academic setup first.</div>}
            </div>
          </div>
        )}

        {/* STEP 3 — Review */}
        {step === 3 && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 16 }}>
              <div className="stat"><div className="stat-label">Valid</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{counts.valid}</div></div>
              <div className="stat"><div className="stat-label">Warnings</div><div className="stat-val" style={{ color: 'var(--amber)' }}>{counts.warning}</div></div>
              <div className="stat"><div className="stat-label">Errors (skipped)</div><div className="stat-val" style={{ color: 'var(--coral)' }}>{counts.error}</div></div>
              <div className="stat"><div className="stat-label">Families</div><div className="stat-val">{families}</div></div>
            </div>

            {/* Consequence summary — state-aware billing */}
            <div style={{ background: 'var(--forest-light)', border: '1px solid var(--forest-mid)', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--forest)', marginBottom: 6 }}>What will happen on import</div>
              <div style={{ fontSize: 13, color: 'var(--forest-mid)', lineHeight: 1.7 }}>
                <strong>{importable.length}</strong> students across <strong>{families}</strong> families will be added.{' '}
                {termOpen
                  ? <>A term is open — their bills will be <strong>generated immediately</strong> against {TERM_LABEL}.</>
                  : <>No term is open — their current-term bills will be <strong>generated when you open the term</strong>.</>}
                {openingTotal > 0 && <> Opening balances totalling <strong>{fmt(openingTotal)}</strong> will be recorded now.</>}
                {counts.error > 0 && <> <span style={{ color: 'var(--coral)' }}>{counts.error} rows with errors will be skipped</span> — fix and re-import them later.</>}
              </div>
            </div>

            <div className="card">
              <div className="card-header"><span className="card-title">Row preview</span></div>
              <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
                <table>
                  <thead><tr><th>#</th><th>Name</th><th>Class</th><th>Guardian</th><th>Opening</th><th>Status</th></tr></thead>
                  <tbody>
                    {validated.map(r => (
                      <tr key={r.n} style={{ background: r.status === 'error' ? 'var(--coral-light)' : r.status === 'warning' ? 'var(--amber-light)' : undefined }}>
                        <td style={{ color: 'var(--muted)' }}>{r.n}</td>
                        <td style={{ textAlign: 'left' }}>
                          {r.data.name || <em style={{ color: 'var(--coral)' }}>—</em>}
                          {r.familyKnown && <span className="badge badge-purple" style={{ marginLeft: 6, fontSize: 10 }}>family</span>}
                        </td>
                        <td style={{ textAlign: 'left' }}>{r.data.cls || <span style={{ color: 'var(--coral)' }}>{r.raw.rawClass || '—'}</span>}</td>
                        <td style={{ textAlign: 'left', fontSize: 12 }}>{r.data.guardian || '—'}</td>
                        <td>{r.data.openingBalance ? fmt(r.data.openingBalance) : '—'}</td>
                        <td>
                          {r.status === 'valid' ? <span className="badge badge-green">Valid</span>
                            : r.status === 'warning' ? <span className="badge badge-amber" title={r.issues.join('; ')}>Warning</span>
                            : <span className="badge badge-coral" title={r.issues.join('; ')}>Error</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {validated.some(r => r.issues.length > 0) && (
                <div style={{ padding: '10px 16px', fontSize: 11, color: 'var(--muted)', borderTop: '1px solid var(--border)' }}>
                  Hover a Warning/Error badge to see the reason. Errors are skipped; warnings still import.
                </div>
              )}
            </div>
          </>
        )}

        {/* STEP 4 — Done */}
        {step === 4 && committed && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ marginBottom: 12, color: 'var(--forest-mid)' }}><Icon name='check' size={40} /></div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 20 }}>{committed.count} students imported</div>
            <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 8, maxWidth: 440, margin: '8px auto 0' }}>
              Across {committed.families} families.{' '}
              {termOpen ? 'Their bills were generated against the open term.' : 'Their bills will generate when you open the term.'}
              {committed.openingTotal > 0 && ` Opening balances of ${fmt(committed.openingTotal)} were recorded.`}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 28px', background: '#fff', borderTop: '1px solid var(--border)' }}>
        <div>{step > 0 && step < 4 && <button className="btn btn-outline" onClick={() => setStep(s => s - 1)}>Back</button>}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {step < 3 && <button className="btn btn-primary" disabled={!canNext()} onClick={next}>Continue</button>}
          {step === 3 && <button className="btn btn-primary" disabled={importable.length === 0} onClick={commit}>Import {importable.length} student{importable.length !== 1 ? 's' : ''}</button>}
          {step === 4 && <button className="btn btn-primary" onClick={onClose}>Done</button>}
        </div>
      </div>
    </div>
  );
}
