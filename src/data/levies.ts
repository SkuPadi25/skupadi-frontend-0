import type { Levy, DiscountMap } from '../types';

// studentId → array of discount / waiver objects
export const INIT_DISCOUNTS: DiscountMap = {
  'GCI/JSS1/002': [{ id: 'a1', type: 'sibling',      label: 'Sibling discount (2nd child)',  valueType: 'pct',   value: 10,    approvedBy: 'Principal', note: 'Adaeze is enrolled in JSS 1' }],
  'GCI/SS2/001':  [{ id: 'a2', type: 'scholarship',  label: 'Academic merit scholarship',    valueType: 'pct',   value: 25,    approvedBy: 'Principal', note: 'Top 3 position last term' }],
  'GCI/SS3/002':  [{ id: 'a3', type: 'bursary',      label: 'Need-based bursary',            valueType: 'fixed', value: 30000, approvedBy: 'Board',     note: 'Approved Jan 2025' }],
  'GCI/JSS3/001': [{ id: 'a4', type: 'staff_waiver', label: 'Staff child — full waiver',     valueType: 'pct',   value: 100,   approvedBy: 'HR',        note: 'Father is Mr. Adeyemi, Maths teacher' }],
};

// Extra charges (levies) — catalogue + per-student assignment.
//
// A levy is no longer applied to a whole class. It carries an explicit
// `assignedTo` list of student IDs — only those students are charged. The
// assignment UI uses class as a *selector* to pull up a roster, then marks the
// affected students; the result is stored here as individual assignments.
// (Seeded to match the prior class-based scope so existing bills are unchanged.)
export const INIT_LEVIES: Levy[] = [
  {
    id: 'levy-1',
    name: 'Lekki Conservation Centre trip',
    assignedTo: ['GCI/JSS1/001', 'GCI/JSS1/002', 'GCI/JSS2/001', 'GCI/JSS2/002'], // JSS 1 & JSS 2
    amount: 8500,
    dueDate: '2025-05-10',
    description: 'Annual ecology excursion — permission slip required',
    status: 'active',
  },
  {
    id: 'levy-2',
    name: 'WAEC mock examination',
    assignedTo: ['GCI/SS3/001', 'GCI/SS3/002'], // SS 3
    amount: 5000,
    dueDate: '2025-05-02',
    description: 'Internal mock prep exam fee',
    status: 'active',
  },
  {
    id: 'levy-3',
    name: 'Inter-school sports day',
    assignedTo: ['GCI/JSS1/001', 'GCI/JSS1/002', 'GCI/JSS2/001', 'GCI/JSS2/002', 'GCI/JSS3/001', 'GCI/SS1/001', 'GCI/SS1/002', 'GCI/SS2/001', 'GCI/SS3/001', 'GCI/SS3/002'], // all
    amount: 3000,
    dueDate: '2025-05-17',
    description: 'Uniform, transport, and logistics',
    status: 'active',
  },
];
