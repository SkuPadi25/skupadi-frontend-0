/**
 * Core domain types for SkuPadi.
 *
 * These describe the money-touching shapes that flow through the ledger,
 * invoices, payments and receipts. They are the contract the backend API will
 * also implement — keeping these accurate is what makes the codebase safe to
 * change. Start here; let components adopt these types over time.
 */

// ── Identifiers ──────────────────────────────────────────────────────────────
export type StudentId = string;   // e.g. 'GCI/JSS1/001'
export type Term = string;        // e.g. '2024-2025-T3'
export type ISODate = string;     // 'YYYY-MM-DD'
export type ISODateTime = string; // full ISO timestamp

export type Role = 'owner' | 'director' | 'bursar' | 'accountant';

// ── Students ─────────────────────────────────────────────────────────────────
export type StudentLifecycle = 'active' | 'withdrawn' | 'graduated';

export interface Student {
  id: StudentId;
  name: string;
  cls: string;              // class label, e.g. 'JSS 1'
  guardian: string;
  phone?: string;           // guardian contact phone, for messaging
  boarding: boolean;
  parentLinked: boolean;    // parent has provisioned the KYC wallet in the app
  planId?: string | null;   // payment-plan id, if any
  paid: number;             // amount paid this term (kobo-free naira integer)
  lifecycle?: StudentLifecycle;
}

// ── Fees, discounts, levies, services ────────────────────────────────────────
export interface Fee {
  id: string | number;
  name: string;
  category?: string;
  termly?: boolean;
  amounts: Record<string, number>;        // per-class amount
  boardingExtra: Record<string, number>;  // per-class boarding surcharge
  applicableTo?: 'all' | 'JSS' | 'SS' | string; // class scope selector
}

export type DiscountKind = 'sibling' | 'scholarship' | 'bursary' | 'staff_waiver' | 'early_bird' | string;
export type DiscountValueType = 'pct' | 'fixed';

export interface Discount {
  id: string;
  type: DiscountKind;
  label: string;
  valueType: DiscountValueType;
  value: number;             // percent (0–100) when valueType='pct', else naira
  approvedBy?: string;
  note?: string;
}

/** studentId → discounts applied to that student. */
export type DiscountMap = Record<StudentId, Discount[]>;

/** Extra charge — one-off levy applied to an explicit per-student roster. */
export interface Levy {
  id: string;
  name: string;
  amount: number;            // per student
  dueDate: ISODate;
  description?: string;
  status: 'active' | 'archived';
  assignedTo: StudentId[];   // the billed roster — NOT class-based
}

/** Service — a rated, opt-in subscription (transport route, meals, boarding…). */
export interface Service {
  id: string;
  name: string;
  category: 'transport' | 'meals' | 'boarding' | 'lessons' | 'other' | string;
  description?: string;
  price: number;             // per term
  active: boolean;
  applicableTo?: 'all' | 'boarding' | 'day';
}

/** studentId → serviceIds the student is enrolled in. */
export type Enrolments = Record<StudentId, string[]>;

// ── Ledger ───────────────────────────────────────────────────────────────────
export type LedgerItemType = 'fee' | 'discount' | 'waiver' | 'charge' | 'service' | 'adjustment';
export type LedgerDirection = 'debit' | 'credit';
export type LedgerItemStatus = 'active' | 'voided';

/** The atomic billable fact. Everything on a bill is one of these.
 *  Append-only: items are VOIDED, never deleted. */
export interface LedgerItem {
  id: string;
  studentId: StudentId;
  term: Term;
  type: LedgerItemType;
  label: string;
  amount: number;            // always positive; `direction` decides sign
  direction: LedgerDirection;
  sourceId: string | null;   // links back to fee/levy/service/discount (null if manual)
  addedBy: string;           // 'system' | a user name
  status: LedgerItemStatus;
  voidedBy: string | null;
  voidedAt: ISODateTime | null;
  createdAt: ISODateTime;
  meta: Record<string, unknown>;
}

