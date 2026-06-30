import type { Transaction } from '../types';

export const INIT_TRANSACTIONS: Transaction[] = [
  { id: 'TXN-8821', studentId: 'GCI/SS1/001',  amount: 255000, ref: 'PAYSTACK-8821A', date: '2025-04-02', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8820', studentId: 'GCI/SS1/002',  amount: 255000, ref: 'PAYSTACK-8820B', date: '2025-04-18', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8819', studentId: 'GCI/SS2/001',  amount: 100000, ref: 'PAYSTACK-8819C', date: '2025-04-10', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8818', studentId: 'GCI/JSS1/001', amount: 230000, ref: 'PAYSTACK-8818D', date: '2025-04-12', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8817', studentId: 'GCI/SS3/002',  amount: 137500, ref: 'PAYSTACK-8817E', date: '2025-04-08', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8816', studentId: 'GCI/JSS2/001', amount: 230000, ref: 'PAYSTACK-8816F', date: '2025-04-15', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8815', studentId: 'GCI/JSS1/002', amount: 115000, ref: 'PAYSTACK-8815G', date: '2025-03-28', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8814', studentId: 'GCI/SS3/001',  amount: 275000, ref: 'PAYSTACK-8814H', date: '2025-03-20', method: 'Bank transfer', status: 'confirmed' },
  { id: 'TXN-8813', studentId: 'GCI/SS2/001',  amount: 100000, ref: 'PAYSTACK-8813I', date: '2025-03-05', method: 'Bank transfer', status: 'confirmed' },
];
