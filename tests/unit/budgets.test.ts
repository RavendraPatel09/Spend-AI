import { computeBudgetProgress, evaluateThresholdAlerts } from '@/lib/budgets';

describe('budgets & alerts (TC-BUD-02, TC-ALERT-01, TC-ALERT-02, TC-ALERT-03)', () => {
  it('TC-BUD-02: calculates budget progress status accurately', () => {
    expect(computeBudgetProgress(50, 100)).toMatchObject({
      percentage: 50,
      barPercentage: 50,
      status: 'ok',
      remainingAmount: 50,
    });
    expect(computeBudgetProgress(80, 100)).toMatchObject({
      percentage: 80,
      barPercentage: 80,
      status: 'warning',
    });
    expect(computeBudgetProgress(100, 100)).toMatchObject({
      percentage: 100,
      barPercentage: 100,
      status: 'exceeded',
      remainingAmount: 0,
    });
    expect(computeBudgetProgress(120, 100)).toMatchObject({
      percentage: 120,
      barPercentage: 100,
      status: 'exceeded',
      remainingAmount: -20,
    });
  });

  it('TC-ALERT-01: triggers 80% warning alert when crossing threshold', () => {
    const alerts = evaluateThresholdAlerts({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      budgetId: 'bud-1',
      month: '2026-12',
      spentAmount: 410,
      limitAmount: 500,
      existingThresholds: [],
    });

    expect(alerts).toHaveLength(1);
    expect(alerts[0].threshold).toBe(80);
    expect(alerts[0].message).toContain('Approaching budget limit');
  });

  it('TC-ALERT-02: triggers 100% exceeded alert when over budget', () => {
    const alerts = evaluateThresholdAlerts({
      categoryId: 'cat-1',
      categoryName: 'Dining',
      budgetId: 'bud-2',
      month: '2026-12',
      spentAmount: 210,
      limitAmount: 200,
      existingThresholds: [80],
    });

    expect(alerts).toHaveLength(1);
    expect(alerts[0].threshold).toBe(100);
    expect(alerts[0].message).toContain('Budget exceeded');
  });

  it('TC-ALERT-03: deduplicates repeated threshold alerts', () => {
    const alerts = evaluateThresholdAlerts({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      budgetId: 'bud-1',
      month: '2026-12',
      spentAmount: 425,
      limitAmount: 500,
      existingThresholds: [80],
    });

    expect(alerts).toHaveLength(0);
  });
});