/** Sources consumed when generating ledger items for students. */
export interface LedgerSources {
  fees: Fee[];
  discounts: DiscountMap;
  levies: Levy[];
  services: Service[];
  enrolments: Enrolments;
  term?: Term;
}

/** A billing line (a debit fee/charge/service the student owes). */
export interface BillLine {
  label: string;
  base: number;
  itemId?: string;
}

/** A discount/adjustment line (a credit reducing what's owed). */
export interface BillAdjustment {
  label: string;
  deduction: number;
  id?: string;
  adjType?: unknown;
  itemId?: string;
}

export interface LevyLine {
  label: string;
  amount: number;
  levyId: string;
  itemId?: string;
}

export interface ServiceLine {
  label: string;
  amount: number;
  serviceId: string;
  category?: unknown;
  itemId?: string;
}

/** The summarised bill — the output of summariseItems(). */
export interface Bill {
  lines: BillLine[];
  subtotal: number;
  adjs: BillAdjustment[];
  totalDeductions: number;
  levyLines: LevyLine[];
  totalLevies: number;
  serviceLines: ServiceLine[];
  totalServices: number;
  total: number;
  items: LedgerItem[];
}

// ── Invoices ─────────────────────────────────────────────────────────────────
export type InvoiceType = 'essential' | 'services' | 'levy';
export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'paid' | 'void';

/** A frozen, billable document. A student may hold one per (type, source). */
export interface Invoice {
  id: string;                // 'INV-2025-T3-NNNN'
  type: InvoiceType;
  sourceId: string | null;   // levyId for levy invoices
  title: string;
  studentId: StudentId;
  studentName: string;
  cls: string;
  guardian: string;
  term: Term;
  // frozen snapshot of the relevant bill slice
  items: LedgerItem[];
  lines: BillLine[];
  subtotal: number;
  adjs: BillAdjustment[];
  totalDeductions: number;
  levyLines: LevyLine[];
  totalLevies: number;
  serviceLines: ServiceLine[];
  totalServices: number;
  totalDue: number;
  amountPaid: number;
  planId: string | null;
  planName: string | null;
  parentLinked: boolean;
  status: InvoiceStatus;
  createdAt: ISODateTime;
  sentAt: ISODateTime | null;
  viewedAt: ISODateTime | null;
  paidAt: ISODateTime | null;
  dueDate: ISODate;
}

// ── Payments, receipts, refunds ──────────────────────────────────────────────
export type PaymentMethod = 'Bank transfer' | 'Card' | 'Cash' | 'Wallet' | string;
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'reversed';

export interface Transaction {
  id: string;
  studentId: StudentId;
  amount: number;
  ref: string;
  date: ISODate;
  method: PaymentMethod;
  status: PaymentStatus;
}

/** Immutable receipt issued on payment — RCP-numbered, never edited. */
export interface Receipt {
  id: string;                // 'RCP-2025-T3-NNNN'
  invoiceId?: string;
  studentId?: StudentId;
  studentName?: string;
  guardian?: string;
  cls?: string;
  amount: number;
  invoiceTotal?: number;
  balanceAfter: number;
  method: PaymentMethod;
  at: ISODateTime;           // issued timestamp
  term?: Term;
}

/** Immutable credit note for a refund/reversal — CRN-numbered. */
export interface CreditNote {
  id: string;                // 'CRN-2025-T3-NNNN'
  receiptId: string;
  studentId: StudentId;
  amount: number;
  reason: string;
  fork: 'refund-to-parent' | 'credit-to-next-term';
  authorisedBy: string;
  issuedAt: ISODateTime;
  term: Term;
}

// ── Invoice type metadata (mirrors INVOICE_TYPES in useInvoices) ──────────────
export interface InvoiceTypeMeta { label: string; short: string }
