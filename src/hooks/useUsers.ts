import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();
const MAX_SEATS = 4;
const LOCKOUT_THRESHOLD = 3;       // wrong attempts before lockout
const DEMO_PASSWORD = 'demo1234';  // every seeded user shares this for the demo

let _seq = 0;
const uid = () => 'usr-' + (Date.now().toString(36)) + '-' + (_seq++).toString(36);

const ROLE_LABELS = {
  owner:      'Owner',
  director:   'Director',
  bursar:     'Bursar',
  accountant: 'Accountant',
};

/**
 * useUsers — combines authentication and user management.
 *
 * Auth:    signIn (with password error + lockout), reset password, session.
 * Manage:  invite (→ pending), change role, remove (frees seat), seat counter.
 *
 * Standard product behaviours: a user owns their credentials; the owner owns
 * their access (role). Owner role can't be reassigned in-app. Removing a user
 * invalidates them immediately. (PRD §16/§17)
 */
export function useUsers() {
  const [users, setUsers] = useState(() => ([
    { id: 'usr-owner', name: 'Mrs. Folake Adeyinka', email: 'owner@greenfield.ng',  phone: '0801 234 5678', role: 'owner',      status: 'active',  lastLogin: '2026-06-23T18:20:00Z', failed: 0, locked: false },
    { id: 'usr-bursar', name: 'Mr. Olubunmi Adesanya', email: 'bursar@greenfield.ng', phone: '0802 345 6789', role: 'bursar',     status: 'active',  lastLogin: '2026-06-24T07:50:00Z', failed: 0, locked: false },
    { id: 'usr-acct',  name: 'Mrs. Grace Eze',         email: 'accounts@greenfield.ng', phone: '0803 456 7890', role: 'accountant', status: 'active',  lastLogin: '2026-06-22T11:05:00Z', failed: 0, locked: false },
    { id: 'usr-dir',   name: 'Mr. Tunde Bakare',       email: 'director@greenfield.ng', phone: '0804 567 8901', role: 'director',   status: 'pending', lastLogin: null,                    failed: 0, locked: false },
  ]));

  const [currentUserId, setCurrentUserId] = useState<any>(null); // null = signed out

  const currentUser = useMemo(
    () => users.find(u => u.id === currentUserId) || null,
    [users, currentUserId],
  );

  const seatsUsed = users.length;
  const seatsLeft = MAX_SEATS - seatsUsed;

  // ── Auth ────────────────────────────────────────────────────────────────
  // Returns { ok } or { error, locked }.
  const signIn = useCallback((email, password) => {
    const u = users.find(x => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) return { error: 'No account found for that email.' };
    if (u.status === 'pending') return { error: 'This invite hasn’t been accepted yet. Check your SMS link.' };
    if (u.locked) return { error: 'Account locked after too many attempts. Reset your password to continue.', locked: true };

    if (password !== DEMO_PASSWORD) {
      let locked = false, msg = '';
      setUsers(prev => prev.map(x => {
        if (x.id !== u.id) return x;
        const failed = x.failed + 1;
        locked = failed >= LOCKOUT_THRESHOLD;
        return { ...x, failed, locked };
      }));
      const remaining = LOCKOUT_THRESHOLD - (u.failed + 1);
      msg = locked
        ? 'Too many attempts — account locked. Reset your password to continue.'
        : `Incorrect password. ${remaining} attempt${remaining !== 1 ? 's' : ''} left before lockout.`;
      return { error: msg, locked };
    }

    // success
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, failed: 0, locked: false, lastLogin: now() } : x));
    setCurrentUserId(u.id);
    return { ok: true, role: u.role };
  }, [users]);

  const signOut = useCallback(() => setCurrentUserId(null), []);

  // Sign in directly as a role (demo convenience / role switcher).
  const signInAs = useCallback((role) => {
    const u = users.find(x => x.role === role && x.status === 'active');
    if (u) setCurrentUserId(u.id);
  }, [users]);

  // Reset password — clears the lock. (demo: just unlocks + resets attempts)
  const resetPassword = useCallback((email) => {
    const u = users.find(x => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) return { error: 'No account found for that email.' };
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, locked: false, failed: 0 } : x));
    return { ok: true };
  }, [users]);

  // ── Credential changes (own profile) ──────────────────────────────────────
  const changePassword = useCallback((userId, current, next) => {
    if (current !== DEMO_PASSWORD) return { error: 'Current password is incorrect.' };
    if (!next || next.length < 6) return { error: 'New password must be at least 6 characters.' };
    return { ok: true }; // demo: password not actually stored beyond the shared one
  }, []);

  const updateContact = useCallback((userId, patch) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...patch } : u));
  }, []);

  // ── Management (owner-only) ───────────────────────────────────────────────
  const inviteUser = useCallback(({ name, phone, email, role }) => {
    if (users.length >= MAX_SEATS) return { error: 'All seats are in use. Remove a user or upgrade your plan.' };
    setUsers(prev => [...prev, {
      id: uid(), name, phone, email: email || (name.split(' ')[0].toLowerCase() + '@greenfield.ng'),
      role, status: 'pending', lastLogin: null, failed: 0, locked: false,
    }]);
    return { ok: true };
  }, [users.length]);

  const changeRole = useCallback((userId, role) => {
    setUsers(prev => prev.map(u =>
      (u.id === userId && u.role !== 'owner') ? { ...u, role } : u));
  }, []);

  const removeUser = useCallback((userId) => {
    setUsers(prev => prev.filter(u => u.id !== userId || u.role === 'owner'));
  }, []);

  const acceptInvite = useCallback((userId) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'active', lastLogin: now() } : u));
  }, []);

  return {
    users, currentUser, currentUserId,
    seatsUsed, seatsLeft, maxSeats: MAX_SEATS, roleLabels: ROLE_LABELS,
    signIn, signOut, signInAs, resetPassword,
    changePassword, updateContact,
    inviteUser, changeRole, removeUser, acceptInvite,
  };
}
