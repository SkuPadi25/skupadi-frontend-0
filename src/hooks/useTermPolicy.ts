import { useState, useCallback, useMemo } from 'react';

const now = () => new Date().toISOString();
let _seq = 0;
const reqId = () => 'EXC-' + (Date.now().toString(36)) + '-' + (_seq++).toString(36);

/**
 * useTermPolicy — Discounts & Waivers as TERM POLICY (PRD §7).
 *
 * The owner configures policy rules before the term opens; the system applies
 * them automatically at bill generation. The bursar can only submit exception
 * REQUESTS mid-term, which the owner approves or rejects.
 */
export function useTermPolicy() {
  // ── Policy rules (owner-configured) ─────────────────────────────────────
  const [policy, setPolicy] = useState({
    sibling:    { enabled: true,  second: 10, third: 15 },          // % off tuition
    staffChild: { enabled: true,  teaching: 100, nonTeaching: 50 }, // % waiver
    earlyPay:   { enabled: false, pct: 2 },                          // % off if paid before resumption
    bursaryPool:{ enabled: true,  cap: 500000, allocated: 30000 },  // capped total
    scholarships: [
      { id: 'sch-1', studentId: 'GCI/SS2/001', name: 'Ibrahim Yusuf', valueType: 'pct',   value: 25, note: 'Academic merit — top 3 last term' },
      { id: 'sch-2', studentId: 'GCI/SS3/002', name: 'Chiamaka Ogbodo', valueType: 'fixed', value: 30000, note: 'Need-based bursary, approved Jan 2025' },
    ],
  });

  const [activated, setActivated] = useState(true); // has the owner activated this term's policy?
  const [requests, setRequests] = useState<any[]>([
    // a seeded pending request to demonstrate the approval flow
    { id: 'EXC-seed-1', studentId: 'GCI/JSS3/001', studentName: 'Tobiloba Adeyemi', cls: 'JSS 3',
      valueType: 'pct', value: 100, reason: 'Staff child — father is Mr. Adeyemi, Maths teacher',
      status: 'pending', requestedBy: 'Bursar', at: '2025-04-03T09:00:00Z', decidedBy: null, decidedAt: null },
  ]);

  // ── Policy mutations ────────────────────────────────────────────────────
  const updatePolicy = useCallback((patch) => {
    setPolicy(p => ({ ...p, ...patch }));
  }, []);

  const updateRule = useCallback((rule, patch) => {
    setPolicy(p => ({ ...p, [rule]: { ...p[rule], ...patch } }));
  }, []);

  const addScholarship = useCallback((sch) => {
    setPolicy(p => ({ ...p, scholarships: [...p.scholarships, { ...sch, id: 'sch-' + Date.now() }] }));
  }, []);

  const removeScholarship = useCallback((id) => {
    setPolicy(p => ({ ...p, scholarships: p.scholarships.filter(s => s.id !== id) }));
  }, []);

  const activate = useCallback(() => setActivated(true), []);

  // ── Exception requests ──────────────────────────────────────────────────
  const submitRequest = useCallback((req) => {
    setRequests(prev => [{
      id: reqId(),
      ...req,
      status: 'pending',
      requestedBy: 'Bursar',
      at: now(),
      decidedBy: null,
      decidedAt: null,
    }, ...prev]);
  }, []);

  const decideRequest = useCallback((id, decision, by = 'Owner') => {
    setRequests(prev => prev.map(r =>
      r.id === id ? { ...r, status: decision, decidedBy: by, decidedAt: now() } : r));
  }, []);

  const pendingCount = useMemo(() => requests.filter(r => r.status === 'pending').length, [requests]);

  /**
   * Build the discounts map the ledger consumes, from policy + approved
   * exceptions. Returns { studentId: [adjustment, ...] } in the legacy shape so
   * the existing ledger generation code applies them unchanged.
   */
  const buildDiscountsMap = useCallback((students) => {
    const map = {};
    const push = (sid, adj) => { (map[sid] = map[sid] || []).push(adj); };

    if (!activated) return map;

    // Scholarships (named list)
    policy.scholarships.forEach(s => push(s.studentId, {
      id: s.id, type: 'scholarship', label: 'Scholarship — ' + (s.note || 'awarded'),
      valueType: s.valueType, value: s.value, approvedBy: 'Owner', note: s.note || '',
    }));

    // Sibling — detect families by shared guardian, apply to 2nd/3rd+ child
    if (policy.sibling.enabled) {
      const byGuardian = {};
      students.forEach(s => { (byGuardian[s.guardian] = byGuardian[s.guardian] || []).push(s); });
      Object.values(byGuardian).forEach((family: any) => {
        if (family.length < 2) return;
        family.slice(1).forEach((child, i) => {
          const pct = i === 0 ? policy.sibling.second : policy.sibling.third;
          push(child.id, {
            id: 'sib-' + child.id, type: 'sibling',
            label: `Sibling discount (${i === 0 ? '2nd' : (i + 2) + 'th'} child)`,
            valueType: 'pct', value: pct, approvedBy: 'Policy', note: 'Auto-applied by sibling policy',
          });
        });
      });
    }

    // Approved exception requests
    requests.filter(r => r.status === 'approved').forEach(r => push(r.studentId, {
      id: r.id, type: 'exception', label: 'Approved exception — ' + (r.reason || ''),
      valueType: r.valueType, value: r.value, approvedBy: r.decidedBy || 'Owner', note: r.reason || '',
    }));

    return map;
  }, [policy, activated, requests]);

  return {
    policy, activated, requests, pendingCount,
    updatePolicy, updateRule, addScholarship, removeScholarship, activate,
    submitRequest, decideRequest, buildDiscountsMap,
  };
}
