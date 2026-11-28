// Cookie Jar seed data: the Bennett household, Denver, November 2026.
// Every figure is realistic and internally consistent: income $10,050,
// spending $4,708.21, savings set aside $1,500, left over $3,841.79.
// Amounts are signed dollars: income positive, spending negative.

export const HOUSEHOLD = {
  name: 'The Bennett Household',
  siteName: 'Cookie Jar',
  tagline: 'Every dollar has a jar.',
  month: 'November 2026',
  monthKey: '2026-11',
  today: '2026-11-28',
  members: [
    { name: 'Nadia Bennett', role: 'Elementary teacher', pay: 4850 },
    { name: 'Marcus Bennett', role: 'Electrician', pay: 5200 },
  ],
};

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#7c5a3a', kind: 'need' },
  { id: 'groceries', label: 'Groceries', color: '#2f7d4f', kind: 'need' },
  { id: 'dining', label: 'Dining Out', color: '#c2410c', kind: 'want' },
  { id: 'transport', label: 'Transport', color: '#2563eb', kind: 'need' },
  { id: 'utilities', label: 'Utilities', color: '#0891b2', kind: 'need' },
  { id: 'health', label: 'Health', color: '#db2777', kind: 'need' },
  { id: 'kids', label: 'Kids', color: '#7c3aed', kind: 'need' },
  { id: 'entertainment', label: 'Entertainment', color: '#ca8a04', kind: 'want' },
  { id: 'shopping', label: 'Shopping', color: '#64748b', kind: 'want' },
  { id: 'savings', label: 'Savings', color: '#059669', kind: 'saving' },
  { id: 'other', label: 'Other', color: '#94a3b8', kind: 'want' },
  { id: 'income', label: 'Income', color: '#15803d' },
];

export const BUDGETS = [
  { category: 'housing', limit: 2150 },
  { category: 'groceries', limit: 780 },
  { category: 'dining', limit: 320 },
  { category: 'transport', limit: 410 },
  { category: 'utilities', limit: 295 },
  { category: 'health', limit: 260 },
  { category: 'kids', limit: 340 },
  { category: 'entertainment', limit: 180 },
  { category: 'shopping', limit: 300 },
  { category: 'savings', limit: 1500 },
  { category: 'other', limit: 200 },
];

// Monthly income: two paychecks each, on the 6th/20th and 7th/21st.
export const INCOME = [
  { id: 'inc-01', date: '2026-11-06', desc: 'Nadia — paycheck', category: 'income', amount: 2425 },
  { id: 'inc-02', date: '2026-11-20', desc: 'Nadia — paycheck', category: 'income', amount: 2425 },
  { id: 'inc-03', date: '2026-11-07', desc: 'Marcus — paycheck', category: 'income', amount: 2600 },
  { id: 'inc-04', date: '2026-11-21', desc: 'Marcus — paycheck', category: 'income', amount: 2600 },
];

