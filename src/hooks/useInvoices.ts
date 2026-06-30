import { useState, useCallback } from 'react';
import type { Invoice, InvoiceType, Student, StudentId, Term, ISODate, LedgerItem, InvoiceTypeMeta } from '../types';
import { summariseItems } from '../utils/billing';
import { activeItemsFor } from '../utils/ledger';

const DEFAULT_TERM = '2024-2025-T3';

// Invoice types — each is billed and paid separately.
export const INVOICE_TYPES: Record<InvoiceType, InvoiceTypeMeta> = {
  essential: { label: 'Essential fees', short: 'Tuition' },
  services:  { label: 'Services',       short: 'Services' },
  levy:      { label: 'Extra charge',   short: 'Charge' },
};

let _seq = 42; // invoice sequence counter (continues from a believable number)
const now = () => new Date().toISOString();

function invoiceNo(term = DEFAULT_TERM) {
  const [, yEnd] = term.split('-'); // '2025'
  const t = term.split('-').pop();   // 'T3'
  _seq += 1;
  return `INV-${yEnd}-${t}-${String(_seq).padStart(4, '0')}`;
}

/**
 * useInvoices — invoices are SNAPSHOTS of the billable-items ledger.
 *
 * At generation, the student's active items are copied into the invoice. Later
 * changes to the ledger do NOT alter an issued invoice. State flows
 * draft → sent → viewed → paid. A simulated payment marks paid + (in the demo)
 * credits the wallet through the provided callback.
 */
