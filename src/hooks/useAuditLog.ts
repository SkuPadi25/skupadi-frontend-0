import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();
let _seq = 0;
const aid = () => 'evt-' + (Date.now().toString(36)) + '-' + (_seq++).toString(36);

// Event categories → icon + tone. Mirrors the modules that generate events.
export const AUDIT_CATEGORIES = {
  auth:        { label: 'Sign-in & security', icon: 'shield', tone: 'sky' },
  user:        { label: 'User management',    icon: 'user', tone: 'purple' },
  billing:     { label: 'Billing & fees',     icon: 'receipt', tone: 'amber' },
  payment:     { label: 'Payments',           icon: 'money', tone: 'green' },
  wallet:      { label: 'Wallet & settlement',icon: 'wallet', tone: 'green' },
  reconciliation: { label: 'Reconciliation',  icon: 'reconcile', tone: 'coral' },
  discount:    { label: 'Discounts',          icon: 'slider', tone: 'amber' },
  student:     { label: 'Students',           icon: 'student', tone: 'purple' },
  config:      { label: 'Configuration',      icon: 'gear', tone: 'gray' },
  messaging:   { label: 'Messaging',          icon: 'envelope', tone: 'sky' },
};

// Seed: a realistic recent history across modules. In production this is an
// append-only table written by every action, never edited or deleted.
const SEED = [
  { cat: 'auth',     actor: 'Mrs. Folake Adeyinka', action: 'Signed in', target: 'owner@greenfield.ng', at: '2026-06-24T18:20:00Z' },
  { cat: 'reconciliation', actor: 'Mrs. Grace Eze', action: 'Resolved exception', target: 'Amount mismatch · TXN-8839 (₦500)', at: '2026-06-24T10:14:00Z' },
  { cat: 'discount', actor: 'Mr. Olubunmi Adesanya', action: 'Requested discount exception', target: 'Tobiloba Adeyemi · 100% staff-child waiver', at: '2026-06-24T09:02:00Z' },
  { cat: 'payment',  actor: 'System', action: 'Payment received', target: '₦255,000 · Okonkwo family', at: '2026-06-23T11:20:00Z' },
  { cat: 'user',     actor: 'Mrs. Folake Adeyinka', action: 'Invited user', target: 'Mr. Tunde Bakare (Director)', at: '2026-06-23T15:40:00Z' },
  { cat: 'billing',  actor: 'Mr. Olubunmi Adesanya', action: 'Created extra charge', target: 'Excursion levy · JSS 1–3 · ₦15,000', at: '2026-06-22T14:05:00Z' },
  { cat: 'config',   actor: 'Mrs. Folake Adeyinka', action: 'Opened term', target: '2024/2025 — Third Term · 10 bills generated', at: '2026-06-22T08:10:00Z' },
  { cat: 'wallet',   actor: 'Mrs. Folake Adeyinka', action: 'Withdrew to settlement account', target: '₦500,000 → Wema ····6780', at: '2026-06-21T16:30:00Z' },
  { cat: 'student',  actor: 'Mr. Olubunmi Adesanya', action: 'Imported students', target: '8 students · 5 families', at: '2026-06-20T13:00:00Z' },
  { cat: 'auth',     actor: 'Mr. Olubunmi Adesanya', action: 'Failed sign-in (2 of 3)', target: 'bursar@greenfield.ng', at: '2026-06-20T07:55:00Z' },
];

export function useAuditLog() {
  const [events, setEvents] = useState(() =>
    SEED.map(e => ({ id: aid(), ...e })));

  // Append-only — the only write operation. No edit, no delete.
  const log = useCallback((cat, action, target, actor = 'System') => {
    setEvents(prev => [{ id: aid(), cat, action, target, actor, at: now() }, ...prev]);
  }, []);

  const sorted = useMemo(
    () => [...events].sort((a, b) => (a.at < b.at ? 1 : -1)),
    [events],
  );

  return { events: sorted, log };
}