export const TRANSACTIONS = [
  // Housing
  { id: 't-001', date: '2026-11-01', desc: 'Rent — Cedar Court Apt 4B', category: 'housing', amount: -1950.00 },
  { id: 't-002', date: '2026-11-03', desc: "Renter's insurance", category: 'housing', amount: -85.00 },
  // Groceries — runs $18.63 over the $780 budget on purpose: real life.
  { id: 't-003', date: '2026-11-02', desc: 'GreenMart — weekly shop', category: 'groceries', amount: -142.38 },
  { id: 't-004', date: '2026-11-05', desc: 'GreenMart — top-up', category: 'groceries', amount: -86.20 },
  { id: 't-005', date: '2026-11-09', desc: 'GreenMart — weekly shop', category: 'groceries', amount: -118.45 },
  { id: 't-006', date: '2026-11-12', desc: 'Corner Deli — bread & milk', category: 'groceries', amount: -64.90 },
  { id: 't-007', date: '2026-11-16', desc: 'GreenMart — weekly shop', category: 'groceries', amount: -132.10 },
  { id: 't-008', date: '2026-11-19', desc: 'Farmers market', category: 'groceries', amount: -58.75 },
  { id: 't-009', date: '2026-11-23', desc: 'GreenMart — Thanksgiving shop', category: 'groceries', amount: -104.30 },
  { id: 't-010', date: '2026-11-26', desc: 'GreenMart — top-up', category: 'groceries', amount: -91.55 },
  // Dining out — $314.75 of $320: one meal away from the line.
  { id: 't-011', date: '2026-11-04', desc: 'Taco truck — lunch', category: 'dining', amount: -38.50 },
  { id: 't-012', date: '2026-11-08', desc: 'Bella Trattoria — family dinner', category: 'dining', amount: -62.00 },
  { id: 't-013', date: '2026-11-13', desc: 'Blue Door Coffee', category: 'dining', amount: -24.75 },
  { id: 't-014', date: '2026-11-15', desc: 'Noodle House — takeout', category: 'dining', amount: -48.90 },
  { id: 't-015', date: '2026-11-21', desc: 'The Copper Pot — date night', category: 'dining', amount: -86.40 },
  { id: 't-016', date: '2026-11-27', desc: 'Pizza Friday', category: 'dining', amount: -54.20 },
  // Transport
  { id: 't-017', date: '2026-11-03', desc: 'Shell — fuel', category: 'transport', amount: -52.10 },
  { id: 't-018', date: '2026-11-10', desc: 'Shell — fuel', category: 'transport', amount: -48.75 },
  { id: 't-019', date: '2026-11-17', desc: 'Shell — fuel', category: 'transport', amount: -55.40 },
  { id: 't-020', date: '2026-11-24', desc: 'Shell — fuel', category: 'transport', amount: -49.85 },
  { id: 't-021', date: '2026-11-01', desc: 'Metro monthly pass — Nadia', category: 'transport', amount: -85.00 },
  { id: 't-022', date: '2026-11-14', desc: 'Downtown parking', category: 'transport', amount: -18.00 },
  // Utilities
  { id: 't-023', date: '2026-11-11', desc: 'City Power — electric', category: 'utilities', amount: -138.20 },
  { id: 't-024', date: '2026-11-14', desc: 'City Water', category: 'utilities', amount: -58.40 },
  { id: 't-025', date: '2026-11-05', desc: 'Northbeam Fiber — internet', category: 'utilities', amount: -88.00 },
  // Health
  { id: 't-026', date: '2026-11-07', desc: 'CVS Pharmacy', category: 'health', amount: -32.40 },
  { id: 't-027', date: '2026-11-18', desc: 'Dentist copay — Eli', category: 'health', amount: -85.00 },
  { id: 't-028', date: '2026-11-01', desc: 'Riverside Gym — membership', category: 'health', amount: -45.00 },
  { id: 't-029', date: '2026-11-22', desc: 'Vitamins & first aid', category: 'health', amount: -28.60 },
  // Kids
  { id: 't-030', date: '2026-11-02', desc: 'School lunch — Eli & Wren', category: 'kids', amount: -65.00 },
  { id: 't-031', date: '2026-11-09', desc: 'Soccer league fees — Eli', category: 'kids', amount: -120.00 },
  { id: 't-032', date: '2026-11-16', desc: 'Book fair — Wren', category: 'kids', amount: -42.80 },
  { id: 't-033', date: '2026-11-20', desc: 'Science museum field trip', category: 'kids', amount: -38.00 },
  // Entertainment
  { id: 't-034', date: '2026-11-06', desc: 'Cinema — movie night', category: 'entertainment', amount: -34.00 },
  { id: 't-035', date: '2026-11-12', desc: 'Stream bundle — monthly', category: 'entertainment', amount: -15.99 },
  { id: 't-036', date: '2026-11-19', desc: 'Board game — Catan', category: 'entertainment', amount: -28.50 },
  { id: 't-037', date: '2026-11-25', desc: 'Concert tickets — The Hollows', category: 'entertainment', amount: -95.00 },
  // Shopping
  { id: 't-038', date: '2026-11-08', desc: 'Target — household run', category: 'shopping', amount: -74.25 },
  { id: 't-039', date: '2026-11-15', desc: 'Old Navy — winter coats', category: 'shopping', amount: -52.80 },
  { id: 't-040', date: '2026-11-22', desc: 'Shoe store — Marcus work boots', category: 'shopping', amount: -89.99 },
  { id: 't-041', date: '2026-11-26', desc: 'Target — towels & bedding', category: 'shopping', amount: -41.30 },
  // Savings — the transfer out, counted as set aside, not spent.
  { id: 't-042', date: '2026-11-06', desc: 'Transfer to emergency fund', category: 'savings', amount: -750.00 },
  { id: 't-043', date: '2026-11-20', desc: 'Transfer to emergency fund', category: 'savings', amount: -750.00 },
  // Other
  { id: 't-044', date: '2026-11-10', desc: 'Birthday gift — Grandma Rose', category: 'other', amount: -35.00 },
  { id: 't-045', date: '2026-11-24', desc: 'Hardware store — light bulbs', category: 'other', amount: -42.50 },
];

