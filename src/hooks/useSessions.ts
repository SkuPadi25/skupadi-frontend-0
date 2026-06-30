import { useState, useCallback } from 'react';

// Session / login records.
//
// NOTE ON DATA SOURCE: device, browser, IP, and approximate location are
// resolved SERVER-SIDE at authentication time — the backend reads the
// connecting IP, parses the user-agent, and geo-resolves the IP. A browser
// cannot trustworthily self-report these (and a spoofable client value would
// defeat the security purpose). The values below are representative, shaped
// exactly as the real auth backend will populate them. The UI is final; the
// data becomes real when authentication is wired (Path B).

const now = () => new Date().toISOString();
let _sid = 200;
const sid = () => 'ses-' + (++_sid);

export const INIT_SESSIONS = [
  // owner — two devices, one current
  { id: sid(), userId: 'usr-owner', current: true,  device: 'MacBook Pro', os: 'macOS 14', browser: 'Chrome 126', ip: '102.89.34.17',  location: 'Lekki, Lagos, NG',   at: '2026-06-24T18:20:00Z' },
  { id: sid(), userId: 'usr-owner', current: false, device: 'iPhone 15',   os: 'iOS 17',   browser: 'Safari',     ip: '102.89.34.17',  location: 'Lekki, Lagos, NG',   at: '2026-06-23T07:05:00Z' },
  // bursar — one current, one older from a different city
  { id: sid(), userId: 'usr-bursar', current: true,  device: 'HP EliteBook', os: 'Windows 11', browser: 'Edge 126', ip: '154.113.20.4', location: 'Ikeja, Lagos, NG',  at: '2026-06-24T07:50:00Z' },
  { id: sid(), userId: 'usr-bursar', current: false, device: 'Android phone', os: 'Android 14', browser: 'Chrome', ip: '197.210.55.91', location: 'Ibadan, Oyo, NG',   at: '2026-06-20T19:12:00Z' },
  // accountant — one current
  { id: sid(), userId: 'usr-acct',  current: true,  device: 'Dell Latitude', os: 'Windows 11', browser: 'Chrome 126', ip: '105.112.18.7', location: 'Victoria Island, Lagos, NG', at: '2026-06-22T11:05:00Z' },
];

export function useSessions() {
  const [sessions, setSessions] = useState(INIT_SESSIONS);

  const forUser = useCallback((userId) => sessions.filter(s => s.userId === userId), [sessions]);

  // Revoke a session — in production this invalidates the token server-side,
  // forcing that device to sign in again.
  const revoke = useCallback((sessionId) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
  }, []);

  const revokeAllForUser = useCallback((userId, exceptCurrent = true) => {
    setSessions(prev => prev.filter(s => s.userId !== userId || (exceptCurrent && s.current)));
  }, []);

  return { sessions, forUser, revoke, revokeAllForUser };
}
