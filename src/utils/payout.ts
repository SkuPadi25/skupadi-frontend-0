/**
 * Nigerian payout fee model — the single source of truth for what a withdrawal
 * costs. Kept pure and separate so the modal, the wallet ledger, the receipt
 * and the transaction table all bill identically.
 *
 * Fee structure:
 *   • Processing fee — flat ₦100 on EVERY payout.
 *   • Statutory levy — EMTL (Electronic Money Transfer Levy), ₦50, applies to
 *                      payouts of ₦10,000 AND ABOVE (inclusive threshold).
 *   • VAT            — 7.5% on the ₦100 processing fee (the VAT-able service
 *                      charge), on EVERY payout. The statutory levy is a
 *                      government charge and is not itself VAT-able.
 *
 * Fees are charged ON TOP of the payout: the beneficiary receives the full
 * amount, and the wallet is debited (amount + total fees).
 */

export const PAYOUT_FEE = 100;            // flat processing fee (every payout)
export const STATUTORY_FEE = 50;          // EMTL levy (≥ ₦10,000)
export const VAT_RATE = 0.075;            // 7.5%
export const STATUTORY_THRESHOLD = 10000; // statutory levy applies at/above this

export interface PayoutFees {
  amount: number;        // what leaves to the bank (beneficiary receives this)
  processingFee: number; // flat ₦100 processing fee
  statutoryFee: number;  // EMTL levy (0 below threshold)
  vat: number;           // 7.5% VAT on the processing fee
  totalFees: number;     // processingFee + statutoryFee + vat
  totalDebit: number;    // amount + totalFees (debited from available)
  leviedStatutory: boolean; // true when amount ≥ ₦10,000
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computePayoutFees(amount: number): PayoutFees {
  const leviedStatutory = amount >= STATUTORY_THRESHOLD;     // ₦10,000 and above
  const processingFee = PAYOUT_FEE;                           // every payout
  const statutoryFee = leviedStatutory ? STATUTORY_FEE : 0;   // ≥ ₦10,000
  const vat = round2(processingFee * VAT_RATE);               // 7.5% on processing fee, every payout
  const totalFees = round2(processingFee + statutoryFee + vat);
  const totalDebit = round2(amount + totalFees);
  return { amount, processingFee, statutoryFee, vat, totalFees, totalDebit, leviedStatutory };
}

/** The fee line items a payout generates, in display order. Each becomes a
 *  standalone, linked row in the wallet ledger and the transactions table. */
export interface PayoutFeeLine {
  kind: 'processing_fee' | 'statutory_fee' | 'vat';
  label: string;
  amount: number;
}

export function payoutFeeLines(fees: PayoutFees): PayoutFeeLine[] {
  const lines: PayoutFeeLine[] = [
    { kind: 'processing_fee', label: 'Processing fee', amount: fees.processingFee },
  ];
  if (fees.statutoryFee > 0) {
    lines.push({ kind: 'statutory_fee', label: 'Statutory levy (EMTL)', amount: fees.statutoryFee });
  }
  if (fees.vat > 0) {
    lines.push({ kind: 'vat', label: 'VAT (7.5% on processing fee)', amount: fees.vat });
  }
  return lines;
}

// ── Payout status lifecycle ──────────────────────────────────────────────────
// initiated → processing → settled | failed   (failed funds are returned)
export type PayoutStatus = 'initiated' | 'processing' | 'settled' | 'failed';

export const PAYOUT_STATUS_META: Record<PayoutStatus, { label: string; tone: string }> = {
  initiated:  { label: 'Initiated',  tone: 'sky' },
  processing: { label: 'Processing', tone: 'amber' },
  settled:    { label: 'Settled',    tone: 'green' },
  failed:     { label: 'Failed',     tone: 'coral' },
};

let _payoutSeq = 0;
/** NIP-style transfer reference. Real refs come from the BaaS/NIBSS; this is a
 *  representative, unique, idempotency-friendly reference for the demo. */
export function payoutReference(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const seq = (_payoutSeq++).toString(36).toUpperCase().padStart(2, '0');
  return `NIP-${stamp}-${seq}`;
}
