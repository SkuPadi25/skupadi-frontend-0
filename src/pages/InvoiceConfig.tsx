import { useRef } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { TERM_LABEL, BANK_NAME, CAN } from '../constants';
import { EmptyState } from '../components/ui/index';

// ── The watermark: school logo (or monogram) centred behind content ──────────
function Watermark({ config }: any) {
  const op = (config.watermark.opacity || 0) / 100;
  if (op <= 0) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
      {config.logo
        ? <img src={config.logo} alt="" style={{ width: '62%', maxHeight: '70%', objectFit: 'contain', opacity: op }} />
        : <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 800, fontSize: 150, color: config.accent, opacity: op, letterSpacing: '-0.04em' }}>{config.monogram}</div>}
    </div>
  );
}

// ── Logo mark used in the letterhead (small) ─────────────────────────────────
function LogoMark({ config, size = 44 }: any) {
  if (config.logo) return <img src={config.logo} alt="logo" style={{ width: size, height: size, objectFit: 'contain', borderRadius: 8 }} />;
  return (
    <div style={{ width: size, height: size, borderRadius: 8, background: config.accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: size * 0.34 }}>
      {config.monogram}
    </div>
  );
}

// ── Invoice preview ──────────────────────────────────────────────────────────
function InvoicePreview({ config, student, bill }: any) {
  return (
    <div style={{ position: 'relative', background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '22px 24px', overflow: 'hidden' }}>
      <Watermark config={config} />
      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Letterhead */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px solid ${config.accent}`, paddingBottom: 14, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <LogoMark config={config} />
            <div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 16, color: config.accent }}>Greenfield College International</div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>{config.letterhead.address}</div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>{config.letterhead.contact}</div>
              {config.letterhead.motto && <div style={{ fontSize: 10, fontStyle: 'italic', color: config.accent, marginTop: 2 }}>{config.letterhead.motto}</div>}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15 }}>INVOICE</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'monospace' }}>INV-2025-T3-0042 · locked</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>{TERM_LABEL}</div>
          </div>
        </div>

        {/* Bill to */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 12 }}>
          <div><span style={{ color: 'var(--muted)' }}>Bill to</span><div style={{ fontWeight: 600 }}>{student.guardian}</div><div>{student.name} · {student.cls}</div></div>
          <div style={{ textAlign: 'right' }}><span style={{ color: 'var(--muted)' }}>Due</span><div style={{ fontWeight: 600 }}>28 Apr 2025</div></div>
        </div>

        {/* Lines */}
        <div style={{ fontSize: 11 }}>
          {bill.lines.map((l, i) => <Line key={i} label={l.label} val={fmt(l.base)} />)}
          {bill.adjs.map((a, i) => <Line key={'a' + i} label={`− ${a.label}`} val={`(${fmt(a.deduction)})`} color="var(--coral)" indent />)}
          {bill.levyLines.map((l, i) => <Line key={'l' + i} label={`+ ${l.label}`} val={fmt(l.amount)} indent />)}
          {bill.serviceLines.map((l, i) => <Line key={'s' + i} label={`+ ${l.label}`} val={fmt(l.amount)} indent />)}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${config.accent}`, marginTop: 6, paddingTop: 6, fontWeight: 700, fontSize: 13 }}>
            <span>Total due</span><span style={{ color: config.accent }}>{fmt(bill.total)}</span>
          </div>
        </div>

        {/* Payment instruction (locked) */}
        <div style={{ marginTop: 12, background: 'var(--bg)', borderRadius: 8, padding: '10px 12px', fontSize: 11 }}>
          <div style={{ color: 'var(--muted)', display: 'flex', justifyContent: 'space-between' }}><span>How to pay (locked)</span><span>SkuPadi app</span></div>
          <div style={{ fontWeight: 700, fontSize: 13 }}>Open this invoice in the app to pay</div>
        </div>

        {/* Signature + footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16 }}>
          <div style={{ fontSize: 10, color: 'var(--muted)', maxWidth: '62%' }}>{config.invoiceFooter}</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'cursive', fontSize: 16, color: config.accent, borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>{config.signature.name}</div>
            <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 2 }}>{config.signature.title}</div>
          </div>
        </div>

        {/* Platform-locked strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 10, borderTop: '1px dashed var(--border)', fontSize: 9, color: 'var(--muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 30, height: 30, background: 'repeating-conic-gradient(#000 0% 25%, #fff 0% 50%) 50% / 6px 6px' }} />Scan to verify</div>
          <div>Powered by SkuPadi</div>
        </div>
      </div>
    </div>
  );
}

// ── Receipt preview ──────────────────────────────────────────────────────────
function ReceiptPreview({ config, student, bill }: any) {
  const paid = Math.min(student.paid, bill.total);
  const balance = Math.max(0, bill.total - student.paid);
  return (
    <div style={{ position: 'relative', background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '22px 24px', overflow: 'hidden', maxWidth: 340 }}>
      <Watermark config={config} />
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}><LogoMark config={config} size={40} /></div>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--forest-light)', color: 'var(--forest-mid)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, margin: '0 auto 8px' }}>✓</div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 16 }}>Payment received</div>
        <div style={{ fontSize: 11, color: 'var(--muted)', margin: '6px 0 14px' }}>{config.receipt.thankYou}</div>

        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', fontSize: 11, textAlign: 'left' }}>
          <Line label="Amount paid" val={fmt(paid)} bold />
          <Line label="Date" val={fmtDate(new Date().toISOString())} />
          <Line label="Reference" val="PRV-99208" mono />
          <Line label="Student" val={`${student.name} · ${student.cls}`} />
          {config.receipt.showBalance && (
            <div style={{ borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6 }}>
              <Line label="Balance remaining" val={fmt(balance)} bold color={balance > 0 ? 'var(--coral)' : 'var(--forest-mid)'} />
            </div>
          )}
        </div>

        <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 12 }}>{config.receipt.footer}</div>
        <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 8, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>Powered by SkuPadi</div>
      </div>
    </div>
  );
}

function Line({ label, val, color, bold, indent, mono }: any) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
      <span style={{ color: color || (indent ? 'var(--muted)' : 'var(--ink)'), paddingLeft: indent ? 8 : 0 }}>{label}</span>
      <span style={{ fontWeight: bold ? 700 : 500, color: color || 'var(--ink)', fontFamily: mono ? 'monospace' : 'inherit' }}>{val}</span>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function InvoiceConfigPage({ role, config, set, setNested, setLogo, clearLogo, students, billFor }: any) {
  const fileRef = useRef<HTMLInputElement>(null);
  const canEdit = CAN.operationalWrite(role);

  const sample = students.find(s => !['withdrawn', 'graduated'].includes(s.lifecycle)) || students[0];
  const bill = sample ? billFor(sample) : null;

  function onLogoFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogo(String(reader.result));
    reader.readAsDataURL(file);
  }

  if (!sample) return <EmptyState icon="palette" message="Add a student to preview branded invoices." />;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 20, alignItems: 'start' }}>
      {/* ── Settings ── */}
      <div>
        {!canEdit && <div style={{ padding: '10px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>Branding is configured by the Owner or Bursar. You’re viewing it read-only.</div>}

        {/* Logo & brand */}
        <div className="card">
          <div className="card-header"><span className="card-title">Logo &amp; brand</span></div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <LogoMark config={config} size={48} />
              <div style={{ flex: 1 }}>
                <input ref={fileRef} type="file" accept="image/*" onChange={onLogoFile} style={{ display: 'none' }} />
                <button className="btn btn-outline btn-sm" disabled={!canEdit} onClick={() => fileRef.current?.click()}>Upload logo</button>
                {config.logo && canEdit && <button className="btn btn-ghost btn-sm" onClick={clearLogo} style={{ color: 'var(--coral)', marginLeft: 6 }}>Remove</button>}
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>No logo? We use your initials as a monogram.</div>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Monogram</label><input className="form-input" maxLength={4} disabled={!canEdit} value={config.monogram} onChange={e => set({ monogram: e.target.value.toUpperCase() })} /></div>
              <div className="form-group"><label className="form-label">Accent colour</label><input type="color" disabled={!canEdit} value={config.accent} onChange={e => set({ accent: e.target.value })} style={{ width: '100%', height: 36, border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }} /></div>
            </div>
          </div>
        </div>

        {/* Watermark */}
        <div className="card">
          <div className="card-header"><span className="card-title">Watermark</span></div>
          <div className="card-body">
            <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>Your logo, centred behind the invoice and receipt. Set how visible it is.</p>
            <label className="form-label">Opacity — {config.watermark.opacity}%</label>
            <input type="range" min="0" max="25" disabled={!canEdit} value={config.watermark.opacity}
              onChange={e => setNested('watermark', { opacity: +e.target.value })}
              style={{ width: '100%', accentColor: config.accent }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)' }}><span>Off</span><span>Subtle</span><span>Bold</span></div>
          </div>
        </div>

        {/* Letterhead */}
        <div className="card">
          <div className="card-header"><span className="card-title">Letterhead</span></div>
          <div className="card-body">
            <div className="form-group"><label className="form-label">Address</label><input className="form-input" disabled={!canEdit} value={config.letterhead.address} onChange={e => setNested('letterhead', { address: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Contact line</label><input className="form-input" disabled={!canEdit} value={config.letterhead.contact} onChange={e => setNested('letterhead', { contact: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Motto (optional)</label><input className="form-input" disabled={!canEdit} value={config.letterhead.motto} onChange={e => setNested('letterhead', { motto: e.target.value })} /></div>
          </div>
        </div>

        {/* Signature & footer */}
        <div className="card">
          <div className="card-header"><span className="card-title">Signature &amp; footer</span></div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group"><label className="form-label">Signatory</label><input className="form-input" disabled={!canEdit} value={config.signature.name} onChange={e => setNested('signature', { name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" disabled={!canEdit} value={config.signature.title} onChange={e => setNested('signature', { title: e.target.value })} /></div>
            </div>
            <div className="form-group"><label className="form-label">Invoice footer note</label><textarea className="form-input" rows={2} disabled={!canEdit} value={config.invoiceFooter} onChange={e => set({ invoiceFooter: e.target.value })} /></div>
          </div>
        </div>

        {/* Receipt */}
        <div className="card">
          <div className="card-header"><span className="card-title">Receipt</span></div>
          <div className="card-body">
            <div className="form-group"><label className="form-label">Thank-you message</label><textarea className="form-input" rows={2} disabled={!canEdit} value={config.receipt.thankYou} onChange={e => setNested('receipt', { thankYou: e.target.value })} /></div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', margin: '4px 0 10px' }}>
              <input type="checkbox" disabled={!canEdit} checked={config.receipt.showBalance} onChange={e => setNested('receipt', { showBalance: e.target.checked })} style={{ accentColor: config.accent }} />
              Show remaining balance on receipts
            </label>
            <div className="form-group"><label className="form-label">Receipt footer</label><textarea className="form-input" rows={2} disabled={!canEdit} value={config.receipt.footer} onChange={e => setNested('receipt', { footer: e.target.value })} /></div>
          </div>
        </div>

        {/* Locked */}
        <div className="card">
          <div className="card-header"><span className="card-title">Locked by the platform</span></div>
          <div className="card-body" style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.8 }}>
            For trust and fraud-prevention, these can’t be changed: the QR verification code, the invoice-number format (<code>INV-2025-T3-0042</code>), the payment instruction, and the “Powered by SkuPadi” mark.
          </div>
        </div>
      </div>

      {/* ── Live previews ── */}
      <div style={{ position: 'sticky', top: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>Live preview — invoice</div>
        <InvoicePreview config={config} student={sample} bill={bill} />
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', margin: '20px 0 10px' }}>Live preview — receipt</div>
        <ReceiptPreview config={config} student={sample} bill={bill} />
      </div>
    </div>
  );
}
