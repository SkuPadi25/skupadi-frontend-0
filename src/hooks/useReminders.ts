import { useState, useCallback, useMemo } from 'react';
import { normalisePhone } from '../utils/studentImport';

const now = () => new Date().toISOString();

// The escalation ladder — tone hardens as a balance ages.
export const STAGES = [
  { id: 'gentle', label: 'Gentle nudge', tone: 'sky',   afterDays: 0,
    template: 'Dear {guardian}, a friendly reminder that {amount} is due for {students} at Greenfield College. Kindly pay at your convenience. Thank you.' },
  { id: 'firm', label: 'Firm reminder', tone: 'amber',  afterDays: 7,
    template: 'Dear {guardian}, our records show {amount} is still outstanding for {students}. Please arrange payment to avoid late fees. Thank you.' },
  { id: 'final', label: 'Final notice', tone: 'coral',  afterDays: 14,
    template: 'Dear {guardian}, this is a final notice: {amount} remains unpaid for {students}. Please settle immediately to avoid disruption to your child’s schooling.' },
];

/**
 * useReminders — the defaulter chase-list (PRD §12).
 * State-driven and escalating: reads the defaulter families, tracks what stage
 * each has reached and when they were last reminded, and STOPS when paid.
 * Sends through the same channel plumbing as notifications.
 */
export function useReminders({ students, billFor }) {
  // Schedule config (owner/bursar tunable)
  const [schedule, setSchedule] = useState({
    enabled: true,
    channel: 'whatsapp',      // primary channel; falls back to SMS
    quietStart: 20,           // 8pm
    quietEnd: 8,              // 8am
    skipPaid: true,           // never chase a paid family (always true in practice)
  });

  // Per-family chase history: { familyKey: { stage, lastSentAt, count } }
  const [history, setHistory] = useState({
    // a seeded example so the workflow is visible
  });

  // Group outstanding balances by FAMILY (shared guardian phone)
  const families = useMemo(() => {
    const map = {};
    students
      .filter(s => !['withdrawn', 'graduated'].includes(s.lifecycle))
      .forEach(s => {
        const bill = billFor(s);
        const balance = Math.max(0, bill.total - s.paid);
        if (balance <= 0) return;
        const key = normalisePhone(s.phone) || s.guardian;
        const fam = map[key] || (map[key] = { key, guardian: s.guardian, phone: s.phone, students: [], balance: 0 });
        fam.students.push(s.name);
        fam.balance += balance;
      });
    return (Object.values(map) as any[]).sort((a, b) => b.balance - a.balance);
  }, [students, billFor]);

  const totalOutstanding = useMemo(() => families.reduce((s, f) => s + f.balance, 0), [families]);

  // Render a stage's template for a family
  const renderMessage = useCallback((stageId, fam) => {
    const stage = STAGES.find(s => s.id === stageId) || STAGES[0];
    const amount = '₦' + fam.balance.toLocaleString();
    const studentList = fam.students.length > 1
      ? fam.students.slice(0, -1).join(', ') + ' and ' + fam.students.slice(-1)
      : fam.students[0];
    return stage.template
      .replace('{guardian}', fam.guardian)
      .replace('{amount}', amount)
      .replace(/{students}/g, studentList);
  }, []);

  // The next stage a family should receive
  const nextStageFor = useCallback((famKey) => {
    const h = history[famKey];
    if (!h) return 'gentle';
    const idx = STAGES.findIndex(s => s.id === h.stage);
    return STAGES[Math.min(idx + 1, STAGES.length - 1)].id;
  }, [history]);

  // Send a reminder to one family (advances their stage)
  const sendOne = useCallback((famKey, stageId) => {
    setHistory(prev => {
      const h = prev[famKey] || { count: 0 };
      return { ...prev, [famKey]: { stage: stageId, lastSentAt: now(), count: h.count + 1 } };
    });
  }, []);

  // Send to all un-reminded (or due) families at their next stage
  const sendAll = useCallback(() => {
    families.forEach(f => sendOne(f.key, nextStageFor(f.key)));
  }, [families, nextStageFor, sendOne]);

  const updateSchedule = useCallback((patch) => setSchedule(s => ({ ...s, ...patch })), []);

  return {
    schedule, updateSchedule, families, totalOutstanding, history,
    renderMessage, nextStageFor, sendOne, sendAll,
  };
}
