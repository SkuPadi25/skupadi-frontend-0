import { useState, useCallback } from 'react';

const now = () => new Date().toISOString();

// The academic-term sequence. Each carries a state and (once closed) a frozen
// financial summary. The current term is 'active'; past terms are 'closed'.
export const TERM_SEQUENCE = [
  { id: '2024-T1', label: '2024/2025 — First Term' },
  { id: '2024-T2', label: '2024/2025 — Second Term' },
  { id: '2024-T3', label: '2024/2025 — Third Term' },
  { id: '2025-T1', label: '2025/2026 — First Term' },
];

/**
 * useTerms — multi-term continuity.
 *
 * Tracks the term timeline. Closing the active term freezes a financial summary
 * and computes each student's outstanding balance as single-lump arrears to
 * carry into the next term ("Brought forward"). The next term opens seeded with
 * those arrears, so debt follows the student across the calendar.
 */
export function useTerms() {
  const [terms, setTerms] = useState(() => ([
    // two prior terms already closed (history), current term active
    { ...TERM_SEQUENCE[0], state: 'closed', summary: { billed: 3120000, collected: 2964000, rate: 95, arrearsOut: 156000 }, closedAt: '2024-12-18T00:00:00Z' },
    { ...TERM_SEQUENCE[1], state: 'closed', summary: { billed: 3284000, collected: 3022000, rate: 92, arrearsOut: 262000 }, closedAt: '2025-04-02T00:00:00Z' },
    { ...TERM_SEQUENCE[2], state: 'active', summary: null, closedAt: null },
  ]));

  const activeTerm = terms.find(t => t.state === 'active') || null;
  const nextTerm = (() => {
    const idx = TERM_SEQUENCE.findIndex(t => t.id === activeTerm?.id);
    return idx >= 0 && idx + 1 < TERM_SEQUENCE.length ? TERM_SEQUENCE[idx + 1] : null;
  })();

  /**
   * Close the active term. Freezes its summary and returns per-student arrears
   * (single-lump outstanding) to be carried into the next term by the caller.
   */
  const closeTerm = useCallback(({ roster, billed, collected }) => {
    const arrears = roster
      .map(s => ({ studentId: s.id, name: s.name, amount: Math.max(0, s.balance) }))
      .filter(a => a.amount > 0);
    const arrearsOut = arrears.reduce((s, a) => s + a.amount, 0);
    const rate = billed > 0 ? Math.round(collected / billed * 100) : 0;

    setTerms(prev => prev.map(t => t.state === 'active'
      ? { ...t, state: 'closed', closedAt: now(), summary: { billed, collected, rate, arrearsOut } }
      : t));

    // Activate the next term (if any)
    setTerms(prev => {
      const idx = TERM_SEQUENCE.findIndex(t => t.id === activeTerm?.id);
      const next = idx >= 0 ? TERM_SEQUENCE[idx + 1] : null;
      if (!next) return prev;
      if (prev.some(t => t.id === next.id)) return prev;
      return [...prev, { ...next, state: 'active', summary: null, closedAt: null }];
    });

    return { arrears, arrearsOut, rate };
  }, [activeTerm]);

  return { terms, activeTerm, nextTerm, closeTerm };
}
