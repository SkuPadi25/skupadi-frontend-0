import Icon from '../components/Icon';
import type { Student, Bill, LedgerItem } from '../types';
import { useState, useMemo } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { CLASSES, TERM_LABEL } from '../constants';
import { toCSV } from '../utils/studentImport';
import { EmptyState } from '../components/ui/index';
import SettlementStatement from '../components/SettlementStatement';

const REPORTS = [
  { id: 'collection', label: 'Collection summary', icon: 'chart', who: 'Owner — weekly', desc: 'Billed vs collected and collection rate, by class.' },
  { id: 'defaulters', label: 'Defaulter list',     icon: 'clipboard', who: 'Bursar — actionable', desc: 'Every student with an outstanding balance, largest first.' },
  { id: 'financial',  label: 'Term-end financial', icon: 'receipt', who: 'Owner + Accountant', desc: 'Revenue by category and class, net of discounts and platform fees.' },
  { id: 'settlement', label: 'Transaction & settlement', icon: 'bank', who: 'Accountant', desc: 'Every payment with its reconciliation status, for bank tie-out.' },
  { id: 'statement',  label: 'Settlement statement', icon: 'calc', who: 'Owner + Accountant', desc: 'Itemised platform deductions across all four fee streams.' },
];

function download(name, rows) {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function ExportBar({ onCSV, onPDF }: any) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <button className="btn btn-outline btn-sm" onClick={onCSV}>⬇ CSV</button>
      <button className="btn btn-outline btn-sm" onClick={onPDF}>⬇ PDF</button>
    </div>
  );
}

