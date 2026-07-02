import { useState, useCallback, useMemo } from 'react';
import { computePayoutFees, payoutFeeLines, payoutReference } from '../utils/payout';

const now = () => new Date().toISOString();
let _txnSeq = 0;
const txnId = () => 'WTX-' + (Date.now().toString(36)) + '-' + (_txnSeq++).toString(36);

// Platform fee per cleared payment (school absorbs — see PRD §20.3)
const PLATFORM_FEE = 200;
// Payout fee per withdrawal (PRD §20, stream 3)
const PAYOUT_FEE = 100;

/**
 * useWallet — the school wallet.
 *
 * Two balances:
 *   ledger    — total received (uncleared, from the "webhook"); not withdrawable
 *   available — cleared & reconciled; withdrawable
 *
 * A simulated payment lands as a ledger-balance credit (a 'pending' movement).
 * Clearing it (reconciliation, or the manual "clear" action here) deducts the
 * platform fee and moves the net into available balance.
 *
 * States gate the product: created → collecting → withdrawable → subscribed → lapsed.
 * The wallet is owner-only; the PIN gates viewing the balance.
 */
export function useWallet({ kybDone = true, kycDone = true, subscriptionActive = true } = {}) {
  const [movements, setMovements] = useState<any[]>([]); // { id, type, label, gross, fee, net, direction, status, at }

  // ── PIN / access security ──────────────────────────────────────────────────
  // Demo note: the PIN lives in in-memory state and OTPs are simulated. In
  // production the PIN is hashed server-side, OTP issuance/verification, SIM-swap
  // detection and lockout are backend concerns. This models the FLOW truthfully.
  const [pin, setPin] = useState<string | null>(null);   // null until enrolled
  const [unlocked, setUnlocked] = useState(false);        // PIN entered this session?
  const [pinAttempts, setPinAttempts] = useState(0);      // wrong-attempt counter
  const [lockedUntil, setLockedUntil] = useState<number | null>(null); // lockout expiry (ms)
  const [payoutHoldUntil, setPayoutHoldUntil] = useState<number | null>(null); // post-reset cool-down

  const enrolled = pin !== null;
  const MAX_ATTEMPTS = 3;
  const LOCKOUT_MS = 30_000;          // 30s demo cooldown (prod: escalating, minutes)
  const RESET_HOLD_MS = 60_000;       // post-reset withdrawal hold (prod: 12–24 hrs)

  const pinLocked = lockedUntil != null && Date.now() < lockedUntil;
  const payoutHeld = payoutHoldUntil != null && Date.now() < payoutHoldUntil;

  // Complete first-time enrolment: set the 6-digit PIN and unlock.
  const enroll = useCallback((newPin: string) => {
    setPin(newPin);
    setUnlocked(true);
    setPinAttempts(0);
    setLockedUntil(null);
  }, []);

  // Verify the PIN on access (or payout). Returns true on success; tracks
  // attempts and locks after MAX_ATTEMPTS.
  const verifyPin = useCallback((entered: string) => {
    if (lockedUntil != null && Date.now() < lockedUntil) return false;
    if (entered === pin) {
      setUnlocked(true);
      setPinAttempts(0);
      setLockedUntil(null);
      return true;
    }
    setPinAttempts(a => {
      const next = a + 1;
      if (next >= MAX_ATTEMPTS) setLockedUntil(Date.now() + LOCKOUT_MS);
      return next;
    });
    return false;
  }, [pin, lockedUntil]);

  // Reset the PIN (after dual-channel OTP verification in the UI). Imposes the
  // post-reset withdrawal hold so a successful attacker can't immediately cash out.
  const resetPin = useCallback((newPin: string) => {
    setPin(newPin);
    setUnlocked(true);
    setPinAttempts(0);
    setLockedUntil(null);
    setPayoutHoldUntil(Date.now() + RESET_HOLD_MS);
  }, []);

  // ── Derived state ─────────────────────────────────────────────────────────
  const state = useMemo(() => {
    if (!kycDone) return 'created';
    if (!kybDone) return 'collecting';
    if (!subscriptionActive) return 'lapsed';
    return 'withdrawable';
  }, [kycDone, kybDone, subscriptionActive]);

  const ledgerBalance = useMemo(
    () => movements.filter(m => m.status !== 'voided')
      .reduce((s, m) => s + (m.direction === 'credit' ? m.gross : -m.gross), 0),
    [movements],
  );

  const availableBalance = useMemo(
    () => movements.reduce((s, m) => {
      // inflows: cleared/settled payments add their net (gross − platform fee)
      if (m.direction === 'credit' && (m.status === 'cleared' || m.status === 'settled')) {
        return s + m.net;
      }
      if (m.direction === 'debit') {
        // payout fee line items are already included in the parent's gross —
        // don't double-count them
        if (m.type === 'payout_fee') return s;
        // a payout commits funds the moment it's initiated; only a failed
        // payout returns them. Refunds debit immediately.
        if (m.type === 'withdrawal') {
          return m.status === 'failed' ? s : s - m.gross;
        }
        if (m.status === 'cleared' || m.status === 'settled') return s - m.gross;
      }
      return s;
    }, 0),
    [movements],
  );

  const pendingClearing = useMemo(
    () => movements.filter(m => m.status === 'pending' && m.direction === 'credit')
      .reduce((s, m) => s + m.gross, 0),
    [movements],
  );
    type ReceivePaymentInput = {
    amount: number;
    label: string;
    studentName: string;
    invoiceId?: string | null;
  };

  // ── Actions ───────────────────────────────────────────────────────────────
  // A payment arrives (from an invoice). Lands as PENDING in the ledger balance.
  const receivePayment = useCallback(({ amount, label, studentName, invoiceId }: ReceivePaymentInput)=> {
    const fee = PLATFORM_FEE;
    setMovements(prev => [{
      id: txnId(),
      type: 'payment',
      label: label || `Payment — ${studentName || 'parent'}`,
      studentName, 
      invoiceId,
      gross: amount,
      fee,
      net: amount - fee,
      direction: 'credit',
      status: 'pending',   // awaiting clearing/reconciliation
      at: now(),
    }, ...prev]);
  }, []);

  // Clear a pending payment → moves net into available (the reconciliation step).
  const clearPayment = useCallback((id) => {
    setMovements(prev => prev.map(m =>
      m.id === id && m.status === 'pending'
        ? { ...m, status: 'cleared', clearedAt: now() }
        : m));
  }, []);

  const clearAllPending = useCallback(() => {
    setMovements(prev => prev.map(m =>
      m.status === 'pending' && m.direction === 'credit'
        ? { ...m, status: 'cleared', clearedAt: now() }
        : m));
  }, []);

  // Withdraw to the verified bank account. Creates a PARENT payout movement
  // (status lifecycle: initiated → processing → settled/failed) plus standalone
  // child fee line items (transfer fee, statutory levy, VAT) each linked to the
  // parent via `linkedTo`. Fees are charged on top of the amount.
  //
  // Idempotency: a clientRef guards against double-submission — a repeat call
  // with the same clientRef is ignored.
  const withdraw = useCallback((amount, opts: any = {}) => {
    const fees = computePayoutFees(amount);
    const reference = opts.reference || payoutReference();
    const clientRef = opts.clientRef || reference;
    const at = now();
    const parentId = txnId();

    setMovements(prev => {
      // idempotency — ignore a duplicate submission
      if (prev.some(m => m.clientRef === clientRef)) return prev;

      const parent = {
        id: parentId,
        type: 'withdrawal',
        label: 'Payout to settlement account',
        reference,
        clientRef,
        destination: opts.destination || null,
        gross: fees.totalDebit,   // total leaving available = amount + all fees
        amount: fees.amount,      // the payout amount (to bank)
        fee: fees.totalFees,
        fees,                     // full fee breakdown snapshot
        net: fees.amount,
        direction: 'debit',
        status: 'initiated',      // lifecycle starts here
        at,
      };

      // standalone, linked fee line items
      const feeItems = payoutFeeLines(fees).map(line => ({
        id: txnId(),
        type: 'payout_fee',
        feeKind: line.kind,
        label: line.label,
        linkedTo: parentId,       // ← links back to the parent payout
        reference,
        gross: line.amount,
        amount: line.amount,
        fee: 0,
        net: line.amount,
        direction: 'debit',
        status: 'initiated',
        at,
      }));

      return [parent, ...feeItems, ...prev];
    });

    return { id: parentId, reference, clientRef, fees };
  }, []);

  // Advance a payout's status (and its linked fee items together). In production
  // this is driven by the BaaS/NIBSS webhook; here it's the settlement simulator.
  const advancePayout = useCallback((parentId: string, status: 'processing' | 'settled' | 'failed') => {
    setMovements(prev => prev.map(m =>
      (m.id === parentId || m.linkedTo === parentId)
        ? { ...m, status, [`${status}At`]: now() }
        : m));
  }, []);

  // Simulate the async settlement path: initiated → processing → settled.
  // (A real failure path would reverse the debit; settled is the happy path.)
  const settlePayout = useCallback((parentId: string) => {
    advancePayout(parentId, 'processing');
    setTimeout(() => advancePayout(parentId, 'settled'), 1400);
  }, [advancePayout]);

  // Refund — money returned to a parent. A debit against available funds
  // (only 'cash' refunds touch the wallet; 'credit to next term' does not).
  const refund = useCallback(({ amount, studentName, receiptId, label }) => {
    setMovements(prev => [{
      id: txnId(),
      type: 'refund',
      label: label || `Refund — ${studentName}`,
      gross: amount,
      fee: 0,
      net: amount,
      direction: 'debit',
      status: 'cleared',
      refundOf: receiptId || null,
      at: now(),
    }, ...prev]);
  }, []);

  const unlock = useCallback(() => setUnlocked(true), []);
  const lock = useCallback(() => setUnlocked(false), []);

  // Tier for a withdrawal amount (PRD §3.3)
  const tierFor = useCallback((amount) => {
    if (amount <= 100000) return { tier: 1, label: 'PIN only', auth: ['pin'] };
    if (amount <= 1000000) return { tier: 2, label: 'PIN + OTP', auth: ['pin', 'otp'] };
    return { tier: 3, label: 'PIN + OTP + manual review', auth: ['pin', 'otp', 'review'] };
  }, []);

  return {
    walletState: state,
    ledgerBalance,
    availableBalance,
    pendingClearing,
    movements,
    enrolled,
    unlocked,
    unlock,
    lock,
    enroll,
    verifyPin,
    resetPin,
    pinAttempts,
    pinLocked,
    lockedUntil,
    payoutHeld,
    payoutHoldUntil,
    maxAttempts: MAX_ATTEMPTS,
    receivePayment,
    clearPayment,
    clearAllPending,
    withdraw,
    advancePayout,
    settlePayout,
    computePayoutFees,
    refund,
    tierFor,
    PLATFORM_FEE,
    PAYOUT_FEE,
  };
}
