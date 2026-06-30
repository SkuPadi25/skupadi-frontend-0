import { useState, useEffect } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import Icon from '../Icon';

// ── Modal ─────────────────────────────────────────────────────────────────
interface ModalProps {
  title?: ReactNode;
  wide?: boolean;
  onClose: () => void;
  footer?: ReactNode;
  children?: ReactNode;
}
export function Modal({ title, wide, onClose, footer, children }: ModalProps) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────
interface BadgeProps { variant?: string; children?: ReactNode }
export function Badge({ variant = 'gray', children }: BadgeProps) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = { paid: 'green', partial: 'amber', unpaid: 'coral' };
  const labels: Record<string, string> = { paid: 'Paid', partial: 'Partial', unpaid: 'Unpaid' };
  return <Badge variant={map[status] || 'gray'}>{labels[status] || status}</Badge>;
}

// ── Stat card ─────────────────────────────────────────────────────────────
interface TrendInfo { dir: 'up' | 'down' | 'flat'; value: string }
interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
  icon?: string;
  tone?: string;
  trend?: TrendInfo;
}
export function StatCard({ label, value, sub, color, icon, tone = 'forest', trend }: StatCardProps) {
  return (
    <div className="stat">
      <div className="stat-head">
        <span className="stat-label">{label}</span>
        {icon && <span className="stat-chip" style={{ background: 'var(--bg)', color: 'var(--ink)' }}><Icon name={icon} size={15} /></span>}
      </div>
      <div className="stat-val" style={color ? { color } : {}}>{value}</div>
      <div className="stat-sub">
        {trend && (
          <span className={`stat-trend ${trend.dir}`}>
            {trend.dir === 'up' ? '▲' : trend.dir === 'down' ? '▼' : '—'} {trend.value}
          </span>
        )}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────
export function EmptyState({ icon = 'inbox', message }: { icon?: string; message?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon" style={{ color: 'var(--muted)', opacity: 0.7 }}><Icon name={icon} size={32} /></div>
      <div>{message}</div>
    </div>
  );
}

// ── ReadOnlyNotice ────────────────────────────────────────────────────────
// Shown on operational pages when the signed-in role has view-only access.
export function ReadOnlyNotice({ message }: { message?: ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', marginBottom: 16,
      background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10,
      fontSize: 13, color: 'var(--muted)',
    }}>
      <Icon name="lock" size={15} />
      <span>{message || 'You have view-only access to this page. Changes are made by the Owner or Bursar.'}</span>
    </div>
  );
}

// ── Toggle ────────────────────────────────────────────────────────────────
interface ToggleProps { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }
export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <div className="toggle-row">
      {label && <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>}
      <label className="tgl">
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
        <div className="tgl-track" />
        <div className="tgl-thumb" />
      </label>
    </div>
  );
}

// ── Milestone dot ─────────────────────────────────────────────────────────
const MS_COLORS = [
  { bg: '#eaeef7', color: '#1a356b' },
  { bg: '#fef6e6', color: '#92610a' },
  { bg: '#f0ecfd', color: '#5b3fb5' },
];

export function MilestoneDot({ index, size = 28 }: { index: number; size?: number }) {
  const { bg, color } = MS_COLORS[index] || MS_COLORS[0];
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: bg, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size < 26 ? 10 : 11, fontWeight: 700, flexShrink: 0,
    }}>
      {index + 1}
    </div>
  );
}

// ── Pagination ──────────────────────────────────────────────────────────────
// Display-only paging layered on top of already-filtered data. Summary stats
// must stay computed over the full filtered set, not the current page.
const PAGE_SIZE = 25;
export function usePagination<T>(items: T[], pageSize = PAGE_SIZE, resetKey?: any) {
  const [page, setPage] = useState(1);
  // reset to page 1 whenever the filter/search inputs change
  useEffect(() => { setPage(1); }, [resetKey]);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safe = Math.min(page, pageCount);
  const start = (safe - 1) * pageSize;
  const end = Math.min(start + pageSize, items.length);
  const go = (p: number) => setPage(Math.min(Math.max(1, p), pageCount));
  return { page: safe, pageCount, total: items.length, start, end, pageItems: items.slice(start, end) as any[], go };
}

export function PaginationBar({ page, pageCount, total, start, end, onPage, unit = 'rows' }: any) {
  if (!total) return null;
  return (
    <div className="pagination">
      <div className="pagination-info">Showing {start + 1}–{end} of {total} {unit}</div>
      {pageCount > 1 && (
        <div className="pagination-controls">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            <Icon name="arrow-left" size={14} /> Prev
          </button>
          <span className="pagination-page">Page {page} of {pageCount}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
            Next <Icon name="arrow-right" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
