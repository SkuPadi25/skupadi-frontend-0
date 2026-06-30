import { useState } from 'react';
import type { Transaction, Student } from '../types';
import Icon from "../components/Icon";
import { fmt, fmtDate } from '../utils/formatting';
import { EmptyState, usePagination, PaginationBar } from '../components/ui/index';

interface TransactionsProps {
  transactions: Transaction[];
  students: Student[];
}
export default function TransactionsPage({ transactions, students }: TransactionsProps) {
  const [search, setSearch]         = useState('');
  const [filterDate, setFilterDate] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd]   = useState('');

  const enriched = transactions.map(t => ({
    ...t,
    student: students.find(s => s.id === t.studentId),
  }));

  // Rolling-window date filter — fits transactions because they're a
  // chronological flow (unlike the term-scoped Overview metrics).
  function inRange(txDate) {
    if (filterDate === 'all') return true;
    const now = new Date();
    if (filterDate === 'custom') {
      const s = customStart ? new Date(customStart) : null;
      const e = customEnd ? new Date(customEnd + 'T23:59:59') : null;
      return (!s || txDate >= s) && (!e || txDate <= e);
    }
    if (filterDate === 'ytd') return txDate.getFullYear() === now.getFullYear();
    const days = { '7d': 7, '30d': 30, '3m': 90, '6m': 180 }[filterDate];
    if (!days) return true;
    const from = new Date(now.getTime() - days * 86400000);
    return txDate >= from;
  }

  const filtered = enriched.filter(t => {
    const name   = t.student?.name || '';
    const mS     = name.toLowerCase().includes(search.toLowerCase())
      || t.ref.toLowerCase().includes(search.toLowerCase())
      || t.id.toLowerCase().includes(search.toLowerCase());
    return mS && inRange(new Date(t.date));
  });

  const totalVol = filtered.reduce((s, t) => s + t.amount, 0);
  const pg = usePagination(filtered, 25, `${search}|${filterDate}|${customStart}|${customEnd}`);

  return (
    <>
      <div className="stats-row-3">
        <div className="stat">
          <div className="stat-label">Transactions shown</div>
          <div className="stat-val">{filtered.length}</div>
          <div className="stat-sub">of {transactions.length} total</div>
        </div>
        <div className="stat">
          <div className="stat-label">Volume</div>
          <div className="stat-val" style={{ color: 'var(--forest-mid)' }}>{fmt(totalVol)}</div>
          <div className="stat-sub">Bank transfers via Paystack</div>
        </div>
        <div className="stat">
          <div className="stat-label">All confirmed</div>
          <div className="stat-val" style={{ color: 'var(--sky)' }}>{filtered.filter(t => t.status === 'confirmed').length}</div>
          <div className="stat-sub">Webhook verified</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Transaction log</span>
          <button className="btn btn-outline btn-sm">Export CSV</button>
        </div>
        <div className="filter-bar">
          <input className="search-input" placeholder="Search student, reference or TXN ID…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-input" style={{ width: 150 }} value={filterDate} onChange={e => setFilterDate(e.target.value)}>
            <option value="all">All dates</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="3m">Last 3 months</option>
            <option value="6m">Last 6 months</option>
            <option value="ytd">This year</option>
            <option value="custom">Custom range…</option>
          </select>
          {filterDate === 'custom' && (
            <>
              <input type="date" className="form-input" style={{ width: 150 }} value={customStart} onChange={e => setCustomStart(e.target.value)} title="Start date" />
              <span style={{ color: 'var(--muted)', display: 'inline-flex', verticalAlign: 'middle' }}><Icon name="arrow-right" size={13} /></span>
              <input type="date" className="form-input" style={{ width: 150 }} value={customEnd} onChange={e => setCustomEnd(e.target.value)} title="End date" />
            </>
          )}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>TXN ID</th>
                <th style={{ textAlign: 'left' }}>Student</th>
                <th style={{ textAlign: 'left' }}>Class</th>
                <th>Amount</th>
                <th style={{ textAlign: 'left' }}>Reference</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {pg.pageItems.map(t => (
                <tr key={t.id}>
                  <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 12, color: 'var(--muted)' }}>{t.id}</td>
                  <td style={{ textAlign: 'left', fontWeight: 500 }}>{t.student?.name || '—'}</td>
                  <td style={{ textAlign: 'left' }}>{t.student?.cls || '—'}</td>
                  <td style={{ fontWeight: 600, color: 'var(--forest-mid)' }}>{fmt(t.amount)}</td>
                  <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 11, color: 'var(--muted)' }}>{t.ref}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 12 }}>{fmtDate(t.date)}</td>
                  <td><span className="badge badge-green">Confirmed</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState icon="search" message="No payments match." />}
          <PaginationBar {...pg} onPage={pg.go} unit="payments" />
        </div>
      </div>
    </>
  );
}