export function useInvoices({ ledger, students, plans }: { ledger: LedgerItem[]; students: Student[]; plans: any[] }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const studentById = useCallback(
    (id: StudentId) => students.find(s => s.id === id),
    [students],
  );

  // Build one invoice snapshot for a student, of a given TYPE, slicing only that
  // type's portion of the bill. essential = tuition − discounts; services =
  // consolidated service lines; levy = one specific levy line.
const snapshot = useCallback((student: Student, { type = 'essential', term = DEFAULT_TERM, dueDate, levyId, levyName }: { type?: InvoiceType; term?: Term; dueDate?: ISODate; levyId?: string; levyName?: string } = {}): Invoice => {
    const bill = summariseItems(activeItemsFor(ledger, student.id, term));
    const plan = plans.find(p => p.id === student.planId) || null;

    let lines: any[] = [], adjs: any[] = [], levyLines: any[] = [], serviceLines: any[] = [], total = 0, title = '', sourceId: string | null = null;
    if (type === 'essential') {
      lines = bill.lines; adjs = bill.adjs;
      total = Math.max(0, bill.subtotal - bill.totalDeductions);
      title = 'Essential fees';
    } else if (type === 'services') {
      serviceLines = bill.serviceLines;
      total = bill.totalServices;
      title = 'Services';
    } else if (type === 'levy') {
      levyLines = bill.levyLines.filter(l => l.levyId === levyId);
      total = levyLines.reduce((s, l) => s + l.amount, 0);
      title = levyName || (levyLines[0]?.label) || 'Extra charge';
      sourceId = levyId ?? null;
    }

    return {
      id: invoiceNo(term),
      type, sourceId, title,
      studentId: student.id,
      studentName: student.name,
      cls: student.cls,
      guardian: student.guardian,
      term,
      items: bill.items.map(it => ({ ...it })),
      lines,
      subtotal: lines.reduce((s, l) => s + l.base, 0),
      adjs,
      totalDeductions: adjs.reduce((s, x) => s + x.deduction, 0),
      levyLines,
      totalLevies: levyLines.reduce((s, l) => s + l.amount, 0),
      serviceLines,
      totalServices: serviceLines.reduce((s, l) => s + l.amount, 0),
      totalDue: total,
      amountPaid: 0,
      planId: plan?.id || null,
      planName: plan?.name || null,
      parentLinked: !!student.parentLinked,
      status: 'draft',
      createdAt: now(),
      sentAt: null,
      viewedAt: null,
      paidAt: null,
      dueDate: dueDate || '2025-04-28',
    };
  }, [ledger, plans]);

  // The active ESSENTIAL invoice for a student this term (the primary bill).
  const invoiceFor = useCallback(
    (studentId: StudentId, term: Term = DEFAULT_TERM) =>
      invoices.find((iv: Invoice) => iv.studentId === studentId && iv.term === term && (iv.type || 'essential') === 'essential'),
    [invoices],
  );

  // Dedup key — a student can now hold multiple invoices, one per (type, source).
  const keyOf = (iv: Invoice) => `${iv.studentId}|${iv.term || DEFAULT_TERM}|${iv.type || 'essential'}|${iv.sourceId || ''}`;

  // Generate ESSENTIAL drafts for a set of students (skips those who already have one).
  const generateDrafts = useCallback((studentIds: StudentId[], opts: any = {}) => {
    const created: string[] = [];
    setInvoices((prev: Invoice[]) => {
      const existing = new Set(prev.map(keyOf));
      const next = [...prev];
      studentIds.forEach(id => {
        const s = studentById(id);
        if (!s) return;
        const inv = snapshot(s, { ...opts, type: 'essential' });
        if (existing.has(keyOf(inv))) return; // one active essential invoice per student/term
        next.push(inv);
        created.push(inv.id);
      });
      return next;
    });
    return created;
  }, [snapshot, studentById]);

  // Generate AND send ESSENTIAL invoices in one action.
  const generateAndSend = useCallback((studentIds: StudentId[], opts: any = {}) => {
    setInvoices((prev: Invoice[]) => {
      const existing = new Set(prev.map(keyOf));
      const next = [...prev];
      studentIds.forEach(id => {
        const s = studentById(id);
        if (!s) return;
        const inv = snapshot(s, { ...opts, type: 'essential' });
        const k = keyOf(inv);
        if (existing.has(k)) {
          const idx = next.findIndex((iv: Invoice) => keyOf(iv) === k);
          if (idx >= 0 && next[idx].status === 'draft') {
            next[idx] = { ...next[idx], status: 'sent', sentAt: now() };
          }
          return;
        }
        next.push({ ...inv, status: 'sent', sentAt: now() });
      });
      return next;
    });
  }, [snapshot, studentById]);

  // Issue ONE consolidated SERVICES invoice per enrolled student (skips those
  // with no services, and those who already have an active services invoice).
  const issueServicesInvoices = useCallback((studentIds: StudentId[], opts: any = {}) => {
    const created: string[] = [];
    setInvoices((prev: Invoice[]) => {
      const existing = new Set(prev.map(keyOf));
      const next = [...prev];
      studentIds.forEach(id => {
        const s = studentById(id);
        if (!s) return;
        const inv = snapshot(s, { ...opts, type: 'services', dueDate: opts.dueDate });
        if (inv.totalDue <= 0) return;          // no services → no invoice
        if (existing.has(keyOf(inv))) return;   // already issued this term
        next.push({ ...inv, status: 'sent', sentAt: now() });
        created.push(inv.id);
      });
      return next;
    });
    return created;
  }, [snapshot, studentById]);

  // Issue ONE invoice for a specific levy, to each assigned student.
  const issueLevyInvoice = useCallback((levyId: string, levyName: string, studentIds: StudentId[], opts: any = {}) => {
    const created: string[] = [];
    setInvoices((prev: Invoice[]) => {
      const existing = new Set(prev.map(keyOf));
      const next = [...prev];
      studentIds.forEach(id => {
        const s = studentById(id);
        if (!s) return;
        const inv = snapshot(s, { ...opts, type: 'levy', levyId, levyName, dueDate: opts.dueDate });
        if (inv.totalDue <= 0) return;          // levy not on this student's ledger
        if (existing.has(keyOf(inv))) return;   // already issued
        next.push({ ...inv, status: 'sent', sentAt: now() });
        created.push(inv.id);
      });
      return next;
    });
    return created;
  }, [snapshot, studentById]);

  const sendInvoice = useCallback((invId: string) => {
    setInvoices((prev: Invoice[]) => prev.map(iv =>
      iv.id === invId && iv.status === 'draft'
        ? { ...iv, status: 'sent', sentAt: now() }
        : iv));
  }, []);

  const sendAllDrafts = useCallback(() => {
    setInvoices((prev: Invoice[]) => prev.map(iv =>
      iv.status === 'draft' ? { ...iv, status: 'sent', sentAt: now() } : iv));
  }, []);

  // Simulate the parent opening the invoice link.
  const markViewed = useCallback((invId: string) => {
    setInvoices((prev: Invoice[]) => prev.map(iv =>
      iv.id === invId && iv.status === 'sent'
        ? { ...iv, status: 'viewed', viewedAt: now() }
        : iv));
  }, []);

  // Simulate a payment landing (full or partial). Returns the amount applied.
  const simulatePayment = useCallback((invId: string, amount?: number) => {
    setInvoices((prev: Invoice[]) => prev.map(iv => {
      if (iv.id !== invId) return iv;
      const pay = amount == null ? (iv.totalDue - iv.amountPaid) : amount;
      const paid = Math.min(iv.totalDue, iv.amountPaid + pay);
      const fullyPaid = paid >= iv.totalDue;
      return {
        ...iv,
        amountPaid: paid,
        status: fullyPaid ? 'paid' : (iv.status === 'draft' ? 'sent' : iv.status),
        paidAt: fullyPaid ? now() : iv.paidAt,
      };
    }));
  }, []);

  const voidInvoice = useCallback((invId: string) => {
    setInvoices((prev: Invoice[]) => prev.filter(iv => iv.id !== invId));
  }, []);

  return {
    invoices,
    invoiceFor,
    generateDrafts,
    generateAndSend,
    issueServicesInvoices,
    issueLevyInvoice,
    sendInvoice,
    sendAllDrafts,
    markViewed,
    simulatePayment,
    voidInvoice,
  };
}
