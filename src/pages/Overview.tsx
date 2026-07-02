import Icon from '../components/Icon';
import type { Fee, Student, DiscountMap, Levy, Transaction, Service, Enrolments, Bill, Invoice } from '../types';
import { useMemo, useState } from 'react';
import { CLASSES, BANK_NAME } from '../constants';
import { fmt, fmtDate } from '../utils/formatting';
import { BillPreviewModal } from '../components/BillPreview';
import { StatCard } from '../components/ui/index';
import { CollectionProgress, CollectionsOverTime, RevenueByType } from './OverviewCharts';

interface OverviewProps {
  fees: Fee[];
  students: Student[];
  discounts: DiscountMap;
  plans: any[];
  levies: Levy[];
  transactions: Transaction[];
  setPage: (page: string) => void;
  services: Service[];
  enrolments: Enrolments;
  billFor: (student: Student, term?: string) => Bill;
  role: string;
  termOpen?: boolean;
  onOpenTermWizard: () => void;
  simulatePayment: (invId: string, amount?: number) => void;
  onSendReminder: (student: Student) => void;
  invoices: Invoice[];
  invoiceBranding?: any;
  terms?: any[];
  activeTerm?: any;
  tier?: number;
  tierProgress?: any;
}
export default function OverviewPage({ fees, students, discounts, plans, levies, transactions, setPage, services, enrolments, billFor, role, termOpen, onOpenTermWizard, simulatePayment, onSendReminder, invoices, invoiceBranding, terms = [], activeTerm, tier, tierProgress }: OverviewProps) {
  const [viewing, setViewing] = useState<any>(null);
  const [termId, setTermId] = useState(activeTerm?.id || null);
  const selectedTerm = terms.find(t => t.id === termId) || activeTerm;
  const isActive = selectedTerm?.id === activeTerm?.id;
  const enriched = useMemo(() => students.map(s => {
    const bill    = billFor(s);
    const balance = bill.total - s.paid;
    const status  = s.paid >= bill.total ? 'paid' : s.paid > 0 ? 'partial' : 'unpaid';
    return { ...s, totalDue: bill.total, balance, status };
  }), [students, billFor]);

  const liveDue    = enriched.reduce((s, x) => s + x.totalDue, 0);
  const livePaid   = enriched.reduce((s, x) => s + x.paid, 0);

  // Headline figures follow the selected term: live for the active term,
  // the frozen closing summary for a closed term.
  const totalDue    = isActive ? liveDue  : (selectedTerm?.summary?.billed    ?? 0);
  const totalPaid   = isActive ? livePaid : (selectedTerm?.summary?.collected ?? 0);
  const totalBal    = isActive ? (liveDue - livePaid) : (selectedTerm?.summary?.arrearsOut ?? 0);
  const collRate    = isActive ? (liveDue > 0 ? Math.round(livePaid / liveDue * 100) : 0) : (selectedTerm?.summary?.rate ?? 0);
  const txVol       = transactions.reduce((s, t) => s + t.amount, 0);

  const byClass = CLASSES.map(cls => {
    const ss  = enriched.filter(s => s.cls === cls);
    const due  = ss.reduce((s, x) => s + x.totalDue, 0);
    const paid = ss.reduce((s, x) => s + x.paid, 0);
    return { cls, due, paid, pct: due > 0 ? Math.round(paid / due * 100) : 0 };
  });

  const recent = [...transactions]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 5);

  const allDefaulters = enriched
    .filter(s => s.status !== 'paid' && !['withdrawn', 'graduated'].includes(s.lifecycle ?? ''))
    .sort((a, b) => (b.balance - a.balance));
  const defaulters = allDefaulters.slice(0, 5);   // dashboard preview: top few, not the full list
  const moreCount = allDefaulters.length - defaulters.length;

  // ── Chart data (live now; backend-shaped for later integration) ───────────
  // Time-series: payments [{date, amount}]. Backend: GET payments?term=…
  const payments = useMemo(
    () => transactions.filter(t => t.status === 'confirmed').map(t => ({ date: t.date, amount: t.amount })),
    [transactions]);

  // Revenue by invoice type. Backend: GET invoices/summary?term=… → {essential,services,levy}.
  // Derive from issued invoices when present; otherwise fall back to the live
  // ledger split so the chart is meaningful even before invoices are generated.
  const revenueByType = useMemo(() => {
    const iv = (invoices || []).filter(i => isActive);
    if (iv.length > 0) {
      return iv.reduce((acc, i) => {
        const k = i.type || 'essential';
        acc[k] = (acc[k] || 0) + (i.totalDue || 0);
        return acc;
      }, { essential: 0, services: 0, levy: 0 });
    }
    // fallback: split the live bills by component
    return enriched.reduce((acc, s) => {
      const b = billFor(s);
      acc.essential += Math.max(0, (b.subtotal || 0) - (b.totalDeductions || 0));
      acc.services  += b.totalServices || 0;
      acc.levy      += b.totalLevies || 0;
      return acc;
    }, { essential: 0, services: 0, levy: 0 });
  }, [invoices, enriched, billFor, isActive]);

  return (
    <>
      {/* Term-open banner — owner only, until the term is opened */}
      {role === 'owner' && !termOpen && (
        <div style={{ background: 'linear-gradient(135deg, var(--forest) 0%, var(--forest-mid) 100%)', borderRadius: 12, padding: '18px 22px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16, color: '#fff' }}>
          <div style={{ color: '#fff' }}><Icon name='calendar' size={26} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 16 }}>Open the new term</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>Review fees and the discount policy, preview expected collection, then generate bills for all students.</div>
          </div>
          <button className="btn" style={{ background: '#fff', color: 'var(--forest)', fontWeight: 600 }} onClick={onOpenTermWizard}>Open term <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
        </div>
      )}
      {role === 'owner' && termOpen && (
        <div style={{ background: 'var(--forest-light)', border: '1px solid var(--forest-mid)', borderRadius: 10, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="badge badge-green">Term open</span>
          <span style={{ fontSize: 13, color: 'var(--forest-mid)' }}>Bills generated and draft invoices created. Send them from the Invoices tab.</span>
        </div>
      )}

      {/* Term selector — the school reasons by term, not by rolling date windows */}
      {terms.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>Showing</span>
          <select className="form-input" style={{ width: 'auto', minWidth: 220 }} value={termId || ''} onChange={e => setTermId(e.target.value)}>
            {terms.map(t => <option key={t.id} value={t.id}>{t.label}{t.state === 'active' ? ' (current)' : ''}</option>)}
          </select>
          {!isActive && <span className="badge badge-gray">Closed term · frozen summary</span>}
        </div>
      )}

      {/* Top stats */}
      <div className="stats-row">
        <StatCard label="Collected this term" value={fmt(totalPaid)} color="var(--forest-mid)"
          icon="money" tone="forest" sub={`${collRate}% of total billed`}
          trend={{ dir: 'up', value: '8%' }} />
        <StatCard label="Outstanding balance" value={fmt(totalBal)} color="var(--coral)"
          icon="payout" tone="coral" sub={`${allDefaulters.length} students with balance`}
          trend={{ dir: 'down', value: '3%' }} />
        <StatCard label="Transactions" value={transactions.length} color="var(--sky)"
          icon="card" tone="sky" sub={`${fmt(txVol)} total volume`} />
        <StatCard label="Active extra charges" value={levies.filter(l => l.status === 'active').length} color="var(--amber)"
          icon="pin" tone="amber" sub="This term" />
      </div>

      {/* Tier-upgrade nudge — points the owner to the next tier and the gap */}
      {role === 'owner' && tierProgress && !tierProgress.complete && tierProgress.nextTier && (() => {
        const remaining = tierProgress.total - tierProgress.done;
        const nextItem = tierProgress.items.find((i: any) => i.status !== 'verified');
        return (
          <div className="card" style={{ marginBottom: 16, borderColor: 'var(--forest-mid)' }}>
            <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--forest-light)', color: 'var(--forest-mid)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="shield" size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Upgrade to Tier {tierProgress.nextTier} — {tierProgress.nextLimit === Infinity ? 'unlimited collections & payouts' : `collect up to ${fmt(tierProgress.nextLimit)}`}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                  {remaining === 1 && nextItem
                    ? <>Just one step left: <strong>{nextItem.label}</strong>.</>
                    : <>{remaining} steps left. Next: <strong>{nextItem?.label}</strong>.</>}
                </div>
                {/* mini progress */}
                <div style={{ height: 5, borderRadius: 3, background: 'var(--forest-light)', overflow: 'hidden', marginTop: 8, maxWidth: 260 }}>
                  <div style={{ width: `${(tierProgress.done / tierProgress.total) * 100}%`, height: '100%', background: 'var(--forest)' }} />
                </div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setPage('verification')}>
                See what’s left
              </button>
            </div>
          </div>
        );
      })()}

      {isActive && (
        <>
          <div style={{ marginBottom: 16 }}>
            <CollectionProgress billed={totalDue} collected={totalPaid} />
          </div>
          <div className="two-col" style={{ marginBottom: 16 }}>
            <CollectionsOverTime payments={payments} billed={totalDue} />
            <RevenueByType essential={revenueByType.essential} services={revenueByType.services} levy={revenueByType.levy} />
          </div>
        </>
      )}

      {isActive ? (<>
      <div className="two-col" style={{ marginBottom: 16 }}>
        {/* Collection progress by class */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Collection by class</span>
            <span className="badge badge-sky">Third term 2025</span>
          </div>
          <div className="card-body">
            {byClass.map(({ cls, due, paid, pct }) => (
              <div key={cls} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{cls}</span>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {fmt(paid)} / {fmt(due)} ·{' '}
                    <strong style={{ color: pct >= 100 ? 'var(--forest-mid)' : pct > 50 ? 'var(--amber)' : 'var(--coral)' }}>
                      {pct}%
                    </strong>
                  </span>
                </div>
                <div style={{ background: '#e8f4ef', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 4, transition: 'width .3s',
                    width: pct + '%',
                    background: pct >= 100 ? 'var(--forest-mid)' : pct > 50 ? 'var(--amber)' : 'var(--coral)',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div>
          {/* Paystack account info */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <span className="card-title">Paystack · {BANK_NAME}</span>
              <span className="badge badge-green">Active</span>
            </div>
            <div className="card-body">
              <div style={{
                background: 'linear-gradient(135deg, var(--forest) 0%, var(--forest-mid) 100%)',
                borderRadius: 8, padding: 16, color: '#fff', marginBottom: 12,
              }}>
                <div style={{ fontSize: 11, opacity: .6, marginBottom: 4 }}>School pool account</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 20, fontWeight: 700, letterSpacing: '.04em' }}>
                  0123 456 780
                </div>
                <div style={{ fontSize: 12, opacity: .6, marginTop: 6 }}>Parent app · Auto-reconciled via webhook</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 2 }}>
                ✦ Each child's invoice lands in the parent app<br />
                ✦ Parent pays per child from their KYC wallet<br />
                ✦ Webhook confirms and updates the ledger<br />
                ✦ No manual reconciliation needed
              </div>
            </div>
          </div>

          {/* Recent transactions */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent transactions</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage('transactions')}>View all <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
            </div>
            <div style={{ padding: '4px 0' }}>
              {recent.map(t => {
                const s = students.find(x => x.id === t.studentId);
                return (
                  <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 18px', borderBottom: '1px solid #f3f4f6' }}>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{s?.name || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{fmtDate(t.date)} · {s?.cls}</div>
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--forest-mid)', fontSize: 13 }}>{fmt(t.amount)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Defaulter list — dashboard alert: a prioritised preview that routes to the worklist */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Defaulters — needs attention</span>
          <button className="btn btn-outline btn-sm" onClick={() => setPage('reminders')}>
            Work defaulters in Reminders →
          </button>
        </div>
        {allDefaulters.length === 0 ? (
          <div style={{ padding: '24px 18px', textAlign: 'center', color: 'var(--forest-mid)', fontWeight: 500 }}>
            All students have settled their bills this term.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Total due</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {defaulters.map(s => (
                    <tr key={s.id} onClick={() => setViewing(s)} style={{ cursor: 'pointer' }} title="Open to send a reminder or record a payment">
                      <td style={{ textAlign: 'left', fontWeight: 500 }}>{s.name}</td>
                      <td style={{ textAlign: 'left' }}>{s.cls}</td>
                      <td>{fmt(s.totalDue)}</td>
                      <td style={{ color: 'var(--forest-mid)', fontWeight: 500 }}>{fmt(s.paid)}</td>
                      <td style={{ color: 'var(--coral)', fontWeight: 600 }}>{fmt(s.balance)}</td>
                      <td>
                        <span className={`badge ${s.status === 'partial' ? 'badge-amber' : 'badge-coral'}`}>
                          {s.status === 'partial' ? 'Partial' : 'Unpaid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--muted)' }}>
              <span>{moreCount > 0 ? `Showing the ${defaulters.length} largest balances · ${moreCount} more` : `${allDefaulters.length} families with a balance`}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage('reminders')}>See all &amp; chase <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
            </div>
          </>
        )}
      </div>
      </>) : (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '32px 20px' }}>
            <div style={{ color: 'var(--muted)', marginBottom: 8 }}><Icon name="calendar" size={28} /></div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{selectedTerm?.label} is closed</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 420, margin: '0 auto' }}>
              The figures above are this term’s frozen closing summary. Per-student breakdowns and the defaulter worklist apply to the current term — switch back to {activeTerm?.label} to work them.
            </div>
            <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={() => setTermId(activeTerm?.id)}><Icon name="arrow-left" size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back to current term</button>
          </div>
        </div>
      )}

      {viewing && (() => {
        const plan = plans.find(p => p.id === viewing.planId);
        const inv = (invoices || []).find(i => i.studentId === viewing.id && i.status !== 'paid');
        return (
          <BillPreviewModal
            student={viewing}
            bill={viewing.bill || billFor(viewing)}
            plan={plan}
            levies={levies}
            role={role}
            config={invoiceBranding}
            onRecordPayment={inv && simulatePayment ? () => { simulatePayment(inv.id); setViewing(null); } : null}
            onSendReminder={onSendReminder ? () => onSendReminder(viewing) : null}
            onClose={() => setViewing(null)}
          />
        );
      })()}
    </>
  );
}
