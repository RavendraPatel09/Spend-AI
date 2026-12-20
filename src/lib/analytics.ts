import { formatMonthLabel, getRecentMonthKeys, toMonthKey } from './format';

export interface AnalyticsTransaction {
  id: string;
  date: Date | string;
  merchant: string;
  description: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryColor: string;
}

export interface CategorySpendItem {
  categoryId: string;
  name: string;
  slug: string;
  color: string;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  month: string;
  label: string;
  spend: number;
  income: number;
  net: number;
}

export interface TopMerchantItem {
  merchant: string;
  total: number;
  count: number;
  categoryName: string;
}

export interface DashboardAnalytics {
  month: string;
  summary: {
    totalSpend: number;
    totalIncome: number;
    netSavings: number;
    savingsRate: number;
    transactionCount: number;
  };
  spendByCategory: CategorySpendItem[];
  monthlyTrend: MonthlyTrendPoint[];
  topMerchants: TopMerchantItem[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeDashboardAnalytics(
  transactions: AnalyticsTransaction[],
  selectedMonth: string,
  trendMonths = 6,
): DashboardAnalytics {
  const monthKeys = getRecentMonthKeys(selectedMonth, trendMonths);
  const trendMap = new Map<string, { spend: number; income: number }>(
    monthKeys.map((k) => [k, { spend: 0, income: 0 }]),
  );

  let totalSpend = 0;
  let totalIncome = 0;
  let monthTxCount = 0;

  const categoryMap = new Map<string, Omit<CategorySpendItem, 'percentage'>>();
  const merchantMap = new Map<string, TopMerchantItem>();

  for (const tx of transactions) {
    const txMonth = toMonthKey(tx.date);
    const amount = Number(tx.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    // Update multi-month trend
    const trendBucket = trendMap.get(txMonth);
    if (trendBucket) {
      if (tx.type === 'EXPENSE') {
        trendBucket.spend += amount;
      } else {
        trendBucket.income += amount;
      }
    }

    // Selected month aggregations
    if (txMonth !== selectedMonth) continue;
    monthTxCount += 1;

    if (tx.type === 'INCOME') {
      totalIncome += amount;
      continue;
    }

    totalSpend += amount;

    const existingCat = categoryMap.get(tx.categoryId);
    if (existingCat) {
      existingCat.total += amount;
      existingCat.count += 1;
    } else {
      categoryMap.set(tx.categoryId, {
        categoryId: tx.categoryId,
        name: tx.categoryName,
        slug: tx.categorySlug,
        color: tx.categoryColor,
        total: amount,
        count: 1,
      });
    }

    const merchantKey = tx.merchant.trim() || tx.description.trim();
    const existingMerchant = merchantMap.get(merchantKey.toLowerCase());
    if (existingMerchant) {
      existingMerchant.total += amount;
      existingMerchant.count += 1;
    } else {
      merchantMap.set(merchantKey.toLowerCase(), {
        merchant: merchantKey,
        total: amount,
        count: 1,
        categoryName: tx.categoryName,
      });
    }
  }

  const spendByCategory: CategorySpendItem[] = Array.from(categoryMap.values())
    .map((item) => ({
      ...item,
      total: round2(item.total),
      percentage: totalSpend > 0 ? round2((item.total / totalSpend) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const monthlyTrend: MonthlyTrendPoint[] = monthKeys.map((month) => {
    const bucket = trendMap.get(month) ?? { spend: 0, income: 0 };
    const spend = round2(bucket.spend);
    const income = round2(bucket.income);
    return {
      month,
      label: formatMonthLabel(month),
      spend,
      income,
      net: round2(income - spend),
    };
  });

  const topMerchants: TopMerchantItem[] = Array.from(merchantMap.values())
    .map((m) => ({ ...m, total: round2(m.total) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const netSavings = round2(totalIncome - totalSpend);
  const savingsRate = totalIncome > 0 ? round2((netSavings / totalIncome) * 100) : 0;

  return {
    month: selectedMonth,
    summary: {
      totalSpend: round2(totalSpend),
      totalIncome: round2(totalIncome),
      netSavings,
      savingsRate,
      transactionCount: monthTxCount,
    },
    spendByCategory,
    monthlyTrend,
    topMerchants,
  };
}
