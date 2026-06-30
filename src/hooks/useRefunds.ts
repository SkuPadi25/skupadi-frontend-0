import { useState, useCallback } from 'react';

import type { CreditNote, StudentId } from '../types';
const now = () => new Date().toISOString();
let _seq = 14;
const creditNoteNo = () => `CRN-2025-T3-${String(++_seq).padStart(4, '0')}`;

// Why a refund is being issued (drives the record + parent message).
export const REFUND_REASONS = [
  { id: 'overpayment',  label: 'Overpayment' },
  { id: 'duplicate',    label: 'Duplicate payment' },
  { id: 'billing_error',label: 'Billing / charge error' },
  { id: 'withdrawal',   label: 'Student withdrawal (pro-rata)' },
  { id: 'goodwill',     label: 'Goodwill / discretionary' },
];

// How the money is returned.
export const REFUND_METHODS = [
  { id: 'cash',   label: 'Refund to parent', hint: 'Returns money to the parent’s wallet/bank. Debits available funds.' },
  { id: 'credit', label: 'Credit to next term', hint: 'Held as a credit on the student’s account. Does not move money now.' },
];

/**
 * useRefunds — refunds/reversals as immutable credit notes.
 *
 * A refund is never an edit: it's a new reversing record referencing the
 * original receipt, authorised with a reason, issued as a numbered credit note.
 * The method fork ('cash' vs 'credit') decides whether money leaves the wallet
 * now or is held as account credit for next term.
 */
export function useRefunds() {
  const [notes, setNotes] = useState<CreditNote[]>([]);

  const issue = useCallback(({ receiptId, studentId, studentName, guardian, cls, amount, method, reason, note, authorisedBy }) => {
    const record = {
      id: creditNoteNo(),
      receiptId, studentId, studentName, guardian, cls,
      amount, method, reason, note: note || '',
      authorisedBy: authorisedBy || 'Owner',
      at: now(),
    };
    setNotes(prev => [record, ...prev]);
    return record;
  }, []);

  const forReceipt = useCallback((receiptId) => notes.filter(n => n.receiptId === receiptId), [notes]);
  const forStudent = useCallback((studentId) => notes.filter(n => n.studentId === studentId), [notes]);

  // How much of a receipt has already been refunded (to cap further refunds).
  const refundedAmount = useCallback(
    (receiptId) => notes.filter(n => n.receiptId === receiptId).reduce((s, n) => s + n.amount, 0),
    [notes],
  );

  return { notes, issue, forReceipt, forStudent, refundedAmount };
}
