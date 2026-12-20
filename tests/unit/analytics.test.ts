import { computeDashboardAnalytics, type AnalyticsTransaction } from '@/lib/analytics';

const sampleTransactions: AnalyticsTransaction[] = [
  {
    id: '1',
    date: '2026-12-01',
    merchant: 'Acme Payroll',
    description: 'Salary',
    amount: 5000,
    type: 'INCOME',
    categoryId: 'inc',
    categoryName: 'Income',
    categorySlug: 'income',
    categoryColor: '#22c55e',
  },
  {
    id: '2',
    date: '2026-12-03',
    merchant: 'Whole Foods',
    description: 'Groceries',
    amount: 200,
    type: 'EXPENSE',
    categoryId: 'groc',
    categoryName: 'Groceries',
    categorySlug: 'groceries',
    categoryColor: '#10b981',
  },
  {
    id: '3',
    date: '2026-12-08',
    merchant: 'Whole Foods',
    description: 'Groceries',
    amount: 100,
    type: 'EXPENSE',
    categoryId: 'groc',
    categoryName: 'Groceries',
    categorySlug: 'groceries',
    categoryColor: '#10b981',
  },
  {
    id: '4',
    date: '2026-12-10',
    merchant: 'Chipotle',
    description: 'Lunch',
    amount: 100,
    type: 'EXPENSE',
    categoryId: 'din',
    categoryName: 'Dining',
    categorySlug: 'dining',
    categoryColor: '#f97316',
  },
  {
    id: '5',
    date: '2026-11-15',
    merchant: 'Target',
    description: 'Essentials',
    amount: 250,
    type: 'EXPENSE',
    categoryId: 'shop',
    categoryName: 'Shopping',
    categorySlug: 'shopping',
    categoryColor: '#ec4899',
  },
];

describe('analytics (TC-DASH-01, TC-DASH-02, TC-DASH-03, TC-PERF-01)', () => {
  it('TC-DASH-01: computes spend by category totals and percentages', () => {
    const result = computeDashboardAnalytics(sampleTransactions, '2026-12', 6);
    expect(result.summary).toEqual({
      totalSpend: 400,
      totalIncome: 5000,
      netSavings: 4600,
      savingsRate: 92,
      transactionCount: 4,
    });
    expect(result.spendByCategory).toHaveLength(2);
    expect(result.spendByCategory[0]).toMatchObject({
      name: 'Groceries',
      total: 300,
      count: 2,
      percentage: 75,
    });
    expect(result.spendByCategory[1]).toMatchObject({
      name: 'Dining',
      total: 100,
      percentage: 25,
    });
  });

  it('TC-DASH-02: computes chronological 6-month trend', () => {
    const result = computeDashboardAnalytics(sampleTransactions, '2026-12', 6);
    expect(result.monthlyTrend).toHaveLength(6);
    expect(result.monthlyTrend[4]).toMatchObject({ month: '2026-11', spend: 250, income: 0 });
    expect(result.monthlyTrend[5]).toMatchObject({ month: '2026-12', spend: 400, income: 5000 });
  });

  it('TC-DASH-03: ranks top merchants descending by spend', () => {
    const result = computeDashboardAnalytics(sampleTransactions, '2026-12', 6);
    expect(result.topMerchants[0]).toMatchObject({
      merchant: 'Whole Foods',
      total: 300,
      count: 2,
    });
    expect(result.topMerchants[1]).toMatchObject({
      merchant: 'Chipotle',
      total: 100,
      count: 1,
    });
  });

  it('TC-PERF-01: aggregates 1,500 transactions in well under 500ms', () => {
    const largeSet: AnalyticsTransaction[] = Array.from({ length: 1500 }, (_, i) => ({
      id: `tx-${i}`,
      date: `2026-${String((i % 6) + 7).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      merchant: `Merchant ${i % 25}`,
      description: `Purchase ${i}`,
      amount: (i % 100) + 1.5,
      type: i % 10 === 0 ? 'INCOME' : 'EXPENSE',
      categoryId: `cat-${i % 8}`,
      categoryName: `Category ${i % 8}`,
      categorySlug: `cat-${i % 8}`,
      categoryColor: '#10b981',
    }));

    const start = performance.now();
    const res = computeDashboardAnalytics(largeSet, '2026-12', 6);
    const elapsed = performance.now() - start;

    expect(res.summary.transactionCount).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(500);
  });
});
