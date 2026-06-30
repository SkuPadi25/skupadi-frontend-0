// ── Formatting ────────────────────────────────────────────────────────────
export const fmt = (n: number | null | undefined): string =>
  '₦' + Number(n || 0).toLocaleString('en-NG');

export const fmtDate = (d: string | Date | null | undefined): string =>
  d ? new Date(d).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
  }) : '—';

// ── Fee applicability ─────────────────────────────────────────────────────
import { CLASSES } from '../constants';
import type { Fee, Student } from '../types';

export const classesFor = (fee: Fee): string[] => {
  if (fee.applicableTo === 'all') return CLASSES;
  if (fee.applicableTo === 'JSS') return CLASSES.filter(c => c.startsWith('JSS'));
  if (fee.applicableTo === 'SS')  return CLASSES.filter(c => c.startsWith('SS'));
  return CLASSES.filter(c => c === fee.applicableTo);
};

// ── ID generation ─────────────────────────────────────────────────────────
// Format: GCI/JSS1/001 — increments from the highest existing number in class
export const generateStudentId = (cls: string, students: Student[]): string => {
  const prefix = 'GCI/' + cls.replace(' ', '');
  const existing = students
    .filter(s => s.id.startsWith(prefix))
    .map(s => parseInt(s.id.split('/')[2]) || 0);
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `${prefix}/${String(next).padStart(3, '0')}`;
};

// Per-student virtual accounts were removed: a virtual account is a KYC-backed
// financial instrument that belongs to the PARENT (provisioned by the parent
// mobile app), not the minor student. The admin tool only tracks whether a
// student has been linked to their parent's wallet in the app.
export const parentLinkStatus = (): string => 'linked'; // demo: all seed students linked
