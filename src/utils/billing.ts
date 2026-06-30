import { generateStudentItems, activeItemsFor } from './ledger';
import type { Student, LedgerItem, Bill } from '../types';

/**
 * ─────────────────────────────────────────────────────────────────────────
 * computeBill — now LEDGER-SOURCED
 * ─────────────────────────────────────────────────────────────────────────
 * The bill is the SUM of a student's active billable items, not a fresh
 * calculation from raw fee tables. There are two ways to call it:
 *
 *  A) Ledger mode (preferred — the real product path):
 *     computeBill(student, { ledger })
 *     → reads the student's active items straight from the ledger.
 *
 *  B) Back-compat mode (the prototype's existing call sites):
 *     computeBill(student, fees, adjustments, levies, enrolledServices)
 *     → generates the student's items on the fly, then sums them. Same shape
 *       out. This keeps every existing page working untouched while the data
 *       layer migrates to a real ledger.
 *
 * Either way the RETURN SHAPE is identical and unchanged, so BillPreview,
 * Students, Overview, and Discounts keep consuming it exactly as before:
 * { lines, subtotal, adjs, totalDeductions, levyLines, totalLevies,
 *   serviceLines, totalServices, total, items }
 * ─────────────────────────────────────────────────────────────────────────
 */
export function computeBill(student: Student, a?: any, b?: any, c?: any, d?: any): Bill {
  // Resolve the student's active items from whichever calling convention is used.
  let items: LedgerItem[];
  if (a && Array.isArray(a.ledger)) {
    // Mode A — ledger passed in
    items = activeItemsFor(a.ledger, student.id, a.term);
  } else if (a && (a.fees || a.discounts || a.levies || a.services)) {
    // Mode A' — sources passed as an object; generate this student's items
    items = generateStudentItems(student, {
      fees: a.fees || [], discounts: a.discounts || {}, levies: a.levies || [],
      services: a.services || [], enrolmentIds: a.enrolmentIds || [], term: a.term,
    });
  } else {
    // Mode B — legacy positional args: (student, fees, adjustments, levies, enrolledServices)
    const fees = a || [];
    const adjustments = b || {};
    const levies = c || [];
    const enrolledServices = d || [];
    items = generateStudentItems(student, {
      fees, discounts: adjustments, levies,
      services: enrolledServices,
      enrolmentIds: (enrolledServices as any[]).map((s: any) => s.id),
    });
  }

  return summariseItems(items);
}

/**
 * summariseItems(items)
 * Folds a set of billable items into the legacy bill shape the UI expects.
 * This is the one place that knows how items map to display sections.
 */
export function summariseItems(items: LedgerItem[]): Bill {
  const active = items.filter(it => it.status !== 'voided');

  const feeItems     = active.filter(it => it.type === 'fee');
  const discountItems= active.filter(it => it.type === 'discount' || it.type === 'waiver');
  const chargeItems  = active.filter(it => it.type === 'charge');
  const serviceItems = active.filter(it => it.type === 'service');

  const lines = feeItems.map(it => ({ label: it.label, base: it.amount, itemId: it.id }));
  const subtotal = lines.reduce((s, l) => s + l.base, 0);

  const adjs = discountItems.map(it => ({
    label: it.label,
    deduction: it.amount,
    id: it.sourceId || it.id,
    adjType: it.meta?.adjType,
    itemId: it.id,
  }));
  const totalDeductions = adjs.reduce((s, x) => s + x.deduction, 0);
  const afterDiscounts = Math.max(0, subtotal - totalDeductions);

  const levyLines = chargeItems.map(it => ({ label: it.label, amount: it.amount, levyId: it.sourceId || it.id, itemId: it.id }));
  const totalLevies = levyLines.reduce((s, l) => s + l.amount, 0);

  const serviceLines = serviceItems.map(it => ({
    label: it.label, amount: it.amount,
    serviceId: it.sourceId || it.id,
    category: it.meta?.category,
    itemId: it.id,
  }));
  const totalServices = serviceLines.reduce((s, l) => s + l.amount, 0);

  const total = afterDiscounts + totalLevies + totalServices;

  return {
    lines, subtotal,
    adjs, totalDeductions,
    levyLines, totalLevies,
    serviceLines, totalServices,
    total,
    items: active, // the raw ledger items, for an "all items" view later
  };
}

/**
 * milestoneStatuses(student, plan, billTotal) — unchanged.
 */
export function milestoneStatuses(student: Student, plan: any, billTotal: number) {
  let cumulative = 0;
  return plan.milestones.map((ms: any) => {
    const amt = Math.round(billTotal * ms.pct / 100);
    cumulative += amt;
    const status = student.paid >= cumulative   ? 'paid'
      : student.paid > (cumulative - amt)        ? 'partial'
      : 'unpaid';
    return { ...ms, amt, cumulative, status };
  });
}