interface ReportsProps {
  students: Student[];
  billFor: (s: Student, term?: string) => Bill;
  ledger: LedgerItem[];
  movements?: any[];
  matched?: any[];
  pending?: any[];
  exceptions?: any[];
  PLATFORM_FEE?: number;
  onNavigate?: (p: string) => void;
  sentLog?: any[];
}
export default function ReportsPage({ students, billFor, ledger, movements = [], matched = [], pending = [], exceptions = [], PLATFORM_FEE = 200, onNavigate, sentLog = [] }: ReportsProps) {
  const [report, setReport] = useState('collection');
  const [toast, setToast] = useState<any>(null);
  function flash(m) { setToast(m); setTimeout(() => setToast(null), 2400); }
  function exportPDF() { flash('PDF generated (demo) — CSV is a live download'); }

  // Active (non-archived) students
  const roster = useMemo(
    () => students.filter(s => !['withdrawn', 'graduated'].includes(s.lifecycle || '')).map(s => {
      const bill = billFor(s);
      return { ...s, bill, total: bill.total, balance: Math.max(0, bill.total - s.paid) };
    }),
    [students, billFor],
  );

  const meta = REPORTS.find(r => r.id === report);

  return (
    <>
      {/* Report selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
        {REPORTS.map(r => (
          <div key={r.id} onClick={() => setReport(r.id)}
            style={{
              border: `1.5px solid ${report === r.id ? 'var(--forest-mid)' : 'var(--border)'}`,
              background: report === r.id ? 'var(--forest-light)' : '#fff',
              borderRadius: 10, padding: 14, cursor: 'pointer',
            }}>
            <div style={{ marginBottom: 6, color: 'var(--ink)' }}><Icon name={r.icon} size={20} /></div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{r.label}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{r.who}</div>
          </div>
        ))}
      </div>

      {report === 'statement' ? (
        <SettlementStatement
          movements={movements}
          students={students}
          platformFee={PLATFORM_FEE}
          onPDF={exportPDF}
          flash={flash}
        />
      ) : (
      <div className="card">
        <div className="card-header">
          <div><span className="card-title">{meta?.label}</span><div style={{ fontSize: 12, color: 'var(--muted)' }}>{meta?.desc} · {TERM_LABEL}</div></div>
        </div>
        <div className="card-body">
          {report === 'collection' && <Collection roster={roster} onPDF={exportPDF} />}
          {report === "defaulters" && <Defaulters roster={roster} onPDF={exportPDF} flash={flash} onNavigate={onNavigate} sentLog={sentLog} />}
          {report === 'financial'  && <Financial roster={roster} ledger={ledger} movements={movements} platformFee={PLATFORM_FEE} onPDF={exportPDF} />}
          {report === 'settlement' && <Settlement movements={movements} matched={matched} pending={pending} exceptions={exceptions} onPDF={exportPDF} />}
        </div>
      </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--forest)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 400 }}>✓ {toast}</div>
      )}
    </>
  );
}

// ── Collection summary ───────────────────────────────────────────────────────
function Collection({ roster, onPDF }: any) {
  const totals = useMemo(() => {
    let billed = 0, collected = 0;
    const byClass = {};
    roster.forEach(s => {
      billed += s.total; collected += s.paid;
      const c = byClass[s.cls] || (byClass[s.cls] = { billed: 0, collected: 0, n: 0 });
      c.billed += s.total; c.collected += s.paid; c.n++;
    });
    return { billed, collected, rate: billed ? Math.round(collected / billed * 100) : 0, byClass };
  }, [roster]);

  function csv() {
    const rows = [['Class', 'Students', 'Billed', 'Collected', 'Outstanding', 'Rate %']];
    CLASSES.filter(c => totals.byClass[c]).forEach(c => {
      const x = totals.byClass[c];
      rows.push([c, x.n, x.billed, x.collected, x.billed - x.collected, Math.round(x.collected / x.billed * 100)]);
    });
    rows.push(['TOTAL', roster.length, totals.billed, totals.collected, totals.billed - totals.collected, totals.rate]);
    download('collection-summary.csv', rows);
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}><ExportBar onCSV={csv} onPDF={onPDF} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
        <Stat label="Total billed" value={fmt(totals.billed)} />
        <Stat label="Collected" value={fmt(totals.collected)} color="var(--forest-mid)" />
        <Stat label="Outstanding" value={fmt(totals.billed - totals.collected)} color="var(--coral)" />
        <Stat label="Collection rate" value={totals.rate + '%'} />
      </div>
      <table>
        <thead><tr><th>Class</th><th>Students</th><th>Billed</th><th>Collected</th><th>Rate</th></tr></thead>
        <tbody>
          {CLASSES.filter(c => totals.byClass[c]).map(c => {
            const x = totals.byClass[c];
            const rate = Math.round(x.collected / x.billed * 100);
            return (
              <tr key={c}>
                <td style={{ textAlign: 'left', fontWeight: 500 }}>{c}</td>
                <td>{x.n}</td>
                <td>{fmt(x.billed)}</td>
                <td style={{ color: 'var(--forest-mid)' }}>{fmt(x.collected)}</td>
                <td style={{ minWidth: 120 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, background: '#e8f4ef', borderRadius: 3, height: 6 }}><div style={{ width: `${rate}%`, height: '100%', background: 'var(--forest-mid)', borderRadius: 3 }} /></div>
                    <span style={{ fontSize: 12, fontWeight: 600, width: 36 }}>{rate}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

// ── Defaulter list ───────────────────────────────────────────────────────────
function Defaulters({ roster, onPDF, flash, onNavigate, sentLog = [] }: any) {
  const DUE = new Date('2025-04-28');
  const daysOverdue = Math.max(0, Math.floor((Date.now() - DUE.getTime()) / 86400000));

  // Aging band for triage
  const band = (d) => d <= 0 ? { label: 'Not yet due', tone: 'gray' }
    : d <= 7   ? { label: '1–7 days', tone: 'sky' }
    : d <= 30  ? { label: '8–30 days', tone: 'amber' }
    : { label: '30+ days', tone: 'coral' };

  // Has this family been contacted? (keyed off primary phone, like the engine)
  const contacted = (phone) => {
    const key = String(phone || '').replace(/\D/g, '');
    const hits = sentLog.filter(l => l.familyKey === key);
    return hits.length ? hits.length : 0;
  };

  const defaulters = useMemo(
    () => roster.filter(s => s.balance > 0)
      // sort by collectability: most overdue & least contacted first, then amount
      .map(s => ({ ...s, contacts: contacted(s.phone) }))
      .sort((a, b) => (a.contacts - b.contacts) || (b.balance - a.balance)),
    [roster, sentLog],
  );
  const total = defaulters.reduce((s, d) => s + d.balance, 0);
  const uncontacted = defaulters.filter(d => d.contacts === 0).length;

  function csv() {
    const rows = [['Student', 'Class', 'Guardian', 'Phone', 'Billed', 'Paid', 'Outstanding', 'Days overdue', 'Reminders sent']];
    defaulters.forEach(d => rows.push([d.name, d.cls, d.guardian, d.phone, d.total, d.paid, d.balance, daysOverdue, d.contacts]));
    download('defaulter-list.csv', rows);
  }

  if (defaulters.length === 0) return <EmptyState icon="check" message="No outstanding balances — every student is paid up." />;

  const b = band(daysOverdue);

  return (
    <>
      {/* Snapshot summary + routing to the action surface */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontSize: 13 }}>
          <strong>{defaulters.length}</strong> students owe <strong style={{ color: 'var(--coral)' }}>{fmt(total)}</strong>
          {' · '}<span className={`badge badge-${b.tone}`}>{daysOverdue > 0 ? `${daysOverdue} days overdue` : 'not yet due'}</span>
          {uncontacted > 0 && <span style={{ color: 'var(--muted)' }}> · {uncontacted} not yet contacted</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {onNavigate && <button className="btn btn-primary btn-sm" onClick={() => onNavigate('reminders')}>Work this list in Reminders <Icon name="arrow-right" size={14} style={{ verticalAlign: "-2px", marginLeft: 4 }} /></button>}
          <ExportBar onCSV={csv} onPDF={onPDF} />
        </div>
      </div>

      <div className="info-box" style={{ marginBottom: 12, fontSize: 12 }}>
        This is a point-in-time snapshot of receivables for review and export. To chase parents, record payments, or arrange plans, open <strong>Reminders</strong> — the collections worklist.
      </div>

      <table>
        <thead><tr><th>Student</th><th>Class</th><th>Guardian</th><th>Outstanding</th><th>Aging</th><th>Contacted</th></tr></thead>
        <tbody>
          {defaulters.map(d => {
            const db = band(daysOverdue);
            return (
              <tr key={d.id}>
                <td style={{ textAlign: 'left' }}><div style={{ fontWeight: 500 }}>{d.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{d.guardian} · {d.phone}</div></td>
                <td style={{ textAlign: 'left' }}>{d.cls}</td>
                <td style={{ textAlign: 'left', fontSize: 12, color: 'var(--muted)' }}>{d.guardian}</td>
                <td style={{ fontWeight: 700, color: 'var(--coral)' }}>{fmt(d.balance)}</td>
                <td><span className={`badge badge-${db.tone}`}>{db.label}</span></td>
                <td>
                  {d.contacts > 0
                    ? <span className="badge badge-green">Sent ×{d.contacts}</span>
                    : <span className="badge badge-gray">Not yet</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

// ── Term-end financial ───────────────────────────────────────────────────────
function Financial({ roster, ledger = [], movements, platformFee, onPDF }: any) {
  const f = useMemo(() => {
    const active = ledger.filter(i => i.status !== 'voided' && roster.some(s => s.id === i.studentId));
    const sum = (pred) => active.filter(pred).reduce((s, i) => s + i.amount, 0);
    const fees = sum(i => i.type === 'fee');
    const services = sum(i => i.type === 'service');
    const charges = sum(i => i.type === 'charge');
    const discounts = sum(i => i.type === 'discount' || i.type === 'waiver');
    const grossBilled = fees + services + charges;
    const netBilled = grossBilled - discounts;
    const collected = roster.reduce((s, x) => s + x.paid, 0);
    const cleared = movements.filter(m => m.status === 'cleared' && m.direction === 'credit');
    const platformFees = cleared.reduce((s, m) => s + (m.fee || 0), 0);
    return { fees, services, charges, discounts, grossBilled, netBilled, collected, platformFees, netToSchool: collected - platformFees };
  }, [ledger, roster, movements]);

  function csv() {
    const rows = [
      ['Line', 'Amount'],
      ['Tuition & fees', f.fees], ['Optional services', f.services], ['Extra charges', f.charges],
      ['Gross billed', f.grossBilled], ['Less discounts & waivers', -f.discounts], ['Net billed', f.netBilled],
      ['Collected', f.collected], ['Less platform fees', -f.platformFees], ['Net to school', f.netToSchool],
    ];
    download('term-end-financial.csv', rows);
  }

  const Line = ({ label, value, sign, bold, color, top }: any) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderTop: top ? '2px solid var(--border)' : '1px solid #f3f3f3' }}>
      <span style={{ fontWeight: bold ? 700 : 400, fontSize: bold ? 14 : 13 }}>{label}</span>
      <span style={{ fontWeight: bold ? 700 : 500, fontSize: bold ? 14 : 13, color: color || (sign === '-' ? 'var(--coral)' : 'var(--ink)') }}>{sign === '-' ? '− ' : ''}{fmt(value)}</span>
    </div>
  );

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}><ExportBar onCSV={csv} onPDF={onPDF} /></div>
      <div style={{ maxWidth: 520 }}>
        <Line label="Tuition & fees" value={f.fees} />
        <Line label="Optional services" value={f.services} />
        <Line label="Extra charges" value={f.charges} />
        <Line label="Gross billed" value={f.grossBilled} bold top />
        <Line label="Less discounts & waivers" value={f.discounts} sign="-" />
        <Line label="Net billed" value={f.netBilled} bold color="var(--forest-mid)" top />
        <div style={{ height: 14 }} />
        <Line label="Collected to date" value={f.collected} top />
        <Line label="Less platform fees" value={f.platformFees} sign="-" />
        <Line label="Net to school" value={f.netToSchool} bold color="var(--forest-mid)" top />
      </div>
    </>
  );
}

// ── Transaction & settlement ─────────────────────────────────────────────────
function Settlement({ movements, matched, pending, exceptions, onPDF }: any) {
  const rows = useMemo(() => movements.filter(m => m.direction === 'credit').map(m => ({
    ref: m.id, label: m.label, gross: m.gross, fee: m.fee, net: m.net,
    status: m.status === 'cleared' ? 'Reconciled' : m.status === 'pending' ? 'Pending' : m.status,
  })), [movements]);

  function csv() {
    const out = [['Reference', 'Description', 'Gross', 'Platform fee', 'Net', 'Status']];
    rows.forEach(r => out.push([r.ref, r.label, r.gross, r.fee, r.net, r.status]));
    download('transaction-settlement.csv', out);
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{matched.length} matched · {pending.length} pending · {exceptions.length} exceptions</div>
        <ExportBar onCSV={csv} onPDF={onPDF} />
      </div>
      {rows.length === 0 ? <EmptyState icon="bank" message="No transactions yet. Simulate payments from Invoices to populate this." /> : (
        <table>
          <thead><tr><th>Reference</th><th>Description</th><th>Gross</th><th>Fee</th><th>Net</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.ref}>
                <td style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: 11, color: 'var(--muted)' }}>{r.ref}</td>
                <td style={{ textAlign: 'left', fontSize: 12 }}>{r.label}</td>
                <td>{fmt(r.gross)}</td>
                <td style={{ color: 'var(--coral)', fontSize: 12 }}>−{fmt(r.fee)}</td>
                <td style={{ fontWeight: 500 }}>{fmt(r.net)}</td>
                <td><span className={`badge ${r.status === 'Reconciled' ? 'badge-green' : 'badge-amber'}`}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function Stat({ label, value, color }: any) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || 'var(--ink)', marginTop: 2 }}>{value}</div>
    </div>
  );
}
