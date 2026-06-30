import { useState } from 'react';
import type { Student, StudentId, StudentLifecycle } from '../types';
import { INIT_STUDENTS } from '../data/students';
import { generateStudentId } from '../utils/formatting';

export function useStudents() {
  const [students, setStudents] = useState<Student[]>(INIT_STUDENTS);

  function addStudent(p: any) {
    const { firstName, lastName, cls, guardian, relationship, phone, email, guardian2, relationship2, phone2, email2, address, dob, boarding, planId } = p;
    const id   = generateStudentId(cls, students);
    const student = {
      id,
      name:     `${firstName.trim()} ${lastName.trim()}`,
      cls,
      dob:      dob || null,
      guardian: guardian.trim(),          // primary = billing + family key
      relationship: relationship || 'Guardian',
      phone:    phone.trim(),
      email:    (email || '').trim() || null,
      guardian2: (guardian2 || '').trim() || null,  // optional second contact
      relationship2: guardian2 ? (relationship2 || 'Guardian') : null,
      phone2:   (phone2 || '').trim() || null,
      email2:   (email2 || '').trim() || null,
      address:  (address || '').trim() || null,
      boarding,
      planId:   planId || null,
      paid:     0,
      parentLinked: false,   // parent links the child's card in the mobile app
    };
    setStudents(ss => [...ss, student]);
    return { student };
  }

  function updateStudent(id: StudentId, patch: Partial<Student>) {
    setStudents(ss => ss.map(s => s.id === id ? { ...s, ...patch } : s));
  }

  // Atomic bulk commit. rows: validated student objects (already mapped to real
  // classes). Each may carry openingBalance / amountPaid. Returns the committed
  // students + accounts so the caller can record opening balances in the ledger.
  function bulkAddStudents(rows: any[]) {
    const committed: { student: Student; openingBalance: number }[] = [];
    setStudents(prev => {
      let next = [...prev];
      rows.forEach(r => {
        const id = generateStudentId(r.cls, next);
        const student = {
          id,
          name: r.name.trim(),
          cls: r.cls,
          guardian: (r.guardian || '').trim(),
          relationship: r.relationship || 'Guardian',
          phone: (r.phone || '').trim(),
          email: (r.email || '').trim() || null,
          address: (r.address || '').trim() || null,
          boarding: !!r.boarding,
          planId: r.planId || null,
          paid: Number(r.amountPaid) || 0,
          parentLinked: false,
        };
        next.push(student);
        committed.push({ student, openingBalance: Number(r.openingBalance) || 0 });
      });
      return next;
    });
    return committed;
  }

  function assignPlan(studentId: StudentId, planId: string | null) {
    updateStudent(studentId, { planId });
  }

  // ── Lifecycle (PRD §14) — students are transitioned, never deleted ────────
  // Bulk promotion: promotions = [{ studentId, action, toClass }]
  function promoteStudents(promotions: any[]) {
    setStudents(ss => ss.map(s => {
      const p = promotions.find(x => x.studentId === s.id);
      if (!p) return s;
      if (p.action === 'graduate') return { ...s, lifecycle: 'graduated' };
      if (p.action === 'promote')  return { ...s, cls: p.toClass };
      return s; // repeat — unchanged
    }));
  }

  function setLifecycle(studentId: StudentId, lifecycle: StudentLifecycle) {
    updateStudent(studentId, { lifecycle });
  }

  // Withdrawal returns the pro-rata math so the caller can record the credit.
  // weeksAttended / termWeeks → owed = full * (weeksAttended/termWeeks).
  function withdrawStudent(studentId: StudentId, { fullBill, paid, weeksAttended, termWeeks = 13 }: any) {
    const owed = Math.round(fullBill * Math.min(weeksAttended, termWeeks) / termWeeks);
    const waiver = Math.max(0, fullBill - owed);    // reduce bill to pro-rata
    const refundCredit = Math.max(0, paid - owed);  // overpayment → refundable
    updateStudent(studentId, { lifecycle: 'withdrawn' });
    return { owed, waiver, refundCredit };
  }

  function bulkAssignPlans(assignments: any[]) {
    // assignments: { [studentId]: planId | null }
    setStudents(ss => ss.map(s => ({
      ...s,
      planId: assignments[s.id] !== undefined ? assignments[s.id] : s.planId,
    })));
  }

  return { students, addStudent, bulkAddStudents, updateStudent, assignPlan, bulkAssignPlans, promoteStudents, setLifecycle, withdrawStudent };
}
