import { useState, useMemo } from 'react';
import { fmtDate } from '../utils/formatting';
import { toCSV } from '../utils/studentImport';
import { AUDIT_CATEGORIES } from '../hooks/useAuditLog';
import { EmptyState, usePagination, PaginationBar } from '../components/ui/index';
import Icon from '../components/Icon';

function download(name, rows) {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function dayLabel(iso) {
  const d = new Date(iso), today = new Date();
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const yest = new Date(today.getTime() - 86400000);
  if (sameDay(d, today)) return 'Today';
  if (sameDay(d, yest)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function timeOnly(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export default function AuditLogPage({ events = [] }: any) {
  const [cat, setCat] = useState('all');
  const [actor, setActor] = useState('all');
  const [search, setSearch] = useState('');

  const actors = useMemo(() => [...new Set<string>(events.map((e: any) => e.actor))], [events]);

  const filtered = useMemo(() => events.filter(e => {
    const mC = cat === 'all' || e.cat === cat;
    const mA = actor === 'all' || e.actor === actor;
    const q = search.toLowerCase();
    const mS = !q || e.action.toLowerCase().includes(q) || (e.target || '').toLowerCase().includes(q) || e.actor.toLowerCase().includes(q);
    return mC && mA && mS;
  }), [events, cat, actor, search]);

  const pg = usePagination(filtered, 25, `${cat}|${actor}|${search}`);

  // Group the CURRENT PAGE by day for the timeline (full set stays in `filtered`
  // for export and counts).
  const groups = useMemo(() => {
    const m: Record<string, any[]> = {};
    pg.pageItems.forEach(e => { const k = dayLabel(e.at); (m[k] = m[k] || []).push(e); });
    return Object.entries(m);
  }, [pg.pageItems]);

  function exportCSV() {
    const rows = [['Timestamp', 'Category', 'Actor', 'Action', 'Detail']];
    filtered.forEach(e => rows.push([e.at, AUDIT_CATEGORIES[e.cat]?.label || e.cat, e.actor, e.action, e.target || '']));
    download('audit-log.csv', rows);
  }

  return (
    <>
      <div className="info-box" style={{ marginBottom: 16 }}>
        This is an append-only record of every significant action, kept for accountability and CBN compliance. Entries can’t be edited or deleted — only added. {events.length} events recorded.
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="form-input" style={{ flex: 1, minWidth: 180 }} placeholder="Search actions, people, details…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-input" style={{ width: 180 }} value={cat} onChange={e => setCat(e.target.value)}>
            <option value="all">All categories</option>
            {Object.entries(AUDIT_CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
          <select className="form-input" style={{ width: 170 }} value={actor} onChange={e => setActor(e.target.value)}>
            <option value="all">All people</option>
            {actors.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <button className="btn btn-outline btn-sm" onClick={exportCSV}>⬇ Export CSV</button>
        </div>
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? <EmptyState icon="search" message="No events match your filters." /> : (
        <div className="card">
          <div className="card-body">
            {groups.map(([day, evs]) => (
              <div key={day} style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>{day}</div>
                {evs.map(e => {
                  const c = AUDIT_CATEGORIES[e.cat] || { icon: '•', tone: 'gray', label: e.cat };
                  return (
                    <div key={e.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #f3f3f3' }}>
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--bg)', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={c.icon} size={16} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13 }}>
                          <span style={{ fontWeight: 600 }}>{e.actor}</span>{' '}
                          <span>{e.action.toLowerCase()}</span>
                          {e.target && <span style={{ color: 'var(--muted)' }}> — {e.target}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 3 }}>
                          <span className={`badge badge-${c.tone}`} style={{ fontSize: 10 }}>{c.label}</span>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{timeOnly(e.at)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <PaginationBar {...pg} onPage={pg.go} unit="events" />
        </div>
      )}
    </>
  );
}
