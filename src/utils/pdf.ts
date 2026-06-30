// PDF generation for invoices & receipts.
//
// Runs in-browser with no external library: builds a self-contained, print-
// optimised HTML document styled to match the school's branding config, opens
// it in a hidden frame, and triggers the browser's native print-to-PDF. The
// output mirrors the on-screen branded design (logo/monogram, accent,
// letterhead, signature, footer, watermark, receipt thank-you/balance).

const naira = (n) => '₦' + Number(n || 0).toLocaleString();
const dateStr = (iso) => new Date(iso || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const esc = (s: any) => String(s == null ? '' : s).replace(/[&<>"]/g, (c: string) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string,string>)[c] ?? c));

function logoMarkup(config, size) {
  const accent = config.accent || '#081C48';
  if (config.logo) return `<img src="${config.logo}" style="width:${size}px;height:${size}px;object-fit:contain;border-radius:8px" />`;
  return `<div style="width:${size}px;height:${size}px;border-radius:8px;background:${accent};color:#fff;display:flex;align-items:center;justify-content:center;font-family:'DM Sans',Arial,sans-serif;font-weight:700;font-size:${size * 0.34}px">${esc(config.monogram || 'GCI')}</div>`;
}

function watermarkMarkup(config) {
  const op = ((config.watermark && config.watermark.opacity) || 0) / 100;
  if (op <= 0) return '';
  const accent = config.accent || '#081C48';
  const inner = config.logo
    ? `<img src="${config.logo}" style="width:62%;max-height:70%;object-fit:contain;opacity:${op}" />`
    : `<div style="font-family:'DM Sans',Arial,sans-serif;font-weight:800;font-size:150px;color:${accent};opacity:${op}">${esc(config.monogram || 'GCI')}</div>`;
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0">${inner}</div>`;
}

function shell(title, bodyHtml) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .doc { position: relative; max-width: 720px; margin: 0 auto; }
    .muted { color: #6b7280; }
    table { width: 100%; border-collapse: collapse; }
    @media screen { body { background: #f3f4f6; padding: 24px; } .doc { background:#fff; padding: 40px; box-shadow: 0 2px 12px rgba(0,0,0,.1); } }
  </style></head><body><div class="doc">${bodyHtml}</div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
  </body></html>`;
}

// ── Invoice PDF ──────────────────────────────────────────────────────────────
export function invoiceHtml({ invoice, student, bill, config }) {
  const c = config || {};
  const accent = c.accent || '#081C48';
  const lh = c.letterhead || {};
  const schoolName = c.schoolName || lh.schoolName || 'Greenfield College International';
  const sig = c.signature || {};
  const lines = (bill.lines || []).map(l => `<tr><td style="padding:7px 0">${esc(l.label)}</td><td style="padding:7px 0;text-align:right">${naira(l.base)}</td></tr>`).join('');
  const adjs = (bill.adjs || []).map(a => `<tr><td style="padding:5px 0;color:#c0392b;padding-left:14px">− ${esc(a.label)}</td><td style="padding:5px 0;text-align:right;color:#c0392b">(${naira(a.deduction)})</td></tr>`).join('');
  const levies = (bill.levyLines || []).map(l => `<tr><td style="padding:5px 0;padding-left:14px">+ ${esc(l.label)}</td><td style="padding:5px 0;text-align:right">${naira(l.amount)}</td></tr>`).join('');
  const services = (bill.serviceLines || []).map(l => `<tr><td style="padding:5px 0;padding-left:14px">+ ${esc(l.label)}</td><td style="padding:5px 0;text-align:right">${naira(l.amount)}</td></tr>`).join('');

  const body = `
    ${watermarkMarkup(c)}
    <div style="position:relative;z-index:1">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid ${accent};padding-bottom:18px;margin-bottom:20px">
        <div style="display:flex;gap:14px">
          ${logoMarkup(c, 54)}
          <div>
            <div style="font-family:'DM Sans',Arial,sans-serif;font-weight:700;font-size:20px;color:${accent}">${esc(schoolName)}</div>
            <div style="font-size:11px" class="muted">${esc(lh.address || '')}</div>
            <div style="font-size:11px" class="muted">${esc(lh.contact || '')}</div>
            ${lh.motto ? `<div style="font-size:11px;font-style:italic;color:${accent};margin-top:2px">${esc(lh.motto)}</div>` : ''}
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-family:'DM Sans',Arial,sans-serif;font-weight:700;font-size:20px">INVOICE</div>
          <div style="font-size:12px;font-family:monospace" class="muted">${esc(invoice.id)}</div>
          <div style="font-size:12px" class="muted">${esc(invoice.term || '2024/2025 — Third Term')}</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:18px">
        <div><span class="muted">Bill to</span><div style="font-weight:600">${esc(student.guardian)}</div><div>${esc(student.name)} · ${esc(student.cls)}</div></div>
        <div style="text-align:right"><span class="muted">Due date</span><div style="font-weight:600">${dateStr(invoice.dueDate)}</div></div>
      </div>

      <table style="font-size:13px">
        <thead><tr style="border-bottom:1px solid #e5e7eb"><td style="padding:8px 0;font-weight:700;text-transform:uppercase;font-size:11px" class="muted">Description</td><td style="padding:8px 0;text-align:right;font-weight:700;text-transform:uppercase;font-size:11px" class="muted">Amount</td></tr></thead>
        <tbody>${lines}${adjs}${levies}${services}</tbody>
        <tfoot><tr style="border-top:2px solid ${accent}"><td style="padding:10px 0;font-weight:700;font-size:15px">Total due</td><td style="padding:10px 0;text-align:right;font-weight:700;font-size:15px;color:${accent}">${naira(bill.total)}</td></tr></tfoot>
      </table>

      <div style="margin-top:20px;background:linear-gradient(135deg, ${accent}, ${accent}cc);border-radius:10px;padding:16px;color:#fff">
        <div style="font-size:10px;opacity:.65;text-transform:uppercase;letter-spacing:.06em">How to pay</div>
        <div style="font-family:'DM Sans',Arial,sans-serif;font-size:16px;font-weight:700">Open this invoice in the SkuPadi app</div>
        <div style="font-size:11px;opacity:.8;margin-top:3px">Pay securely from your wallet · or scan the QR code in the app</div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px">
        <div style="font-size:11px;max-width:62%" class="muted">${esc(c.invoiceFooter || '')}</div>
        <div style="text-align:center">
          <div style="font-family:'Brush Script MT',cursive;font-size:18px;color:${accent};border-bottom:1px solid #d1d5db;padding-bottom:3px">${esc(sig.name || '')}</div>
          <div style="font-size:10px;margin-top:3px" class="muted">${esc(sig.title || '')}</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:24px;padding-top:12px;border-top:1px dashed #d1d5db;font-size:10px" class="muted">
        <div>Scan in-app to verify authenticity</div>
        <div>Powered by SkuPadi</div>
      </div>
    </div>`;
  return shell(`Invoice ${invoice.id}`, body);
}

// ── Receipt PDF ──────────────────────────────────────────────────────────────
export function receiptHtml({ receipt, config }) {
  const c = config || {};
  const accent = c.accent || '#081C48';
  const rc = c.receipt || {};
  const showBalance = rc.showBalance !== false;

  const rows = [
    ['Student', `${receipt.studentName} · ${receipt.cls}`],
    ['Paid by', receipt.guardian],
    ['For invoice', receipt.invoiceId],
    ['Method', receipt.method || 'Parent app · wallet'],
    ['Date', dateStr(receipt.at)],
  ].map(([k, v]) => `<tr><td style="padding:4px 0" class="muted">${esc(k)}</td><td style="padding:4px 0;text-align:right;font-weight:500">${esc(v)}</td></tr>`).join('');

  const body = `
    ${watermarkMarkup(c)}
    <div style="position:relative;z-index:1;max-width:420px;margin:0 auto;text-align:center">
      <div style="display:flex;justify-content:center;margin-bottom:14px">${logoMarkup(c, 46)}</div>
      <div style="width:42px;height:42px;border-radius:50%;background:#e8f4ef;color:#1d7a52;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:22px">✓</div>
      <div style="font-family:'DM Sans',Arial,sans-serif;font-weight:700;font-size:20px">Payment received</div>
      <div style="font-size:12px;margin:6px 0 16px" class="muted">${esc(rc.thankYou || 'Thank you for your payment.')}</div>
      <div style="font-family:'DM Sans',Arial,sans-serif;font-weight:700;font-size:30px;color:${accent}">${naira(receipt.amount)}</div>
      <div style="font-size:12px;margin-bottom:16px" class="muted">${esc(receipt.id)}</div>
      <table style="font-size:13px;text-align:left;background:#f9fafb;border-radius:8px;padding:14px">
        <tbody>${rows}
        ${showBalance ? `<tr style="border-top:1px solid #e5e7eb"><td style="padding:6px 0 2px" class="muted">Balance remaining</td><td style="padding:6px 0 2px;text-align:right;font-weight:700;color:${receipt.balanceAfter > 0 ? '#c0392b' : '#1d7a52'}">${naira(receipt.balanceAfter)}</td></tr>` : ''}
        </tbody>
      </table>
      <div style="font-size:10px;margin-top:14px" class="muted">${esc(rc.footer || 'Keep this receipt for your records.')}</div>
      <div style="font-size:10px;margin-top:10px;padding-top:10px;border-top:1px dashed #d1d5db" class="muted">Powered by SkuPadi</div>
    </div>`;
  return shell(`Receipt ${receipt.id}`, body);
}

// ── Open + print ──────────────────────────────────────────────────────────────
function printDoc(html) {
  // Use a hidden iframe so we don't navigate away; print prompts save-as-PDF.
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0'; frame.style.bottom = '0';
  frame.style.width = '0'; frame.style.height = '0'; frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentWindow!.document;
  doc.open(); doc.write(html); doc.close();
  // cleanup after print dialog
  setTimeout(() => { try { document.body.removeChild(frame); } catch (e) {} }, 60000);
}

export function downloadInvoicePdf(args) { printDoc(invoiceHtml(args)); }
export function downloadReceiptPdf(args) { printDoc(receiptHtml(args)); }

// ── Payout receipt ───────────────────────────────────────────────────────────
export function payoutReceiptHtml({ payout, schoolName = 'Greenfield College International', bankName = 'Wema Bank' }: any) {
  const f = payout.fees || {};
  const esc = (s: any) => String(s == null ? '' : s).replace(/[&<>"]/g, (c: string) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c] ?? c));
  const naira = (n: number) => '₦' + Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
  const dest = payout.destination || {};
  const row = (label: string, val: string, opts: any = {}) =>
    `<tr><td style="padding:6px 0;color:#667;${opts.indent ? 'padding-left:16px;' : ''}">${esc(label)}</td><td style="padding:6px 0;text-align:right;font-weight:${opts.bold ? 700 : 500};${opts.color ? `color:${opts.color};` : ''}">${esc(val)}</td></tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Payout receipt ${esc(payout.reference)}</title>
  <style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0a1f44;max-width:560px;margin:32px auto;padding:0 20px}
  h1{font-size:18px;margin:0}.muted{color:#667;font-size:12px}table{width:100%;border-collapse:collapse;font-size:13px}
  .hr{border-top:1px solid #e3e8f0;margin:6px 0}.badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #081C48;padding-bottom:14px;margin-bottom:16px}</style></head>
  <body>
    <div class="head"><div><h1>${esc(schoolName)}</h1><div class="muted">Payout receipt</div></div>
      <div style="text-align:right"><div class="badge" style="background:#e8f4ef;color:#1a7a4f">${esc((payout.status || 'settled').toUpperCase())}</div>
      <div class="muted" style="margin-top:6px;font-family:monospace">${esc(payout.reference)}</div></div></div>
    <table>
      ${row('Date', new Date(payout.at).toLocaleString('en-NG'))}
      ${row('Destination', `${esc(dest.name || schoolName)}`)}
      ${row('Account', `${esc(dest.account || '0123456780')} · ${esc(dest.bank || bankName)}`)}
    </table>
    <div class="hr"></div>
    <table>
      ${row('Payout amount', naira(f.amount ?? payout.amount), { bold: true })}
      ${row('Processing fee', '− ' + naira(f.processingFee), { indent: true, color: '#c0392b' })}
      ${f.statutoryFee ? row('Statutory levy (EMTL)', '− ' + naira(f.statutoryFee), { indent: true, color: '#c0392b' }) : ''}
      ${f.vat ? row('VAT (7.5% on processing fee)', '− ' + naira(f.vat), { indent: true, color: '#c0392b' }) : ''}
    </table>
    <div class="hr"></div>
    <table>${row('Total debited from wallet', naira(f.totalDebit ?? payout.gross), { bold: true })}</table>
    <p class="muted" style="margin-top:20px">Statutory levy (₦50) applies to payouts of ₦10,000 and above; the ₦100 processing fee and 7.5% VAT apply to every payout. This receipt is system-generated and itemises all statutory charges. Reference ${esc(payout.reference)} can be traced in your settlement account statement.</p>
    <p class="muted" style="text-align:center;margin-top:24px">Powered by SkuPadi</p>
  </body></html>`;
}
export function downloadPayoutReceiptPdf(args) { printDoc(payoutReceiptHtml(args)); }
