import { fmt, fmtDate } from '../utils/formatting';

// Branded receipt document — driven by the school's invoice/receipt config
// (logo/monogram, accent, thank-you, show-balance, footer, watermark).
export default function ReceiptDoc({ receipt, config }: any) {
  const c = config || {};
  const accent = c.accent || '#081C48';
  const wmOpacity = ((c.watermark?.opacity) || 0) / 100;
  const showBalance = c.receipt?.showBalance !== false;

  return (
    <div style={{ position: 'relative', background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '24px 26px', overflow: 'hidden', maxWidth: 380, margin: '0 auto' }}>
      {/* Watermark */}
      {wmOpacity > 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', overflow: 'hidden' }}>
          {c.logo
            ? <img src={c.logo} alt="" style={{ width: '60%', objectFit: 'contain', opacity: wmOpacity }} />
            : <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 800, fontSize: 130, color: accent, opacity: wmOpacity }}>{c.monogram || 'GCI'}</div>}
        </div>
      )}

      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        {/* Logo / monogram */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          {c.logo
            ? <img src={c.logo} alt="logo" style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 8 }} />
            : <div style={{ width: 42, height: 42, borderRadius: 8, background: accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15 }}>{c.monogram || 'GCI'}</div>}
        </div>

        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--forest-light)', color: 'var(--forest-mid)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        </div>

        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 17 }}>Payment received</div>
        <div style={{ fontSize: 11, color: 'var(--muted)', margin: '6px 0 14px' }}>{c.receipt?.thankYou || 'Thank you for your payment.'}</div>

        {/* Amount */}
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 28, color: accent }}>{fmt(receipt.amount)}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 14 }}>{receipt.id}</div>

        {/* Details */}
        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', fontSize: 12, textAlign: 'left' }}>
          {[
            ['Student', `${receipt.studentName} · ${receipt.cls}`],
            ['Paid by', receipt.guardian],
            ['For invoice', receipt.invoiceId],
            ['Method', receipt.method],
            ['Date', fmtDate(receipt.at)],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
              <span style={{ color: 'var(--muted)' }}>{k}</span><span style={{ fontWeight: 500, textAlign: 'right', maxWidth: '62%' }}>{v}</span>
            </div>
          ))}
          {showBalance && (
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6 }}>
              <span style={{ color: 'var(--muted)' }}>Balance remaining</span>
              <span style={{ fontWeight: 700, color: receipt.balanceAfter > 0 ? 'var(--coral)' : 'var(--forest-mid)' }}>{fmt(receipt.balanceAfter)}</span>
            </div>
          )}
        </div>

        <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 12 }}>{c.receipt?.footer || 'Keep this receipt for your records.'}</div>
        <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 8, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>Powered by SkuPadi</div>
      </div>
    </div>
  );
}
