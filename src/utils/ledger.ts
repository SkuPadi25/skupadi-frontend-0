import { classesFor } from './formatting';
import type {
  Student, StudentId, Term, Fee, DiscountMap, Levy, Service, Enrolments,
  LedgerItem, LedgerItemType, LedgerDirection, LedgerSources,
} from '../types';

/**
 * ─────────────────────────────────────────────────────────────────────────
 * BILLABLE-ITEMS LEDGER
 * ─────────────────────────────────────────────────────────────────────────
 * This is the in-memory shape of what becomes a `billable_items` table in
 * Postgres. The bill is no longer computed on the fly from raw fee tables —
 * it is the SUM of the active items recorded against a student.
 *
 * Each item is an append-only record. Items are VOIDED, never deleted, so the
 * history of every charge and deduction survives.
 *
 * Item shape:
 * {
 *   id:        string        unique item id
 *   studentId: string
 *   term:      string        e.g. '2024-2025-T3'
 *   type:      'fee' | 'service' | 'charge' | 'discount' | 'waiver'
 *   label:     string        human label shown on the bill
 *   amount:    number        always positive; `direction` decides sign
 *   direction: 'debit' | 'credit'   debit adds to the bill, credit reduces it
 *   sourceId:  string|null   links back to the fee/service/levy/discount (null if manual)
 *   addedBy:   'system' | string   who created it
 *   status:    'active' | 'voided'
 *   voidedBy:  string|null
 *   voidedAt:  string|null   ISO timestamp
 *   createdAt: string        ISO timestamp (feeds the audit log)
 *   meta:      object        extra display data (category, valueType, etc.)
 * }
 * ─────────────────────────────────────────────────────────────────────────
 */

const DEFAULT_TERM = '2024-2025-T3';
let _seq = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${(_seq++).toString(36)}`;
const now = () => new Date().toISOString();

// ── Item factory ────────────────────────────────────────────────────────────
interface MakeItemArgs {
  studentId: StudentId; term?: Term; type: LedgerItemType; label: string;
  amount: number; direction: LedgerDirection; sourceId?: string | null;
  addedBy?: string; meta?: Record<string, unknown>;
}
function makeItem({ studentId, term = DEFAULT_TERM, type, label, amount, direction, sourceId = null, addedBy = 'system', meta = {} }: MakeItemArgs): LedgerItem {
  return {
    id: nextId('item'),
    studentId, term, type, label,
    amount: Math.round(amount) || 0,
    direction,
    sourceId,
    addedBy,
    status: 'active',
    voidedBy: null,
    voidedAt: null,
    createdAt: now(),
    meta,
  };
}

/**
 * generateStudentItems(student, { fees, discounts, levies, services, enrolmentIds })
 *
 * Runs the four-layer logic ONCE to PRODUCE ledger items for a student — this
 * is what a term-open / enrolment / policy-apply trigger does in the PRD.
 * It does not return a total; it returns the items to append to the ledger.
 *
 * Discounts here mirror the prototype's per-student model (adjustments keyed by
 * studentId). In the real product this layer is driven by term policy, but the
 * item output shape is identical — only the trigger differs.
 */
interface GenArgs {
  fees?: Fee[]; discounts?: DiscountMap; levies?: Levy[]; services?: Service[];
  enrolmentIds?: string[]; term?: Term;
}
export function generateStudentItems(student: Student, { fees = [], discounts = {}, levies = [], services = [], enrolmentIds = [], term = DEFAULT_TERM }: GenArgs): LedgerItem[] {
  const cls = student.cls;
  const items: LedgerItem[] = [];

  // Layer 1 — fee schedule (debits)
  const feeLines = fees.filter(f => classesFor(f).includes(cls));
  let feeSubtotal = 0;
  for (const f of feeLines) {
    const base = (f.amounts[cls] || 0) + (student.boarding ? (f.boardingExtra[cls] || 0) : 0);
    if (base <= 0) continue;
    feeSubtotal += base;
    items.push(makeItem({
      studentId: student.id, term, type: 'fee', label: f.name,
      amount: base, direction: 'debit', sourceId: String(f.id), addedBy: 'system',
      meta: { category: f.category },
    }));
  }

  // Layer 2 — discounts & waivers (credits, calculated against fee subtotal only)
  for (const a of (discounts[student.id] || [])) {
    const deduction = a.valueType === 'pct'
      ? Math.round(feeSubtotal * a.value / 100)
      : a.value;
    if (deduction <= 0) continue;
    items.push(makeItem({
      studentId: student.id, term,
      type: a.type === 'staff_waiver' ? 'waiver' : 'discount',
      label: a.label,
      amount: deduction, direction: 'credit', sourceId: a.id, addedBy: a.approvedBy || 'system',
      meta: { adjType: a.type, valueType: a.valueType, value: a.value },
    }));
  }

  // Layer 3 — extra charges / levies (debits) — per-student assignment
  for (const l of levies.filter(l => (l.assignedTo || []).includes(student.id))) {
    items.push(makeItem({
      studentId: student.id, term, type: 'charge', label: l.name,
      amount: l.amount, direction: 'debit', sourceId: l.id, addedBy: 'system',
    }));
  }

  // Layer 4 — optional services (debits), opted-in per student
  const enrolled = enrolmentIds
    .map(id => services.find(s => s.id === id))
    .filter((s): s is Service => Boolean(s));
  for (const s of enrolled) {
    items.push(makeItem({
      studentId: student.id, term, type: 'service', label: s.name,
      amount: s.price, direction: 'debit', sourceId: s.id, addedBy: 'system',
      meta: { category: s.category },
    }));
  }

  return items;
}

/**
 * buildLedger(students, sources)
 * Convenience: generate items for every student. Returns a flat array — the
 * in-memory equivalent of the billable_items table after a term opens.
 */
export function buildLedger(students: Student[], { fees, discounts, levies, services, enrolments, term = DEFAULT_TERM }: LedgerSources): LedgerItem[] {
  const all: LedgerItem[] = [];
  for (const student of students) {
    all.push(...generateStudentItems(student, {
      fees, discounts, levies, services,
      enrolmentIds: enrolments[student.id] || [],
      term,
    }));
  }
  return all;
}

// ── Ledger mutations (append-only) ──────────────────────────────────────────
interface ManualArgs { studentId: StudentId; term?: Term; type: LedgerItemType; label: string; amount: number; direction: LedgerDirection; addedBy?: string; }
export function addManualItem(ledger: LedgerItem[], { studentId, term = DEFAULT_TERM, type, label, amount, direction, addedBy }: ManualArgs): LedgerItem[] {
  const item = makeItem({ studentId, term, type, label, amount, direction, sourceId: null, addedBy });
  return [...ledger, item];
}

export function voidItem(ledger: LedgerItem[], itemId: string, voidedBy = 'system'): LedgerItem[] {
  return ledger.map(it => it.id === itemId
    ? { ...it, status: 'voided', voidedBy, voidedAt: now() }
    : it);
}

export function activeItemsFor(ledger: LedgerItem[], studentId: StudentId, term = DEFAULT_TERM): LedgerItem[] {
  return ledger.filter(it => it.studentId === studentId && it.term === term && it.status === 'active');
}
