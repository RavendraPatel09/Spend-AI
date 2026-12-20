export interface DemoTransaction {
  id: string;
  date: string;
  merchant: string;
  description: string;
  category: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  source: 'CSV' | 'MANUAL';
  aiCategorized: boolean;
}

export interface DemoBudget {
  id: string;
  category: string;
  spent: number;
  limit: number;
}

export const CATEGORIES = [
  'Groceries',
  'Dining',
  'Housing',
  'Utilities',
  'Transport',
  'Subscriptions',
  'Shopping',
  'Health',
  'Travel',
  'Income',
  'Other',
] as const;

export const INITIAL_TRANSACTIONS: DemoTransaction[] = [
  {
    id: 'tx-1',
    date: '2026-12-18',
    merchant: 'Whole Foods Market',
    description: 'Weekly groceries & produce',
    category: 'Groceries',
    amount: 142.85,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-2',
    date: '2026-12-17',
    merchant: 'Blue Bottle Coffee',
    description: 'Latte and almond croissant',
    category: 'Dining',
    amount: 14.5,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-3',
    date: '2026-12-15',
    merchant: 'DoorDash',
    description: 'Thai dinner delivery',
    category: 'Dining',
    amount: 54.8,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-4',
    date: '2026-12-14',
    merchant: 'PG&E Electric',
    description: 'Monthly electric service',
    category: 'Utilities',
    amount: 118.4,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-5',
    date: '2026-12-12',
    merchant: 'Trader Joe’s',
    description: 'Pantry & frozen staples',
    category: 'Groceries',
    amount: 96.2,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-6',
    date: '2026-12-10',
    merchant: 'Uber',
    description: 'Airport ride',
    category: 'Transport',
    amount: 42.15,
    type: 'EXPENSE',
    source: 'MANUAL',
    aiCategorized: true,
  },
  {
    id: 'tx-7',
    date: '2026-12-09',
    merchant: 'Chipotle',
    description: 'Burrito bowl lunch',
    category: 'Dining',
    amount: 18.75,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-8',
    date: '2026-12-05',
    merchant: 'Netflix',
    description: 'Standard monthly plan',
    category: 'Subscriptions',
    amount: 15.99,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-9',
    date: '2026-12-02',
    merchant: 'Greenwood Apartments',
    description: 'December rent',
    category: 'Housing',
    amount: 1850,
    type: 'EXPENSE',
    source: 'MANUAL',
    aiCategorized: false,
  },
  {
    id: 'tx-10',
    date: '2026-12-01',
    merchant: 'Acme Corp Payroll',
    description: 'Direct deposit — salary',
    category: 'Income',
    amount: 5400,
    type: 'INCOME',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-11',
    date: '2026-12-06',
    merchant: 'Whole Foods Market',
    description: 'Fresh market run',
    category: 'Groceries',
    amount: 168.4,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
  {
    id: 'tx-12',
    date: '2026-12-11',
    merchant: 'Sweetgreen',
    description: 'Harvest bowl dinner',
    category: 'Dining',
    amount: 46.2,
    type: 'EXPENSE',
    source: 'CSV',
    aiCategorized: true,
  },
];

export const INITIAL_BUDGETS: DemoBudget[] = [
  { id: 'b-1', category: 'Groceries', spent: 407.45, limit: 480 },
  { id: 'b-2', category: 'Dining', spent: 134.25, limit: 130 },
  { id: 'b-3', category: 'Utilities', spent: 118.4, limit: 160 },
  { id: 'b-4', category: 'Transport', spent: 42.15, limit: 140 },
];

export const SIX_MONTH_TREND = [
  { label: 'Jul', income: 5200, spend: 3120 },
  { label: 'Aug', income: 5200, spend: 2890 },
  { label: 'Sep', income: 5200, spend: 3440 },
  { label: 'Oct', income: 5400, spend: 2980 },
  { label: 'Nov', income: 5400, spend: 3210 },
  { label: 'Dec', income: 5400, spend: 2547.74 },
];

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
