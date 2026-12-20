import { ALERT_THRESHOLDS } from './constants';
import { formatCurrency, getMonthBounds } from './format';
import { prisma } from './db';

export type BudgetStatus = 'ok' | 'warning' | 'exceeded';

export interface BudgetProgress {
  spentAmount: number;
  limitAmount: number;
  remainingAmount: number;
  percentage: number;
  barPercentage: number;
  status: BudgetStatus;
}

export interface ThresholdAlertCandidate {
  categoryId: string;
  categoryName: string;
  budgetId: string;
  month: string;
  threshold: 80 | 100;
  spentAmount: number;
  limitAmount: number;
  message: string;
}

export function computeBudgetProgress(spent: number, limit: number): BudgetProgress {
  const safeSpent = Math.max(0, Math.round(spent * 100) / 100);
  const safeLimit = Math.max(0, Math.round(limit * 100) / 100);
  const rawPct = safeLimit > 0 ? Math.round((safeSpent / safeLimit) * 1000) / 10 : 0;

  let status: BudgetStatus = 'ok';
  if (rawPct >= 100) {
    status = 'exceeded';
  } else if (rawPct >= 80) {
    status = 'warning';
  }

  return {
    spentAmount: safeSpent,
    limitAmount: safeLimit,
    remainingAmount: Math.round((safeLimit - safeSpent) * 100) / 100,
    percentage: rawPct,
    barPercentage: Math.min(rawPct, 100),
    status,
  };
}

export function evaluateThresholdAlerts(params: {
  categoryId: string;
  categoryName: string;
  budgetId: string;
  month: string;
  spentAmount: number;
  limitAmount: number;
  existingThresholds: number[];
}): ThresholdAlertCandidate[] {
  if (params.limitAmount <= 0) return [];
  const pct = (params.spentAmount / params.limitAmount) * 100;
  const existing = new Set(params.existingThresholds);
  const candidates: ThresholdAlertCandidate[] = [];

  for (const threshold of ALERT_THRESHOLDS) {
    if (pct >= threshold && !existing.has(threshold)) {
      const message =
        threshold === 100
          ? `Budget exceeded for ${params.categoryName}: spent ${formatCurrency(params.spentAmount)} of ${formatCurrency(params.limitAmount)} (${Math.round(pct)}%) in ${params.month}.`
          : `Approaching budget limit for ${params.categoryName}: spent ${formatCurrency(params.spentAmount)} of ${formatCurrency(params.limitAmount)} (${Math.round(pct)}%) in ${params.month}.`;

      candidates.push({
        categoryId: params.categoryId,
        categoryName: params.categoryName,
        budgetId: params.budgetId,
        month: params.month,
        threshold,
        spentAmount: Math.round(params.spentAmount * 100) / 100,
        limitAmount: Math.round(params.limitAmount * 100) / 100,
        message,
      });
    }
  }

  return candidates;
}

/**
 * Re-evaluates all budgets for a user in the given month and creates
 * missing 80%/100% alerts with strict deduplication.
 */
export async function syncUserBudgetAlerts(userId: string, month: string): Promise<number> {
  const budgets = await prisma.budget.findMany({
    where: { userId, month },
    include: { category: { select: { id: true, name: true } } },
  });

  if (budgets.length === 0) return 0;

  const { start, end } = getMonthBounds(month);
  const expenses = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: {
      userId,
      type: 'EXPENSE',
      date: { gte: start, lt: end },
    },
    _sum: { amount: true },
  });

  const spentByCategory = new Map(
    expenses.map((row) => [row.categoryId, Number(row._sum.amount ?? 0)]),
  );

  const existingAlerts = await prisma.alert.findMany({
    where: { userId, month },
    select: { categoryId: true, threshold: true },
  });

  const existingMap = new Map<string, number[]>();
  for (const alert of existingAlerts) {
    const arr = existingMap.get(alert.categoryId) ?? [];
    arr.push(alert.threshold);
    existingMap.set(alert.categoryId, arr);
  }

  let created = 0;

  for (const budget of budgets) {
    const spent = spentByCategory.get(budget.categoryId) ?? 0;
    const limit = Number(budget.limitAmount);
    const candidates = evaluateThresholdAlerts({
      categoryId: budget.categoryId,
      categoryName: budget.category.name,
      budgetId: budget.id,
      month,
      spentAmount: spent,
      limitAmount: limit,
      existingThresholds: existingMap.get(budget.categoryId) ?? [],
    });

    for (const candidate of candidates) {
      await prisma.alert.upsert({
        where: {
          userId_categoryId_month_threshold: {
            userId,
            categoryId: candidate.categoryId,
            month: candidate.month,
            threshold: candidate.threshold,
          },
        },
        update: {
          spentAmount: candidate.spentAmount,
          limitAmount: candidate.limitAmount,
          message: candidate.message,
        },
        create: {
          userId,
          categoryId: candidate.categoryId,
          budgetId: candidate.budgetId,
          month: candidate.month,
          threshold: candidate.threshold,
          spentAmount: candidate.spentAmount,
          limitAmount: candidate.limitAmount,
          message: candidate.message,
        },
      });
      created += 1;
    }
  }

  return created;
}
