import Icon from '../components/Icon';
import { useState } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { CAN } from '../constants';
import { EmptyState } from '../components/ui/index';

const EXC_META = {
  webhook_no_settlement: { icon: 'warning', tone: 'coral',  action: 'Investigate' },
  amount_mismatch:       { icon: 'scale', tone: 'amber',  action: 'Resolve' },
  possible_duplicate:    { icon: '⧉',  tone: 'amber',  action: 'Review' },
  settlement_no_record:  { icon: 'help', tone: 'sky',    action: 'Match manually' },
};

export default function ReconciliationPage({
  role,
  matched, pending, exceptions, matchedTotal, pendingTotal, exceptionTotal,
  txnCount, matchRate, resolveException, lastRun, rerun,
}: any) {
  const [toast, setToast] = useState<any>(null);
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2400); }

  const canResolve = CAN.reconcileResolve(role);

  // Owner + accountant can reconcile; bursar sees it read-only in this demo.
  const total = matchedTotal + pendingTotal + exceptionTotal || 1;
  const pctMatched = Math.round((matchedTotal / total) * 100);
  const pctPending = Math.round((pendingTotal / total) * 100);
  const pctExc = Math.max(0, 100 - pctMatched - pctPending);

  function resolve(e, action) {
    resolveException(e.id, action);
    flash(`${e.title} — ${action.toLowerCase()} recorded`);
  }

  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        Payments are confirmed <strong>automatically</strong> by your bank — neither you nor your staff manually approve them. Each day the system matches the platform’s records against the bank settlement file: agreeing entries <strong>auto-clear</strong>. Your only job here is to review the <strong>exceptions</strong> below — the few cases where the platform and the bank disagree.
      </div>

      {/* Top stats */}
      <div className="stats-row">
        <div className="stat">
          <div className="stat-label">Matched today</div>
          <div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{fmt(matchedTotal)}</div>
          <div className="stat-sub">{matched.length} of {txnCount} transactions</div>
        </div>
        <div className="stat">
          <div className="stat-label">Pending settlement</div>
          <div className="stat-val" style={{ color: 'var(--amber)' }}>{fmt(pendingTotal)}</div>
          <div className="stat-sub">{pending.length} in NIP cycle (T+1)</div>
        </div>
        <div className="stat">
          <div className="stat-label">Unreconciled</div>
          <div className="stat-val" style={{ color: 'var(--coral)' }}>{fmt(exceptionTotal)}</div>
          <div className="stat-sub">{exceptions.length} need review</div>
        </div>
        <div className="stat">
          <div className="stat-label">Match rate</div>
          <div className="stat-val">{matchRate}%</div>
          <div className="stat-sub">30-day avg 98.7%</div>
        </div>
      </div>

      {/* Settlement health */}
      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Today's settlement health</span>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Daily match — platform ledger vs Providus settlement file · {fmtDate(lastRun)}</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => { rerun(); flash('Match re-run'); }}>↻ Re-run match</button>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', height: 30, borderRadius: 8, overflow: 'hidden', marginBottom: 10 }}>
            {pctMatched > 0 && <div style={{ width: `${pctMatched}%`, background: 'var(--forest-mid)' }} />}
            {pctPending > 0 && <div style={{ width: `${pctPending}%`, background: 'var(--amber)' }} />}
            {pctExc > 0 && <div style={{ width: `${pctExc}%`, background: 'var(--coral)' }} />}
          </div>
          <div style={{ display: 'flex', gap: 18, fontSize: 12, color: 'var(--muted)', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--forest-mid)' }} />Matched &amp; cleared — {fmt(matchedTotal)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--amber)' }} />Pending settlement — {fmt(pendingTotal)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--coral)' }} />Unreconciled — {fmt(exceptionTotal)}</span>
          </div>
        </div>
      </div>

      {/* Exception queue */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Exception queue — needs review</span>
          <span className={`badge ${exceptions.length ? 'badge-coral' : 'badge-green'}`}>{exceptions.length} items</span>
        </div>
        {!canResolve && exceptions.length > 0 && (
          <div style={{ padding: '8px 18px', fontSize: 12, color: 'var(--muted)', background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
            You can view reconciliation status. Resolving exceptions is limited to the Owner and Accountant.
          </div>
        )}
        {exceptions.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--forest-mid)', fontWeight: 500 }}>
            ✓ All exceptions resolved. Every naira reconciles.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Issue</th><th>Platform</th><th>Bank</th><th>Difference</th><th></th></tr>
              </thead>
              <tbody>
                {exceptions.map(e => {
                  const m = EXC_META[e.type];
                  return (
                    <tr key={e.id}>
                      <td style={{ textAlign: 'left' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={`badge badge-${m.tone === 'coral' ? 'coral' : m.tone === 'amber' ? 'amber' : 'sky'}`}><Icon name={m.icon} size={12} /> {e.title}</span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4, fontFamily: 'monospace' }}>{e.ref} · {e.payer}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2, maxWidth: 360 }}>{e.note}</div>
                      </td>
                      <td>{e.platform != null ? fmt(e.platform) : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                      <td>{e.bank != null ? fmt(e.bank) : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                      <td style={{ color: 'var(--coral)', fontWeight: 600 }}>{e.diff ? fmt(e.diff) : '—'}</td>
                      <td>
                        {canResolve
                          ? <button className="btn btn-outline btn-sm" onClick={() => resolve(e, m.action)}>{m.action}</button>
                          : <span style={{ fontSize: 11, color: 'var(--muted)' }}>read-only</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Matched */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Matched &amp; settled today</span>
          <span className="badge badge-green">✓ auto-reconciled</span>
        </div>
        {matched.length === 0 ? (
          <EmptyState icon="check" message="No matched settlements yet." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Parent</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {matched.map((r, i) => (
                  <tr key={r.ref + i}>
                    <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 12, color: 'var(--muted)' }}>{r.ref}</td>
                    <td style={{ textAlign: 'left' }}>{r.payer}</td>
                    <td style={{ fontWeight: 500 }}>{fmt(r.amount)}</td>
                    <td><span className="badge badge-green">Cleared</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pending settlement — in NIP cycle</span>
            <span className="badge badge-amber">T+1 expected</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Parent</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {pending.map((r, i) => (
                  <tr key={r.ref + i}>
                    <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 11, color: 'var(--muted)' }}>{r.ref}</td>
                    <td style={{ textAlign: 'left' }}>{r.payer}</td>
                    <td style={{ fontWeight: 500 }}>{fmt(r.amount)}</td>
                    <td><span className="badge badge-amber">Clearing</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 300 }}>
          ✓ {toast}
        </div>
      )}
    </>
  );
}
