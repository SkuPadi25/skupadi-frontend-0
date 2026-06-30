import type { Fee } from '../types';

export const INIT_FEES: Fee[] = [
  {
    id: 1, name: 'Tuition fee', category: 'Tuition', termly: true, applicableTo: 'all',
    amounts:      { 'JSS 1': 185000, 'JSS 2': 185000, 'JSS 3': 195000, 'SS 1': 210000, 'SS 2': 210000, 'SS 3': 220000 },
    boardingExtra:{ 'JSS 1': 120000, 'JSS 2': 120000, 'JSS 3': 120000, 'SS 1': 130000, 'SS 2': 130000, 'SS 3': 130000 },
  },
  {
    id: 2, name: 'PTA levy', category: 'Levy', termly: true, applicableTo: 'all',
    amounts:      { 'JSS 1': 15000, 'JSS 2': 15000, 'JSS 3': 15000, 'SS 1': 15000, 'SS 2': 15000, 'SS 3': 15000 },
    boardingExtra: {},
  },
  {
    id: 3, name: 'WAEC / NECO registration', category: 'Exam', termly: false, applicableTo: 'SS 3',
    amounts: { 'SS 3': 35000 }, boardingExtra: {},
  },
  {
    id: 4, name: 'BECE registration', category: 'Exam', termly: false, applicableTo: 'JSS 3',
    amounts: { 'JSS 3': 25000 }, boardingExtra: {},
  },
  {
    id: 5, name: 'Development levy', category: 'Levy', termly: true, applicableTo: 'all',
    amounts:      { 'JSS 1': 20000, 'JSS 2': 20000, 'JSS 3': 20000, 'SS 1': 20000, 'SS 2': 20000, 'SS 3': 20000 },
    boardingExtra: {},
  },
  {
    id: 6, name: 'ICT / computer fee', category: 'Other', termly: true, applicableTo: 'all',
    amounts:      { 'JSS 1': 10000, 'JSS 2': 10000, 'JSS 3': 10000, 'SS 1': 10000, 'SS 2': 10000, 'SS 3': 10000 },
    boardingExtra: {},
  },
];
