import { AnalyticsTransaction, computeDashboardAnalytics } from './analytics';
import { formatCurrency } from './format';

export interface ContextBudget {
  categoryName: string;
  limitAmount: number;
  spentAmount: number;
  percentage: number;
}

export interface ContextAlert {
  message: string;
  threshold: number;
  month: string;
}

export interface FinancialContext {
  month: string;
  summary: {
    totalSpend: number;
    totalIncome: number;
    netSavings: number;
    savingsRate: number;
    transactionCount: number;
  };
  spendByCategory: Array<{
    name: string;
    total: number;
    percentage: number;
    count: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    spend: number;
    income: number;
    net: number;
  }>;
  topMerchants: Array<{
    merchant: string;
    total: number;
    count: number;
  }>;
  budgets: ContextBudget[];
  activeAlerts: ContextAlert[];
  relevantTransactions: Array<{
    date: string;
    merchant: string;
    category: string;
    amount: number;
    type: 'EXPENSE' | 'INCOME';
  }>;
}

/**
 * Builds a compact, privacy-conscious financial summary for RAG-style chat.
 * Never passes the full raw database table to the LLM.
 */
export function buildFinancialContext(params: {
  transactions: AnalyticsTransaction[];
  budgets: Array<{ categoryId: string; categoryName: string; limitAmount: number }>;
  alerts: ContextAlert[];
  selectedMonth: string;
  query: string;
}): FinancialContext {
  const analytics = computeDashboardAnalytics(params.transactions, params.selectedMonth, 6);

  const spentMap = new Map(
    analytics.spendByCategory.map((item) => [item.categoryId, item.total]),
  );

  const budgets: ContextBudget[] = params.budgets.map((b) => {
    const spent = spentMap.get(b.categoryId) ?? 0;
    return {
      categoryName: b.categoryName,
      limitAmount: b.limitAmount,
      spentAmount: spent,
      percentage: b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0,
    };
  });

  // Select up to 10 most relevant transactions matching query keywords
  const tokens = params.query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !['how', 'much', 'did', 'spend', 'spent', 'what', 'the', 'this', 'month', 'last', 'for', 'are', 'have', 'with'].includes(t));

  const scored = params.transactions
    .map((tx) => {
      const hay = `${tx.merchant} ${tx.description} ${tx.categoryName}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (hay.includes(token)) score += 1;
      }
      return { tx, score };
    })
    .filter((item) => (tokens.length > 0 ? item.score > 0 : true))
    .sort((a, b) => b.score - a.score || Number(b.tx.amount) - Number(a.tx.amount))
    .slice(0, 10)
    .map(({ tx }) => ({
      date: typeof tx.date === 'string' ? tx.date.slice(0, 10) : tx.date.toISOString().slice(0, 10),
      merchant: tx.merchant,
      category: tx.categoryName,
      amount: Number(tx.amount),
      type: tx.type,
    }));

  return {
    month: params.selectedMonth,
    summary: analytics.summary,
    spendByCategory: analytics.spendByCategory.map((c) => ({
      name: c.name,
      total: c.total,
      percentage: c.percentage,
      count: c.count,
    })),
    monthlyTrend: analytics.monthlyTrend.map((m) => ({
      month: m.month,
      spend: m.spend,
      income: m.income,
      net: m.net,
    })),
    topMerchants: analytics.topMerchants.map((m) => ({
      merchant: m.merchant,
      total: m.total,
      count: m.count,
    })),
    budgets,
    activeAlerts: params.alerts.slice(0, 5),
    relevantTransactions: scored,
  };
}

export function generateLocalGroundedAnswer(
  question: string,
  context: FinancialContext,
): string {
  const q = question.toLowerCase();

  // Check if user asks about a specific category
  const matchedCategory = context.spendByCategory.find((cat) =>
    q.includes(cat.name.toLowerCase()),
  );
  if (matchedCategory) {
    const budget = context.budgets.find(
      (b) => b.categoryName.toLowerCase() === matchedCategory.name.toLowerCase(),
    );
    const budgetNote = budget
      ? ` You have used ${budget.percentage}% of your ${formatCurrency(budget.limitAmount)} budget.`
      : '';
    return `In ${context.month}, you spent ${formatCurrency(matchedCategory.total)} on ${matchedCategory.name} across ${matchedCategory.count} transaction${matchedCategory.count === 1 ? '' : 's'} (${matchedCategory.percentage}% of your total spend).${budgetNote}`;
  }

  // Budget or alert questions
  if (q.includes('budget') || q.includes('alert') || q.includes('limit') || q.includes('over')) {
    if (context.budgets.length === 0) {
      return `You don't have any monthly budgets set for ${context.month} yet. Head to the Budgets page to set category limits and enable 80%/100% smart alerts.`;
    }
    const overOrWarn = context.budgets
      .filter((b) => b.percentage >= 80)
      .sort((a, b) => b.percentage - a.percentage);
    if (overOrWarn.length > 0) {
      const list = overOrWarn
        .map(
          (b) =>
            `${b.categoryName}: ${formatCurrency(b.spentAmount)} / ${formatCurrency(b.limitAmount)} (${b.percentage}%)`,
        )
        .join('; ');
      return `Watch out — these categories are at or above 80% of budget in ${context.month}: ${list}.`;
    }
    const top = context.budgets
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 3)
      .map(
        (b) =>
          `${b.categoryName}: ${formatCurrency(b.spentAmount)} / ${formatCurrency(b.limitAmount)} (${b.percentage}%)`,
      )
      .join('; ');
    return `All your budgets are currently on track for ${context.month}. Highest usage: ${top}.`;
  }

  // Merchant questions
  if (q.includes('merchant') || q.includes('store') || q.includes('where')) {
    if (context.topMerchants.length === 0) {
      return `No expense transactions were recorded in ${context.month} yet.`;
    }
    const list = context.topMerchants
      .slice(0, 5)
      .map((m) => `${m.merchant} (${formatCurrency(m.total)}, ${m.count}x)`)
      .join(', ');
    return `Your top merchants in ${context.month} are: ${list}.`;
  }

  // Trend / compare questions
  if (q.includes('trend') || q.includes('compare') || q.includes('last month') || q.includes('previous')) {
    const recent = context.monthlyTrend.slice(-2);
    if (recent.length === 2) {
      const [prev, curr] = recent;
      const diff = curr.spend - prev.spend;
      const direction = diff > 0 ? 'more' : diff < 0 ? 'less' : 'the same';
      return `In ${curr.month} you spent ${formatCurrency(curr.spend)} compared to ${formatCurrency(prev.spend)} in ${prev.month} — that's ${formatCurrency(Math.abs(diff))} ${direction}.`;
    }
  }

  // Savings / income questions
  if (q.includes('save') || q.includes('saving') || q.includes('income') || q.includes('net')) {
    return `For ${context.month}, your income is ${formatCurrency(context.summary.totalIncome)}, spending is ${formatCurrency(context.summary.totalSpend)}, and net savings are ${formatCurrency(context.summary.netSavings)} (${context.summary.savingsRate}% savings rate).`;
  }

  // General overview
  if (context.summary.transactionCount === 0) {
    return `I don't see any transactions for ${context.month} yet. Add a transaction manually or upload a CSV statement, and I'll be able to analyze your spending.`;
  }

  const topCat = context.spendByCategory[0];
  const topCatText = topCat
    ? ` Your largest expense category is ${topCat.name} at ${formatCurrency(topCat.total)} (${topCat.percentage}%).`
    : '';
  const alertText =
    context.activeAlerts.length > 0
      ? ` You also have ${context.activeAlerts.length} active budget alert${context.activeAlerts.length === 1 ? '' : 's'}.`
      : '';

  return `In ${context.month}, you spent ${formatCurrency(context.summary.totalSpend)} against ${formatCurrency(context.summary.totalIncome)} in income (net ${formatCurrency(context.summary.netSavings)}).${topCatText}${alertText}`;
}

export async function answerFinancialQuestion(
  question: string,
  context: FinancialContext,
): Promise<{ answer: string; provider: 'openai' | 'local' }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { answer: generateLocalGroundedAnswer(question, context), provider: 'local' };
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 450,
        messages: [
          {
            role: 'system',
            content:
              'You are SpendWise AI, a concise, helpful personal finance coach. Answer using ONLY the provided aggregated financial summary JSON. Cite exact numbers accurately. Never invent transactions or balances.',
          },
          {
            role: 'user',
            content: `Financial summary:\n${JSON.stringify(context)}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      return { answer: generateLocalGroundedAnswer(question, context), provider: 'local' };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return { answer: generateLocalGroundedAnswer(question, context), provider: 'local' };
    }

    return { answer: content, provider: 'openai' };
  } catch {
    return { answer: generateLocalGroundedAnswer(question, context), provider: 'local' };
  }
}
