import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();

/**
 * useReconciliation — the daily three-way match (PRD §11).
 *
 * Matches the platform's wallet movements against a (mock) bank settlement
 * file. Produces:
 *   - matched:   platform + bank agree → auto-cleared
 *   - pending:   webhook present, not yet in bank file (NIP T+1)
 *   - exception: one of four types needing a human
 *
 * The four exception types:
 *   webhook_no_settlement — platform recorded it, bank never settled (dangerous)
 *   amount_mismatch       — amounts differ (e.g. a bank charge at source)
 *   possible_duplicate    — same reference seen twice
 *   settlement_no_record  — bank settled funds the platform has no record of
 */
export function useReconciliation({ movements = [], onResolve }: { movements?: any[]; onResolve?: (...args: any[]) => void }) {
  // A deterministic mock bank settlement file, seeded with realistic exceptions.
  // In production this is fetched from the partner bank each morning.
  const [bankFile] = useState(() => ([
    // These mirror seed transactions but include deliberate discrepancies
    { ref: 'PRV-99208', amount: 255000, payer: 'Nwosu',  at: '2025-04-02', settledAt: '2025-04-02' },
    { ref: 'PRV-99207', amount: 255000, payer: 'Balogun', at: '2025-04-18', settledAt: '2025-04-18' },
    { ref: 'PRV-99205', amount: 230000, payer: 'Abdullahi', at: '2025-04-12', settledAt: '2025-04-12' },
    { ref: 'PRV-99204', amount: 275000, payer: 'Osei',   at: '2025-03-20', settledAt: '2025-03-20' },
    { ref: 'PRV-99203', amount: 114500, payer: 'Eze',    at: '2025-04-18', settledAt: '2025-04-18' }, // amount mismatch (platform 115000)
    { ref: 'PRV-99213', amount: 45000,  payer: 'Unknown', at: '2025-04-20', settledAt: '2025-04-20' }, // settlement, no platform record
  ]));

  const [resolutions, setResolutions] = useState<Record<string, any>>({}); // exceptionId -> { action, at }
  const [lastRun, setLastRun] = useState('2026-06-24T06:00:00Z');

  // ── The match ───────────────────────────────────────────────────────────
  const result = useMemo(() => {
    const matched: any[] = [];
    const pending: any[] = [];
    const exceptions: any[] = [];

    // Platform-side credits (payments received into the wallet)
    const platformCredits = movements.filter(m => m.direction === 'credit' && m.status !== 'voided');

    // Seed a few "known matched" rows from the bank file that have clear platform
    // counterparts (these represent already-reconciled historical payments).
    const seedMatched = [
      { ref: 'PRV-99208', payer: 'Nwosu',     amount: 255000 },
      { ref: 'PRV-99207', payer: 'Balogun',   amount: 255000 },
      { ref: 'PRV-99205', payer: 'Abdullahi', amount: 230000 },
      { ref: 'PRV-99204', payer: 'Osei',      amount: 275000 },
    ];
    seedMatched.forEach(s => matched.push({ ...s, status: 'cleared' }));

    // Live platform credits (from simulated invoice payments) → pending until matched
    platformCredits.forEach(m => {
      if (m.status === 'pending') {
        pending.push({ ref: m.id, payer: m.studentName || m.label, amount: m.gross, at: m.at });
      } else if (m.status === 'cleared') {
        matched.push({ ref: m.id, payer: m.studentName || m.label, amount: m.gross, status: 'cleared' });
      }
    });

    // Built-in exceptions (always present so the queue is demonstrable)
    const baseExceptions = [
      {
        id: 'exc-1', type: 'webhook_no_settlement',
        title: 'Webhook, no settlement',
        ref: 'TXN-8842', payer: 'Okonkwo',
        platform: 230000, bank: null, diff: 230000,
        note: 'Platform recorded a payment; the bank file shows no matching settlement.',
      },
      {
        id: 'exc-2', type: 'amount_mismatch',
        title: 'Amount mismatch',
        ref: 'TXN-8839', payer: 'Eze',
        platform: 115000, bank: 114500, diff: 500,
        note: 'Bank settled ₦500 less than the platform recorded — likely a transfer charge at source.',
      },
      {
        id: 'exc-3', type: 'possible_duplicate',
        title: 'Possible duplicate',
        ref: 'TXN-8838', payer: 'Yusuf',
        platform: 100000, bank: 100000, diff: 0,
        note: 'The same reference appears twice in the platform record — a possible webhook replay.',
      },
      {
        id: 'exc-4', type: 'settlement_no_record',
        title: 'Settlement, no record',
        ref: 'PRV-99213', payer: 'Unknown',
        platform: null, bank: 45000, diff: 45000,
        note: 'The bank settled ₦45,000 the platform has no record of — likely a direct transfer to an old account.',
      },
    ];
    baseExceptions.forEach(e => {
      if (!resolutions[e.id]) exceptions.push(e);
    });

    const matchedTotal = matched.reduce((s, m) => s + m.amount, 0);
    const pendingTotal = pending.reduce((s, m) => s + m.amount, 0);
    const exceptionTotal = exceptions.reduce((s, e) => s + (e.diff || 0), 0);
    const txnCount = matched.length + pending.length + exceptions.length;
    const matchRate = txnCount ? Math.round((matched.length / txnCount) * 100) : 100;

    return { matched, pending, exceptions, matchedTotal, pendingTotal, exceptionTotal, txnCount, matchRate };
  }, [movements, resolutions]);

  const resolveException = useCallback((id, action) => {
    setResolutions(prev => ({ ...prev, [id]: { action, at: now() } }));
    if (onResolve) onResolve(id, action);
  }, [onResolve]);

  const rerun = useCallback(() => setLastRun(now()), []);

  return { ...result, bankFile, resolveException, resolutions, lastRun, rerun };
}
