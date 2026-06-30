import { useMemo } from 'react';
import { fmt, fmtDate } from '../utils/formatting';
import { TERM_LABEL, BANK_NAME, SUBSCRIPTION } from '../constants';
import { toCSV } from '../utils/studentImport';
import { EmptyState } from './ui/index';

function download(name, rows) {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

/**
 * SettlementStatement — the itemised view of every platform deduction, as the
 * school's accountant sees it (PRD §20.4). Covers all four revenue streams:
 *   A · per-payment fees (netted from each cleared collection)
 *   B · payout fees (netted from each withdrawal)
 *   C · per-student + features subscription (the term-open debit)
 */
export default function SettlementStatement({ movements = [], students = [], platformFee = 200, payoutFee = 100, onPDF, flash }: any) {
  const activeCount = students.filter(s => !['withdrawn', 'graduated'].includes(s.lifecycle)).length;

  const data = useMemo(() => {
    const credits = movements.filter(m => m.direction === 'credit' && m.gross > 0 && m.status !== 'voided');
    const debits  = movements.filter(m => m.direction === 'debit' && m.type !== 'subscription');

    const grossCollected = credits.reduce((s, m) => s + m.gross, 0);
    const platformFees   = credits.reduce((s, m) => s + (m.fee || platformFee), 0);
    const netCollected   = grossCollected - platformFees;

    const withdrawals    = debits.reduce((s, m) => s + (m.gross - (m.fee || payoutFee)), 0);
    const payoutFees     = debits.reduce((s, m) => s + (m.fee || payoutFee), 0);

    // Subscription (term-open debit) — streams 1 + 4
    const perStudent = activeCount * SUBSCRIPTION.perStudentPerTerm;
    const features   = SUBSCRIPTION.featuresPrice;
    const subscription = perStudent + features;

    const totalPlatformCharges = platformFees + payoutFees + subscription;
    const netSettled = netCollected - withdrawals - subscription; // remaining in wallet, net of all fees

    return { credits, debits, grossCollected, platformFees, netCollected, withdrawals, payoutFees, perStudent, features, subscription, totalPlatformCharges, netSettled };
  }, [movements, activeCount, platformFee, payoutFee]);

  function exportCSV() {
    const rows: any[] = [
      ['Settlement statement', TERM_LABEL],
      ['Generated', fmtDate(new Date().toISOString())],
      [],
      ['A · Collections & platform fees'],
      ['Reference', 'Description', 'Gross', 'Platform fee', 'Net'],
      ...data.credits.map(m => [m.id, m.label, m.gross, m.fee || platformFee, m.gross - (m.fee || platformFee)]),
      ['', 'Subtotal', data.grossCollected, data.platformFees, data.netCollected],
      [],
      ['B · Withdrawals & payout fees'],
      ['Reference', 'Description', 'Amount to bank', 'Payout fee'],
      ...data.debits.map(m => [m.id, m.label, m.gross - (m.fee || payoutFee), m.fee || payoutFee]),
      ['', 'Subtotal', data.withdrawals, data.payoutFees],
      [],
      ['C · Subscription (term-open debit)'],
      [`Per-student × ${activeCount}`, SUBSCRIPTION.perStudentPerTerm, data.perStudent],
      [`Features tier — ${SUBSCRIPTION.featuresTier}`, '', data.features],
      ['Subtotal', '', data.subscription],
      [],
      ['Total platform charges', data.totalPlatformCharges],
    ];
    download('settlement-statement.csv', rows);
  }

  const Row = ({ cols, bold, top, color }: any) => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 110px 110px', gap: 8, padding: '8px 0', borderTop: top ? '2px solid var(--border)' : '1px solid #f3f3f3', fontWeight: bold ? 700 : 400, fontSize: bold ? 13 : 12.5 }}>
      {cols.map((c, i) => <span key={i} style={{ textAlign: i === 0 ? 'left' : 'right', color: i > 0 && color ? color : 'var(--ink)' }}>{c}</span>)}
    </div>
  );

  return (
    <>
      {/* Statement header */}
      <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '24px 28px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 20 }}>Settlement statement</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>Greenfield College International · {TERM_LABEL}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Settlement account · {BANK_NAME} ····6780</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Generated</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{fmtDate(new Date().toISOString())}</div>
            <button className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={exportCSV}>⬇ CSV</button>
            <button className="btn btn-outline btn-sm" style={{ marginTop: 8, marginLeft: 6 }} onClick={onPDF}>⬇ PDF</button>
          </div>
        </div>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10, marginTop: 20 }}>
          <Summary label="Gross collected" value={fmt(data.grossCollected)} />
          <Summary label="Platform fees" value={`− ${fmt(data.platformFees)}`} color="var(--coral)" />
          <Summary label="Payout fees" value={`− ${fmt(data.payoutFees)}`} color="var(--coral)" />
          <Summary label="Subscription" value={`− ${fmt(data.subscription)}`} color="var(--coral)" />
          <Summary label="Net settled" value={fmt(data.netSettled)} color="var(--forest-mid)" strong />
        </div>
      </div>

      {/* Section A */}
      <div className="card">
        <div className="card-header"><span className="card-title">A · Collections &amp; platform fees</span><span className="badge badge-gray">{fmt(platformFee)}/payment</span></div>
        <div className="card-body">
          {data.credits.length === 0 ? <EmptyState icon="bank" message="No collections yet. Simulate payments from Invoices to populate this." /> : (
            <>
              <Row cols={['Reference / description', 'Gross', 'Fee', 'Net']} bold />
              {data.credits.map(m => (
                <Row key={m.id} cols={[m.label, fmt(m.gross), `− ${fmt(m.fee || platformFee)}`, fmt(m.gross - (m.fee || platformFee))]} />
              ))}
              <Row cols={['Subtotal', fmt(data.grossCollected), `− ${fmt(data.platformFees)}`, fmt(data.netCollected)]} bold top color="var(--forest-mid)" />
            </>
          )}
        </div>
      </div>

      {/* Section B */}
      <div className="card">
        <div className="card-header"><span className="card-title">B · Withdrawals &amp; payout fees</span><span className="badge badge-gray">{fmt(payoutFee)}/payout</span></div>
        <div className="card-body">
          {data.debits.length === 0 ? <EmptyState icon="payout" message="No withdrawals yet. Withdraw from the Wallet to populate this." /> : (
            <>
              <Row cols={['Reference / description', 'To bank', 'Fee', '']} bold />
              {data.debits.map(m => (
                <Row key={m.id} cols={[m.label, fmt(m.gross - (m.fee || payoutFee)), `− ${fmt(m.fee || payoutFee)}`, '']} />
              ))}
              <Row cols={['Subtotal', fmt(data.withdrawals), `− ${fmt(data.payoutFees)}`, '']} bold top />
            </>
          )}
        </div>
      </div>

      {/* Section C */}
      <div className="card">
        <div className="card-header"><span className="card-title">C · Subscription — term-open debit</span><span className="badge badge-purple">streams 1 + 4</span></div>
        <div className="card-body">
          <Row cols={[`Per-student subscription — ${activeCount} active × ${fmt(SUBSCRIPTION.perStudentPerTerm)}`, '', '', fmt(data.perStudent)]} />
          <Row cols={[`Features subscription — ${SUBSCRIPTION.featuresTier} tier`, '', '', fmt(data.features)]} />
          <Row cols={['Subtotal — debited when the term was opened', '', '', fmt(data.subscription)]} bold top color="var(--purple)" />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 10 }}>
            The per-payment and payout fees above are netted automatically at the point of each transaction. The subscription is a single debit taken when you open the term.
          </div>
        </div>
      </div>

      {/* Total */}
      <div style={{ background: 'var(--forest)', color: '#fff', borderRadius: 12, padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>Total platform charges this term</div>
          <div style={{ fontSize: 11, opacity: 0.6 }}>Platform fees + payout fees + subscription</div>
        </div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 24 }}>{fmt(data.totalPlatformCharges)}</div>
      </div>
    </>
  );
}

function Summary({ label, value, color, strong }: any) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{label}</div>
      <div style={{ fontSize: strong ? 18 : 15, fontWeight: 700, color: color || 'var(--ink)', marginTop: 2 }}>{value}</div>
    </div>
  );
}
