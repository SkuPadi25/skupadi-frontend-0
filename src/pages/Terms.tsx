import { fmt, fmtDate } from '../utils/formatting';
import Icon from "../components/Icon";
import { EmptyState } from '../components/ui/index';

export default function TermsPage({ terms = [], activeTerm, nextTerm, onCloseTerm, role }: any) {
  const canClose = role === 'owner';
  const closed = terms.filter(t => t.state === 'closed').sort((a, b) => (a.closedAt < b.closedAt ? 1 : -1));

  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        A school runs a continuous timeline of terms. Closing a term freezes it as history and carries each student’s unpaid balance forward to the next term. This is where you see past terms and roll into the next.
      </div>

      {/* Active term */}
      {activeTerm && (
        <div className="card">
          <div className="card-header">
            <div><span className="card-title">{activeTerm.label}</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>Active term · in progress</div></div>
            <span className="badge badge-green">Active</span>
          </div>
          <div className="card-body">
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
              When this term ends, close it to freeze its records and carry outstanding balances forward
              {nextTerm ? ` to ${nextTerm.label}` : ''}.
            </p>
            {canClose && nextTerm && (
              <button className="btn btn-primary" onClick={onCloseTerm}>Close {activeTerm.label} &amp; roll forward <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>
            )}
            {canClose && !nextTerm && <div style={{ fontSize: 12, color: 'var(--muted)' }}>This is the last term in the configured sequence.</div>}
            {!canClose && <div style={{ fontSize: 12, color: 'var(--muted)' }}>Only the owner can close a term.</div>}
          </div>
        </div>
      )}

      {/* History */}
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', margin: '20px 0 10px' }}>Closed terms</div>
      {closed.length === 0 ? (
        <EmptyState icon="calendar" message="No closed terms yet. Past terms appear here once closed." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Term</th><th>Billed</th><th>Collected</th><th>Rate</th><th>Carried forward</th><th>Closed</th></tr></thead>
              <tbody>
                {closed.map(t => (
                  <tr key={t.id}>
                    <td style={{ textAlign: 'left', fontWeight: 500 }}>{t.label}</td>
                    <td>{fmt(t.summary?.billed || 0)}</td>
                    <td style={{ color: 'var(--forest-mid)', fontWeight: 500 }}>{fmt(t.summary?.collected || 0)}</td>
                    <td><span className={`badge ${(t.summary?.rate || 0) >= 90 ? 'badge-green' : (t.summary?.rate || 0) >= 75 ? 'badge-amber' : 'badge-coral'}`}>{t.summary?.rate || 0}%</span></td>
                    <td style={{ color: 'var(--coral)', fontWeight: 500 }}>{fmt(t.summary?.arrearsOut || 0)}</td>
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>{t.closedAt ? fmtDate(t.closedAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
