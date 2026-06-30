import { useState } from 'react';
import type { Fee, Levy, DiscountMap, StudentId } from '../types';
import { INIT_FEES }      from '../data/fees';
import { INIT_PLANS }     from '../data/plans';
import { INIT_DISCOUNTS, INIT_LEVIES } from '../data/levies';

// ── Fees ──────────────────────────────────────────────────────────────────
export function useFees() {
  const [fees, setFees] = useState<Fee[]>(INIT_FEES);
  const [nextId, setNextId] = useState(20);

  function addFee(data) {
    setFees(fs => [...fs, { ...data, id: nextId }]);
    setNextId(n => n + 1);
  }

  function updateFee(id, data) {
    setFees(fs => fs.map(f => f.id === id ? { ...data, id } : f));
  }

  function deleteFee(id) {
    setFees(fs => fs.filter(f => f.id !== id));
  }

  return { fees, addFee, updateFee, deleteFee };
}

// ── Plans ─────────────────────────────────────────────────────────────────
export function usePlans() {
  const [plans, setPlans] = useState(INIT_PLANS);
  const [nextId, setNextId] = useState(10);

  function addPlan(data) {
    const id = 'plan-' + nextId;
    setPlans(ps => [...ps, { ...data, id }]);
    setNextId(n => n + 1);
    return id;
  }

  function updatePlan(id, data) {
    setPlans(ps => ps.map(p => p.id === id ? { ...data, id } : p));
  }

  function deletePlan(id) {
    setPlans(ps => ps.filter(p => p.id !== id));
  }

  return { plans, addPlan, updatePlan, deletePlan };
}

// ── Discounts & Waivers ───────────────────────────────────────────────────
export function useDiscounts() {
  const [discounts, setDiscounts] = useState(INIT_DISCOUNTS);

  function addDiscount(studentId, data) {
    const item = { ...data, id: 'a' + Date.now() };
    setDiscounts(d => ({ ...d, [studentId]: [...(d[studentId] || []), item] }));
  }

  function updateDiscount(studentId, id, data) {
    setDiscounts(d => ({
      ...d,
      [studentId]: (d[studentId] || []).map(a => a.id === id ? { ...data, id } : a),
    }));
  }

  function deleteDiscount(studentId, id) {
    setDiscounts(d => ({ ...d, [studentId]: (d[studentId] || []).filter(a => a.id !== id) }));
  }

  return { discounts, addDiscount, updateDiscount, deleteDiscount };
}

// ── Extra Charges (levies) ────────────────────────────────────────────────
export function useLevies() {
  const [levies, setLevies] = useState<Levy[]>(INIT_LEVIES);
  const [nextId, setNextId] = useState(10);

  function addLevy(data: any) {
    const created = { ...data, id: 'levy-' + nextId, status: 'active', assignedTo: data.assignedTo || [] };
    setLevies(ls => [...ls, created]);
    setNextId(n => n + 1);
    return created;
  }

  function updateLevy(id: string, data: any) {
    setLevies(ls => ls.map(l => l.id === id ? { ...data, id, status: l.status, assignedTo: data.assignedTo ?? l.assignedTo } : l));
  }

  function deleteLevy(id: string) {
    setLevies(ls => ls.filter(l => l.id !== id));
  }

  // Per-student assignment — the roster-tick UI writes the full set at once.
  function setLevyAssignment(id: string, studentIds: StudentId[]) {
    setLevies(ls => ls.map(l => l.id === id ? { ...l, assignedTo: [...new Set(studentIds)] } : l));
  }

  return { levies, addLevy, updateLevy, deleteLevy, setLevyAssignment };
}
