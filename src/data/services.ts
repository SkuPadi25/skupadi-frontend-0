import type { Service, Enrolments } from '../types';

// Service catalogue — what the school offers this term.
// category: 'transport' | 'meals' | 'enrichment'
// applicableTo: 'day' | 'boarding' | 'all'

export const INIT_SERVICES: Service[] = [
  // ── Transport ──────────────────────────────────────────────────────────
  {
    id: 'svc-bus-a',
    name: 'School bus — Zone A',
    category: 'transport',
    description: 'Lekki Phase 1, Chevron, VGC',
    price: 45000,
    applicableTo: 'day',
    active: true,
  },
  {
    id: 'svc-bus-b',
    name: 'School bus — Zone B',
    category: 'transport',
    description: 'Ajah, Sangotedo, Awoyaya',
    price: 60000,
    applicableTo: 'day',
    active: true,
  },
  {
    id: 'svc-bus-c',
    name: 'School bus — Zone C',
    category: 'transport',
    description: 'Ikorodu, Epe, Badore',
    price: 80000,
    applicableTo: 'day',
    active: true,
  },

  // ── Meals ──────────────────────────────────────────────────────────────
  {
    id: 'svc-lunch',
    name: 'Lunch subscription',
    category: 'meals',
    description: 'Hot lunch served daily — per term',
    price: 35000,
    applicableTo: 'day',
    active: true,
  },
  {
    id: 'svc-lunch-snack',
    name: 'Lunch + afternoon snack',
    category: 'meals',
    description: 'Hot lunch plus light snack at 3 pm',
    price: 42000,
    applicableTo: 'day',
    active: true,
  },

  // ── Enrichment ─────────────────────────────────────────────────────────
  {
    id: 'svc-music',
    name: 'Music lessons',
    category: 'enrichment',
    description: 'Piano or guitar — once a week',
    price: 25000,
    applicableTo: 'all',
    active: true,
  },
  {
    id: 'svc-football',
    name: 'Football club',
    category: 'enrichment',
    description: 'Training every Tuesday and Thursday',
    price: 15000,
    applicableTo: 'all',
    active: true,
  },
  {
    id: 'svc-afterschool',
    name: 'After-school care',
    category: 'enrichment',
    description: 'Supervised care until 6 pm',
    price: 30000,
    applicableTo: 'day',
    active: true,
  },
  {
    id: 'svc-coding',
    name: 'Coding club',
    category: 'enrichment',
    description: 'Scratch / Python — Friday afternoons',
    price: 20000,
    applicableTo: 'all',
    active: true,
  },
];

// Student service enrolments: { [studentId]: serviceId[] }
export const INIT_ENROLMENTS: Enrolments = {
  'GCI/JSS1/001': ['svc-bus-a', 'svc-lunch'],
  'GCI/JSS1/002': ['svc-bus-b', 'svc-lunch-snack', 'svc-afterschool'],
  'GCI/JSS2/001': [],                                   // boarding — no transport or day meals
  'GCI/SS1/001':  ['svc-bus-a', 'svc-music'],
  'GCI/SS2/001':  [],                                   // boarding
  'GCI/SS3/001':  ['svc-football'],
  'GCI/SS3/002':  ['svc-bus-c', 'svc-lunch', 'svc-coding'],
  'GCI/JSS2/002': ['svc-bus-b'],
  'GCI/SS1/002':  ['svc-bus-a', 'svc-afterschool', 'svc-music'],
};
