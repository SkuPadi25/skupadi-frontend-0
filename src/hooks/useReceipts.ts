import { useState, useCallback } from 'react';

import type { Receipt, StudentId } from '../types';
const now = () => new Date().toISOString();
let _seq = 108; // receipt sequence (continues from a believable number)

function receiptNo(term = 'T3', yEnd = '2025') {
  _seq += 1;
  return `RCP-${yEnd}-${term}-${String(_seq).padStart(4, '0')}`;
}

/**
 * useReceipts — receipts as a standard feature.
 *
 * Every payment (full or partial) produces ONE immutable, numbered receipt:
 * a permanent record of that transaction — who paid, how much, for which
 * student/invoice, when, the balance remaining after, and the method.
 * Receipts are never edited; a correction is a new transaction (refund/reversal).
 */
export function useReceipts() {
  const [receipts, setReceipts] = useState<Receipt[]>([
    // a couple of seeded historical receipts so the list isn't empty
    { id: 'RCP-2025-T3-0101', invoiceId: 'INV-2025-T3-0031', studentId: 'GCI/JSS1/001', studentName: 'Adaeze Okonkwo', guardian: 'Mrs. Ngozi Okonkwo', cls: 'JSS 1',
      amount: 230000, method: 'Parent app · wallet', invoiceTotal: 321500, balanceAfter: 91500, at: '2026-06-18T10:12:00Z' },
    { id: 'RCP-2025-T3-0104', invoiceId: 'INV-2025-T3-0035', studentId: 'GCI/SS1/001', studentName: 'Chidinma Nwosu', guardian: 'Dr. Ifeoma Nwosu', cls: 'SS 1',
      amount: 255000, method: 'Parent app · wallet', invoiceTotal: 255000, balanceAfter: 0, at: '2026-06-19T14:30:00Z' },
  ]);

  // Issue a receipt for a payment. Returns the immutable record.
  const issue = useCallback(({ invoiceId, studentId, studentName, guardian, cls, amount, invoiceTotal, balanceAfter, method = 'Parent app · wallet' }) => {
    const record = {
      id: receiptNo(),
      invoiceId, studentId, studentName, guardian, cls,
      amount, invoiceTotal,
      balanceAfter: Math.max(0, balanceAfter),
      method,
      at: now(),
    };
    setReceipts(prev => [record, ...prev]);
    return record;
  }, []);

  const forStudent = useCallback((studentId) => receipts.filter(r => r.studentId === studentId), [receipts]);
  const byId = useCallback((id) => receipts.find(r => r.id === id), [receipts]);

  return { receipts, issue, forStudent, byId };
}
