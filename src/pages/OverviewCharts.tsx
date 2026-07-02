import { useState, useMemo } from 'react';
import { fmt } from '../utils/formatting';

/**
 * Overview charts — pure SVG, no external charting dependency.
 *
 * Every chart consumes data shapes that the backend will provide once
 * integrated. The derivation helpers below describe exactly what the API
 * should return; until then they compute from live in-memory state. When all
 * seed data is removed, each chart renders a purpose-built empty state.
 */

const BRAND = 'var(--forest)';
const BRAND_MID = 'var(--forest-mid)';
const GREEN = 'var(--green)';
const AMBER = 'var(--amber)';
const CORAL = 'var(--coral)';

function ChartCard({ title, subtitle, children, right }: any) {
  return (
    <div className="card" style={{ margin: 0 }}>
      <div className="card-header">
        <div>
          <div className="card-title">{title}</div>
          {subtitle && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{subtitle}</div>}
        </div>
        {right}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

function EmptyChart({ message }: any) {
  return (
    <div style={{ height: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--muted)' }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.5 }}>
        <path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" />
      </svg>
      <div style={{ fontSize: 13, textAlign: 'center', maxWidth: 280 }}>{message}</div>
    </div>
  );
}

/* ── 1. Collection progress (hero) ───────────────────────────────────────────
 * Backend shape: { billed: number, collected: number }
 */
export function CollectionProgress({ billed, collected }: any) {
  const pct = billed > 0 ? Math.min(100, Math.round((collected / billed) * 100)) : 0;
  const outstanding = Math.max(0, billed - collected);

  if (billed <= 0) {
    return (
      <ChartCard title="Collection progress" subtitle="How much of this term’s bills you’ve collected">
        <EmptyChart message="No bills issued yet this term. Once you open the term and generate bills, your collection progress appears here." />
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Collection progress" subtitle="How much of this term’s bills you’ve collected">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
        <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 30, color: BRAND }}>{pct}%</span>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>collected</span>
      </div>
      <div style={{ height: 14, borderRadius: 8, background: 'var(--forest-light)', overflow: 'hidden', position: 'relative' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: BRAND, borderRadius: 8, transition: 'width .4s ease' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12 }}>
        <span><span style={{ color: GREEN, fontWeight: 700 }}>{fmt(collected)}</span> <span style={{ color: 'var(--muted)' }}>collected</span></span>
        <span><span style={{ color: CORAL, fontWeight: 700 }}>{fmt(outstanding)}</span> <span style={{ color: 'var(--muted)' }}>outstanding</span></span>
        <span><span style={{ fontWeight: 700 }}>{fmt(billed)}</span> <span style={{ color: 'var(--muted)' }}>billed</span></span>
      </div>
    </ChartCard>
  );
}

/* ── 2. Cumulative collections over time (area) ──────────────────────────────
 * Backend shape: [{ date: 'YYYY-MM-DD', amount: number }, ...] (payments)
 * We accumulate into a running total and plot against the billed ceiling.
 */
export function CollectionsOverTime({ payments = [], billed = 0 }: any) {
  const [hover, setHover] = useState<any>(null);

  const series = useMemo(() => {
    const sorted = [...payments].filter(p => p.date && p.amount > 0).sort((a, b) => +new Date(a.date) - +new Date(b.date));
    let run = 0;
    return sorted.map(p => { run += p.amount; return { date: p.date, cumulative: run }; });
  }, [payments]);

  if (series.length < 2) {
    return (
      <ChartCard title="Collections over time" subtitle="Cumulative payments received this term">
        <EmptyChart message={series.length === 0
          ? 'No payments recorded yet. As parents pay, the collection curve builds here — showing your momentum through the term.'
          : 'Only one payment so far. The trend line appears once a few more payments come in.'} />
      </ChartCard>
    );
  }

  const W = 520, H = 180, padL = 8, padR = 8, padT = 12, padB = 24;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const maxY = Math.max(billed, series[series.length - 1].cumulative);
  const t0 = new Date(series[0].date).getTime();
  const t1 = new Date(series[series.length - 1].date).getTime();
  const span = Math.max(1, t1 - t0);

  const x = (d) => padL + ((new Date(d).getTime() - t0) / span) * innerW;
  const y = (v) => padT + innerH - (v / maxY) * innerH;

  const pts = series.map(s => `${x(s.date)},${y(s.cumulative)}`).join(' ');
  const areaPath = `M ${x(series[0].date)},${padT + innerH} L ${pts.split(' ').join(' L ')} L ${x(series[series.length - 1].date)},${padT + innerH} Z`;

  const fmtDate = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });

  return (
    <ChartCard title="Collections over time" subtitle="Cumulative payments received this term">
      <div style={{ position: 'relative' }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}
          onMouseLeave={() => setHover(null)}>
          {/* billed ceiling reference */}
          {billed > 0 && (
            <>
              <line x1={padL} y1={y(billed)} x2={W - padR} y2={y(billed)} stroke="var(--border)" strokeDasharray="4 4" />
              <text x={W - padR} y={y(billed) - 4} textAnchor="end" fontSize="9" fill="var(--muted)">Billed {fmt(billed)}</text>
            </>
          )}
          <defs>
            <linearGradient id="collGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BRAND} stopOpacity="0.22" />
              <stop offset="100%" stopColor={BRAND} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#collGrad)" />
          <polyline points={pts} fill="none" stroke={BRAND} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {/* hover targets + dots */}
          {series.map((s, i) => (
            <g key={i}>
              <circle cx={x(s.date)} cy={y(s.cumulative)} r={hover === i ? 4 : 2.5} fill={BRAND} />
              <rect x={x(s.date) - (innerW / series.length) / 2} y={padT} width={innerW / series.length} height={innerH}
                fill="transparent" onMouseEnter={() => setHover(i)} style={{ cursor: 'pointer' }} />
            </g>
          ))}
          {/* x labels: first, middle, last */}
          {[0, Math.floor(series.length / 2), series.length - 1].map(i => (
            <text key={i} x={x(series[i].date)} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--muted)">{fmtDate(series[i].date)}</text>
          ))}
        </svg>
        {hover != null && (
          <div style={{ position: 'absolute', left: `${(x(series[hover].date) / W) * 100}%`, top: 0, transform: 'translateX(-50%)',
            background: 'var(--ink)', color: '#fff', padding: '5px 9px', borderRadius: 6, fontSize: 11, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 5 }}>
            <div style={{ fontWeight: 600 }}>{fmt(series[hover].cumulative)}</div>
            <div style={{ opacity: 0.7 }}>{fmtDate(series[hover].date)}</div>
          </div>
        )}
      </div>
    </ChartCard>
  );
}

