import { buildFinancialContext, generateLocalGroundedAnswer } from '@/lib/chat-rag';
import type { AnalyticsTransaction } from '@/lib/analytics';

describe('chat-rag (TC-CHAT-01, TC-CHAT-02, TC-PERF-01)', () => {
  const makeTx = (n: number): AnalyticsTransaction[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `tx-${i}`,
      date: '2026-12-10',
      merchant: i % 5 === 0 ? 'Blue Bottle Coffee' : `Store ${i}`,
      description: i % 5 === 0 ? 'Coffee & Pastry' : 'General purchase',
      amount: 10,
      type: 'EXPENSE',
      categoryId: i % 5 === 0 ? 'dining' : 'shopping',
      categoryName: i % 5 === 0 ? 'Dining' : 'Shopping',
      categorySlug: i % 5 === 0 ? 'dining' : 'shopping',
      categoryColor: '#f97316',
    }));

  it('TC-CHAT-01: builds compact aggregated context instead of raw 500-row dump', () => {
    const txs = makeTx(500);
    const context = buildFinancialContext({
      transactions: txs,
      budgets: [{ categoryId: 'dining', categoryName: 'Dining', limitAmount: 500 }],
      alerts: [],
      selectedMonth: '2026-12',
      query: 'How much did I spend on coffee at Blue Bottle?',
    });

    expect(context.relevantTransactions.length).toBeLessThanOrEqual(10);
    expect(context.summary.totalSpend).toBe(5000);
    expect(context.spendByCategory.find((c) => c.name === 'Dining')?.total).toBe(1000);
    expect(context.budgets[0].percentage).toBe(200);
  });

  it('TC-CHAT-02: generates accurate grounded local answer for category question', () => {
    const txs = makeTx(50);
    const context = buildFinancialContext({
      transactions: txs,
      budgets: [{ categoryId: 'dining', categoryName: 'Dining', limitAmount: 150 }],
      alerts: [],
      selectedMonth: '2026-12',
      query: 'How much did I spend on dining?',
    });

    const answer = generateLocalGroundedAnswer('How much did I spend on dining?', context);
    expect(answer).toContain('$100.00');
    expect(answer).toContain('Dining');
    expect(answer).toContain('67%');
  });
});
