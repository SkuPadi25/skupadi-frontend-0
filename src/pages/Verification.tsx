import { fmtDate, fmt } from '../utils/formatting';
import Icon from '../components/Icon';

function StatusRow({ item }: any) {
  const verified = item.status === 'verified';
  const rejected = item.status === 'rejected';
  const tone = verified ? 'forest-mid' : rejected ? 'coral' : '#92610a';
  const bg = verified ? 'var(--forest-light)' : rejected ? 'var(--coral-light)' : 'var(--amber-light)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #f3f3f3' }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: bg, color: tone, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name={verified ? 'check' : 'warning'} size={15} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{item.label}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
          {verified ? `Verified ${fmtDate(item.at)}` : rejected ? 'Rejected — action needed' : 'Awaiting verification'}
          {item.ref && <span> · {item.ref}</span>}
          {item.expires && <span> · expires {fmtDate(item.expires)}</span>}
        </div>
      </div>
      <span className={`badge ${verified ? 'badge-green' : rejected ? 'badge-coral' : 'badge-amber'}`}>{verified ? 'Verified' : rejected ? 'Rejected' : 'Pending'}</span>
    </div>
  );
}

export default function VerificationPage({ kyb, kyc, tier, tierProgress, setPage, reverifyDue, rejectedDocs = [], TIERS, role, onSimulateReject }: any) {
  const t = TIERS[tier];

  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        Your regulatory verification record. For your security, only verification <strong>status</strong> is shown here — never the underlying identity numbers or documents. Access to this page is logged.
      </div>

      {/* Rejection action items — surfaced first, because they require action */}
      {rejectedDocs.length > 0 && (
        <div style={{ background: 'var(--coral-light)', border: '1px solid var(--coral)', borderRadius: 12, padding: '16px 18px', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--coral)', marginBottom: 8 }}>
            <Icon name="warning" size={16} /> {rejectedDocs.length} document{rejectedDocs.length > 1 ? 's' : ''} need re-submission
          </div>
          {rejectedDocs.map(d => (
            <div key={d.id} style={{ fontSize: 13, marginBottom: 6 }}>
              <strong>{d.type}:</strong> {d.rejection?.reason}
            </div>
          ))}
          <div style={{ fontSize: 12, color: 'var(--ink)', marginTop: 6 }}>
            Until resolved, your collections are limited to {t.limit === Infinity ? 'unlimited' : fmt(t.limit)}. Fix and re-upload business documents on the <strong>School profile</strong> page, and identity documents under <strong>My Profile → Identity verification</strong>.
          </div>
        </div>
      )}

      {/* Tier banner */}
      <div style={{ background: 'var(--forest)', color: '#fff', borderRadius: 12, padding: '18px 22px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Verification tier</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 22 }}>{t.label}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Collection limit</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{t.limit === Infinity ? 'Unlimited' : fmt(t.limit)}</div>
          </div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 8 }}>{t.note}</div>
        {/* tier rail */}
        <div style={{ display: 'flex', gap: 6, marginTop: 14 }}>
          {[1, 2, 3].map(n => (
            <div key={n} style={{ flex: 1, height: 5, borderRadius: 3, background: n <= tier ? '#fff' : 'rgba(255,255,255,0.25)' }} />
          ))}
        </div>
      </div>

      {/* Upgrade ladder — points the school to the NEXT tier with the exact gaps */}
      {tierProgress && !tierProgress.complete && tierProgress.nextTier && (
        <div className="card" style={{ borderColor: 'var(--forest-mid)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15 }}>
                  Upgrade to {TIERS[tierProgress.nextTier].label}
                </div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
                  Unlock {tierProgress.nextLimit === Infinity ? 'unlimited collections and payouts' : `collections up to ${fmt(tierProgress.nextLimit)}`}.
                </div>
              </div>
              <span className="badge badge-forest">{tierProgress.done} of {tierProgress.total} done</span>
            </div>

            {/* progress bar */}
            <div style={{ height: 8, borderRadius: 5, background: 'var(--forest-light)', overflow: 'hidden', margin: '14px 0 4px' }}>
              <div style={{ width: `${(tierProgress.done / tierProgress.total) * 100}%`, height: '100%', background: 'var(--forest)', borderRadius: 5, transition: 'width .4s ease' }} />
            </div>

            {tierProgress.hasRejection && (
              <div style={{ fontSize: 12, color: 'var(--coral)', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="warning" size={13} /> A submitted item was rejected — fix it below to continue.
              </div>
            )}

            {/* checklist — done items reassure, unmet items are the actionable focus */}
            <div style={{ marginTop: 12 }}>
              {tierProgress.items.map(it => {
                const done = it.status === 'verified';
                const rejected = it.status === 'rejected';
                const pending = it.status === 'pending';
                return (
                  <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: '1px solid #f3f3f3' }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: done ? 'var(--green-light)' : rejected ? 'var(--coral-light)' : 'var(--bg)',
                      color: done ? 'var(--green)' : rejected ? 'var(--coral)' : 'var(--muted)' }}>
                      <Icon name={done ? 'check' : rejected ? 'warning' : 'dot'} size={done || rejected ? 12 : 8} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: done ? 400 : 500, color: done ? 'var(--muted)' : 'var(--ink)', textDecoration: done ? 'none' : 'none' }}>{it.label}</div>
                      {!done && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{pending ? 'Submitted — pending verification' : rejected ? 'Rejected — re-submit' : it.where}</div>}
                    </div>
                    {done
                      ? <span className="badge badge-green">Done</span>
                      : pending
                        ? <span className="badge badge-amber">Pending</span>
                        : <button className="btn btn-outline btn-sm" onClick={() => setPage?.(it.page)}>Complete</button>}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12 }}>
              Complete the remaining {tierProgress.total - tierProgress.done === 1 ? 'item' : `${tierProgress.total - tierProgress.done} items`} and you’ll be upgraded to {TIERS[tierProgress.nextTier].label} automatically — no application needed.
            </div>
          </div>
        </div>
      )}

      {tierProgress && tierProgress.complete && (
        <div className="card" style={{ borderColor: 'var(--green)' }}>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--green)' }}><Icon name="check" size={22} /></span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Fully verified — Tier 3</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Your school has completed all verification. Unlimited collections and payouts are enabled.</div>
            </div>
          </div>
        </div>
      )}

      {reverifyDue.length > 0 && (
        <div className="warn-box" style={{ marginBottom: 16 }}>
          {reverifyDue.length} document{reverifyDue.length > 1 ? 's' : ''} expiring soon and will need re-verification: {reverifyDue.map(r => r.label).join(', ')}.
        </div>
      )}

      {/* KYB */}
      <div className="card">
        <div className="card-header"><span className="card-title">Business verification (KYB)</span><span className="badge badge-gray">School</span></div>
        <div className="card-body">
          {Object.entries(kyb).map(([k, item]) => <StatusRow key={k} item={item} />)}
        </div>
      </div>

      {/* KYC */}
      <div className="card">
        <div className="card-header"><span className="card-title">Owner identity (KYC)</span><span className="badge badge-gray">Proprietor</span></div>
        <div className="card-body">
          {Object.entries(kyc).map(([k, item]) => <StatusRow key={k} item={item} />)}
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12, lineHeight: 1.6 }}>
            Identity values (BVN, NIN, photo ID, liveness scan) are encrypted and never displayed. To update a pending item, contact support — sensitive re-submission happens through a secure channel, not this dashboard.
          </div>
        </div>
      </div>

      {/* Demo control — stands in for the platform operator's review console */}
      {onSimulateReject && (
        <div className="card" style={{ borderStyle: 'dashed' }}>
          <div className="card-header"><span className="card-title" style={{ color: 'var(--muted)' }}>Demo · operator review console</span></div>
          <div className="card-body">
            <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>In production, the platform’s compliance team reviews and can reject a document with a reason. Simulate a rejection to see how it surfaces to the school:</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-outline btn-sm" onClick={() => onSimulateReject('doc-moe', 'The Ministry of Education licence has expired. Please upload your current, valid licence.')}>Reject MoE licence</button>
              <button className="btn btn-outline btn-sm" onClick={() => onSimulateReject('doc-id', 'The photo ID is blurry and the document number is unreadable. Please re-upload a clear image.')}>Reject owner ID</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
