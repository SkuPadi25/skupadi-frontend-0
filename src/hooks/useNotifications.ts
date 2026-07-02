import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();
let _seq = 0;
const nid = () => 'ntf-' + (Date.now().toString(36)) + '-' + (_seq++).toString(36);

// Notification categories → icon + tone
export const NOTIF_KINDS = {
  exception:   { icon: 'warning', tone: 'coral'  },  // reconciliation exception
  approval:    { icon: 'edit', tone: 'amber'  },  // something awaiting approval
  payment:     { icon: 'money', tone: 'green'  },  // money received
  payout:    { icon: 'wallet', tone: 'green' }, 
  user:        { icon: 'user', tone: 'sky'    },  // user/account change
  student:     { icon: 'student', tone: 'purple' },  // enrolment / lifecycle
  system:      { icon: 'bell', tone: 'gray'   },  // term-open, imports, general
};
type Notification = {
  id: string;
  kind: keyof typeof NOTIF_KINDS;
  audience: string[];
  title: string;
  body: string;
  link: string | null;
  at: string;
  read: boolean;
};
/**
 * useNotifications — the in-app staff feed (system → staff).
 *
 * Each notification carries an `audience` (roles that should see it) and an
 * optional `link` (page to deep-link to). The feed is filtered to the current
 * user's role. Distinct from outbound parent messaging.
 */
export function useNotifications({ role }) {
  const [items, setItems] = useState<Notification[]>([
    { id: 'n1', kind: 'exception', audience: ['owner', 'accountant'], link: 'reconciliation',
      title: 'Reconciliation exception', body: 'A ₦230,000 payment was recorded but the bank file shows no settlement.', at: '2026-06-24T06:05:00Z', read: false },
    { id: 'n2', kind: 'approval', audience: ['owner'], link: 'discounts',
      title: 'Discount exception awaiting approval', body: 'Bursar requested a 100% staff-child waiver for Tobiloba Adeyemi.', at: '2026-06-24T09:02:00Z', read: false },
    { id: 'n3', kind: 'user', audience: ['owner'], link: 'users',
      title: 'Invite pending', body: 'Mr. Tunde Bakare (Director) hasn’t accepted their invite yet.', at: '2026-06-23T15:40:00Z', read: false },
    { id: 'n4', kind: 'payment', audience: ['owner', 'bursar', 'accountant'], link: 'transactions',
      title: 'Payment received', body: '₦255,000 received from the Okonkwo family.', at: '2026-06-23T11:20:00Z', read: true },
    { id: 'n5', kind: 'system', audience: ['owner'], link: null,
      title: 'New term not opened', body: 'You haven’t opened the current term. Open it to generate bills.', at: '2026-06-22T08:00:00Z', read: true },
  ]);

  // Role-filtered feed, newest first
  const feed = useMemo(
    () => items
      .filter(n => n.audience.includes(role))
      .sort((a, b) => (a.at < b.at ? 1 : -1)),
    [items, role],
  );

  const unread = useMemo(() => feed.filter(n => !n.read).length, [feed]);

  const push = useCallback(
  ({
    kind,
    audience,
    title,
    body,
    link = null,
  }: Omit<Notification, "id" | "at" | "read">) => {
    setItems(prev => [{ id: nid(), kind, audience, title, body, link, at: now(), read: false }, ...prev]);
  }, []);

  const markRead = useCallback((id) =>
    setItems(prev => prev.map(n => n.id === id ? { ...n, read: true } : n)), []);

  const markAllRead = useCallback(() =>
    setItems(prev => prev.map(n => n.audience.includes(role) ? { ...n, read: true } : n)), [role]);

  return { feed, unread, push, markRead, markAllRead };
}
