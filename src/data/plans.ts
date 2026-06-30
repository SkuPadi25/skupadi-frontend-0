export const INIT_PLANS = [
  {
    id: 'plan-full',
    name: 'Full payment',
    description: 'Entire term fee paid before resumption',
    milestones: [
      { label: 'Full payment', pct: 100, dueOffset: 'Before resumption', dueDate: '2025-04-28' },
    ],
  },
  {
    id: 'plan-half',
    name: '50 / 50 split',
    description: 'Half before resumption, balance by midterm',
    milestones: [
      { label: 'First instalment',  pct: 50, dueOffset: 'Before resumption', dueDate: '2025-04-28' },
      { label: 'Second instalment', pct: 50, dueOffset: 'By midterm',        dueDate: '2025-06-02' },
    ],
  },
  {
    id: 'plan-third',
    name: 'Three-part plan',
    description: 'Split across resumption, midterm, and end of term',
    milestones: [
      { label: 'First instalment',  pct: 40, dueOffset: 'Before resumption', dueDate: '2025-04-28' },
      { label: 'Second instalment', pct: 35, dueOffset: 'By midterm',        dueDate: '2025-06-02' },
      { label: 'Third instalment',  pct: 25, dueOffset: 'End of term',       dueDate: '2025-07-14' },
    ],
  },
];
