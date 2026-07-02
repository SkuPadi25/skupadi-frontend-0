import { useMemo, useState, useCallback } from 'react';
import { buildLedger, addManualItem, voidItem, activeItemsFor } from '../utils/ledger';
import { summariseItems } from '../utils/billing';
import type { Student, StudentId, Term, LedgerItem, LedgerSources, Bill } from '../types';

/**
 * useLedger — holds the billable-items ledger for the whole school.
 *
 * In the prototype the ledger is derived once from the seed data (fees,
 * discounts, levies, services, enrolments). In the real product this is
 * replaced by data fetched from the billable_items table; the rest of the app
 * does not change, because it only ever reads bills and items through here.
 */
export function useLedger({ students, fees, discounts, levies, services, enrolments }: { students: Student[] } & LedgerSources) {
  // Items generated from the seed sources (the "term open" output).
  const generated = useMemo(
    () => buildLedger(students, { fees, discounts, levies, services, enrolments }),
    [students, fees, discounts, levies, services, enrolments],
  );

  // Manual overrides / voids layered on top, kept separately so regenerating
  // the seed-derived items never wipes a manual adjustment.
  const [overrides, setOverrides] = useState<LedgerItem[]>([]); // manual items
  const [voidedIds, setVoidedIds] = useState<Set<string>>(() => new Set());

  const ledger = useMemo(() => {
    const merged = [...generated, ...overrides];
    return merged.map(it => voidedIds.has(it.id)
      ? { ...it, status: 'voided' as const }
      : it);
  }, [generated, overrides, voidedIds]);

  const billFor = useCallback(
    (student: Student, term?: Term): Bill => summariseItems(activeItemsFor(ledger, student.id, term)),
    [ledger],
  );

  const itemsFor = useCallback(
    (studentId: StudentId, term?: Term): LedgerItem[] => activeItemsFor(ledger, studentId, term),
    [ledger],
  );

  const addItem = useCallback((item: any) => {
    setOverrides(prev => addManualItem(prev, item).slice(prev.length)); // append one
  }, []);

  const void_ = useCallback((itemId: string, by = 'bursar') => {
    setVoidedIds(prev => new Set(prev).add(itemId));
    setOverrides(prev => voidItem(prev, itemId, by));
  }, []);

  return { ledger, billFor, itemsFor, addItem, voidItem: void_ };
}
