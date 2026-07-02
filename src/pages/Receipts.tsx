import { useState, useMemo } from 'react';
import type { Receipt } from '../types';
import { fmt, fmtDate } from '../utils/formatting';
import { Modal, EmptyState } from '../components/ui/index';
import ReceiptDoc from '../components/ReceiptDoc';
import RefundModal from '../components/RefundModal';
import { downloadReceiptPdf } from '../utils/pdf';

interface ReceiptsProps {
  receipts?: Receipt[];
  config?: any;
  onResend?: (...a: any[]) => void;
  onRefund?: (...a: any[]) => void;
  refundedAmount: (...a: any[]) => number;
  availableBalance?: number;
  role: string;
}
export default function ReceiptsPage({ receipts = [], config, onResend, onRefund, refundedAmount, availableBalance, role }: ReceiptsProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<any>(null);
  const [refunding, setRefunding] = useState<any>(null);
  const [toast, setToast] = useState<any>(null);
  const canResend = role === 'owner' || role === 'bursar';
  const canRefund = role === 'owner';   // refunds move money OUT — owner authorises
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2600); }
  const refunded = (id) => (refundedAmount ? refundedAmount(id) : 0);

  const sorted = useMemo(
    () => [...receipts].sort((a, b) => (a.at < b.at ? 1 : -1)),
    [receipts],
  );
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return sorted.filter(r => !q || (r.studentName||'').toLowerCase().includes(q) || (r.guardian||'').toLowerCase().includes(q) || (r.id||'').toLowerCase().includes(q) || (r.invoiceId||'').toLowerCase().includes(q));
  }, [sorted, search]);

  const total = receipts.reduce((s, r) => s + r.amount, 0);

  return (
    <>
      <div className="stats-row-3" style={{ marginBottom: 16 }}>
        <div className="stat"><div className="stat-label">Receipts issued</div><div className="stat-val">{receipts.length}</div></div>
        <div className="stat"><div className="stat-label">Total receipted</div><div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{fmt(total)}</div></div>
        <div className="stat"><div className="stat-label">This term</div><div className="stat-val">{receipts.length}</div></div>
      </div>

      <div className="info-box" style={{ marginBottom: 16 }}>
        Every payment — full or partial — issues one numbered, immutable receipt. A student paying in installments has one receipt per payment. Receipts can be viewed and re-sent to parents at any time.
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <input className="form-input" placeholder="Search by student, guardian, receipt or invoice number…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="receipt" message={search ? 'No receipts match your search.' : 'No receipts yet. They’re issued automatically when a payment is recorded.'} />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Receipt</th><th>Student</th><th>Paid by</th><th>Amount</th><th>Balance after</th><th>Date</th></tr></thead>
              <tbody>
                {filtered.map(r => {
                  const ref = refunded(r.id);
                  return (
                  <tr key={r.id} onClick={() => setOpen(r)} style={{ cursor: 'pointer' }}>
                    <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 12 }}>{r.id}{ref > 0 && <span className="badge badge-coral" style={{ marginLeft: 6, fontSize: 10 }}>{ref >= r.amount ? 'Refunded' : 'Part refunded'}</span>}</td>
                    <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{r.studentName}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.cls} · {r.invoiceId}</div></td>
                    <td style={{ textAlign: 'left', fontSize: 12 }}>{r.guardian}</td>
                    <td style={{ fontWeight: 700, color: 'var(--forest-mid)' }}>{fmt(r.amount)}</td>
                    <td style={{ fontWeight: 500, color: r.balanceAfter > 0 ? 'var(--coral)' : 'var(--muted)' }}>{fmt(r.balanceAfter)}</td>
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(r.at)}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {open && (
        <Modal title={`Receipt ${open.id}`} onClose={() => setOpen(null)} footer={
          <>
            <button className="btn btn-outline" onClick={() => setOpen(null)}>Close</button>
            <button className="btn btn-outline" onClick={() => downloadReceiptPdf({ receipt: open, config })}>Download PDF</button>
            {canResend && onResend && <button className="btn btn-outline" onClick={() => { onResend(open); flash(`Receipt re-sent to ${open.guardian}`); }}>Re-send</button>}
            {canRefund && onRefund && refunded(open.id) < open.amount && <button className="btn btn-primary" onClick={() => { setRefunding(open); setOpen(null); }}>Refund</button>}
          </>
        }>
          <ReceiptDoc receipt={open} config={config} />
        </Modal>
      )}

      {refunding && (
        <RefundModal
          receipt={refunding}
          alreadyRefunded={refunded(refunding.id)}
          availableBalance={availableBalance}
          onConfirm={(payload) => { onRefund?.(refunding, payload); flash(`${payload.methodLabel} of ${fmt(payload.amount)} authorised`); setRefunding(null); }}
          onClose={() => setRefunding(null)}
        />
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}
