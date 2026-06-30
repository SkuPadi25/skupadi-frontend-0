import type { Student } from '../types';

export const INIT_STUDENTS: Student[] = [
  { id: 'GCI/JSS1/001', name: 'Adaeze Okonkwo',   cls: 'JSS 1', guardian: 'Mrs. Ngozi Okonkwo',    boarding: false, planId: 'plan-full',  paid: 230000, parentLinked: true },
  { id: 'GCI/JSS1/002', name: 'Emeka Eze',         cls: 'JSS 1', guardian: 'Mr. Chukwudi Eze',      boarding: false, planId: 'plan-half',  paid: 115000, parentLinked: true },
  { id: 'GCI/JSS2/001', name: 'Fatima Abdullahi',  cls: 'JSS 2', guardian: 'Alhaji Musa Abdullahi', boarding: true,  planId: 'plan-full',  paid: 230000, parentLinked: true },
  { id: 'GCI/JSS3/001', name: 'Tobiloba Adeyemi',  cls: 'JSS 3', guardian: 'Mr. Segun Adeyemi',     boarding: false, planId: null,         paid: 0,      parentLinked: false },
  { id: 'GCI/SS1/001',  name: 'Chidinma Nwosu',    cls: 'SS 1',  guardian: 'Dr. Ifeoma Nwosu',      boarding: false, planId: 'plan-full',  paid: 255000, parentLinked: true },
  { id: 'GCI/SS2/001',  name: 'Ibrahim Yusuf',     cls: 'SS 2',  guardian: 'Mallam Usman Yusuf',    boarding: true,  planId: 'plan-half',  paid: 200000, parentLinked: true },
  { id: 'GCI/SS3/001',  name: 'Blessing Osei',     cls: 'SS 3',  guardian: 'Mr. Kwame Osei',        boarding: false, planId: 'plan-full',  paid: 275000, parentLinked: true },
  { id: 'GCI/SS3/002',  name: 'Chiamaka Ogbodo',   cls: 'SS 3',  guardian: 'Mrs. Patricia Ogbodo',  boarding: false, planId: 'plan-third', paid: 137500, parentLinked: true },
  { id: 'GCI/JSS2/002', name: 'Abubakar Sule',     cls: 'JSS 2', guardian: 'Mr. Ahmed Sule',        boarding: false, planId: null,         paid: 0,      parentLinked: false },
  { id: 'GCI/SS1/002',  name: 'Oluwaseun Balogun', cls: 'SS 1',  guardian: 'Chief Balogun',         boarding: false, planId: 'plan-full',  paid: 255000, parentLinked: true },
];

// Per-student virtual accounts removed — the KYC-backed wallet belongs to the
// parent and is provisioned by the parent mobile app, not the school. Students
// carry a `parentLinked` flag indicating whether the parent has linked the
// child's invoice card in the app.