/* ── 3. Revenue by type (stacked bar) ────────────────────────────────────────
 * Backend shape: { essential: number, services: number, levy: number }
 * (billed amounts per invoice type). Makes the Stage-2 split visible.
 */
export function RevenueByType({ essential = 0, services = 0, levy = 0 }: any) {
  const [hover, setHover] = useState<any>(null);
  const total = essential + services + levy;

  if (total <= 0) {
    return (
      <ChartCard title="Billed by type" subtitle="Tuition, services and extra charges">
        <EmptyChart message="No invoices issued yet. Once you bill essential fees, services and extra charges, the split appears here." />
      </ChartCard>
    );
  }

  const segs = [
    { key: 'essential', label: 'Essential fees', value: essential, color: BRAND },
    { key: 'services', label: 'Services', value: services, color: 'var(--purple)' },
    { key: 'levy', label: 'Extra charges', value: levy, color: AMBER },
  ].filter(s => s.value > 0);

  return (
    <ChartCard title="Billed by type" subtitle="Tuition, services and extra charges">
      <div style={{ display: 'flex', height: 30, borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
        {segs.map(s => (
          <div key={s.key} onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)}
            title={`${s.label}: ${fmt(s.value)}`}
            style={{ width: `${(s.value / total) * 100}%`, background: s.color, opacity: hover && hover !== s.key ? 0.55 : 1, transition: 'opacity .15s', cursor: 'pointer' }} />
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        {segs.map(s => (
          <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 12 }}>{s.label}</span>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{fmt(s.value)}</span>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>{Math.round((s.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