export const BILLS = [
  { id: 'b-01', name: 'Rent — Cedar Court Apt 4B', amount: 1950.00, due: '2026-11-01', category: 'housing', autopay: true, paid: true },
  { id: 'b-02', name: 'Northbeam Fiber — internet', amount: 88.00, due: '2026-11-05', category: 'utilities', autopay: true, paid: true },
  { id: 'b-03', name: 'Riverside Gym — membership', amount: 45.00, due: '2026-11-01', category: 'health', autopay: true, paid: true },
  { id: 'b-04', name: 'City Power — electric', amount: 138.20, due: '2026-11-12', category: 'utilities', autopay: false, paid: true },
  { id: 'b-05', name: 'Stream bundle', amount: 15.99, due: '2026-11-12', category: 'entertainment', autopay: true, paid: true },
  { id: 'b-06', name: 'City Water', amount: 58.40, due: '2026-11-15', category: 'utilities', autopay: false, paid: true },
  { id: 'b-07', name: 'Family phone plan', amount: 96.00, due: '2026-11-28', category: 'utilities', autopay: false, paid: false },
  { id: 'b-08', name: 'Car insurance — Allstate', amount: 142.00, due: '2026-11-30', category: 'transport', autopay: false, paid: false },
  { id: 'b-09', name: 'Credit card — minimum', amount: 620.00, due: '2026-11-25', category: 'other', autopay: true, paid: true },
];

export const GOALS = [
  { id: 'g-01', name: 'Emergency fund', note: 'Six months of essentials, kept in a high-yield savings account.', target: 12000, saved: 8400, deadline: '2027-06-30' },
  { id: 'g-02', name: 'Big Island family trip', note: 'Flights, a rental cottage in Hilo, and one snorkel day for the kids.', target: 3500, saved: 1950, deadline: '2027-08-15' },
  { id: 'g-03', name: 'Next car fund', note: 'Replace the 2012 Civic before it needs another transmission.', target: 9000, saved: 2300, deadline: '2028-03-01' },
];

// October 2026 spending by category, the comparison month. It sums to
// $5,310 — exactly PAST_MONTHS' October total — so every November vs
// October delta on the site is computed, never typed. October ran hot:
// five weekends of groceries, fall clothes, and the kids' soccer season.
export const OCTOBER_BY_CATEGORY = {
  housing: 2035.00,
  groceries: 912.00,
  dining: 402.00,
  transport: 368.00,
  utilities: 276.00,
  health: 210.00,
  kids: 348.00,
  entertainment: 265.00,
  shopping: 386.00,
  other: 108.00,
};

// Monthly summaries for the trend chart (Jun–Oct are history; November is computed live).
export const PAST_MONTHS = [
  { month: '2026-06', label: 'Jun', income: 10050, spent: 5120 },
  { month: '2026-07', label: 'Jul', income: 10050, spent: 5480 },
  { month: '2026-08', label: 'Aug', income: 10050, spent: 5860 },
  { month: '2026-09', label: 'Sep', income: 10050, spent: 4980 },
  { month: '2026-10', label: 'Oct', income: 10050, spent: 5310 },
];

export const TIPS = [
  { title: 'Groceries ran over', body: 'Groceries are $18.63 over the $780 budget with two days left. A small top-up shop under $40 keeps the month from slipping further.' },
  { title: 'Dining is one meal from the line', body: 'Dining Out sits at $314.75 of $320. Cooking at home for the last two days of November banks the difference.' },
  { title: 'Transport has room to spare', body: 'Transport sits at $309.10 of $410 — $100.90 under. The Metro pass and four fuel stops left a cushion for the last two days.' },
  { title: 'Savings are on schedule', body: 'Both $750 transfers landed. The emergency fund hits 70% — three more months at this pace and it is fully funded.' },
];
