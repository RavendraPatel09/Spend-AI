import Link from 'next/link';
import { AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import {
  INITIAL_BUDGETS,
  INITIAL_TRANSACTIONS,
  SIX_MONTH_TREND,
  formatMoney,
} from '@/lib/sample-data';

export default function DashboardPage() {
  const expenses = INITIAL_TRANSACTIONS.filter((t) => t.type === 'EXPENSE');
  const income = INITIAL_TRANSACTIONS.filter((t) => t.type === 'INCOME');

  const totalSpend = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  const netSavings = totalIncome - totalSpend;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  // Group spend by category
  const categoryTotals = Array.from(
    expenses.reduce((map, tx) => {
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      return map;
    }, new Map<string, number>()),
  )
    .map(([name, total]) => ({
      name,
      total,
      pct: totalSpend > 0 ? Math.round((total / totalSpend) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  // Top merchants
  const merchantTotals = Array.from(
    expenses.reduce((map, tx) => {
      const prev = map.get(tx.merchant) ?? { total: 0, count: 0, category: tx.category };
      map.set(tx.merchant, {
        total: prev.total + tx.amount,
        count: prev.count + 1,
        category: tx.category,
      });
      return map;
    }, new Map<string, { total: number; count: number; category: string }>()),
  )
    .map(([merchant, info]) => ({ merchant, ...info }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const alerts = INITIAL_BUDGETS.filter((b) => b.spent / b.limit >= 0.8);
  const maxTrend = Math.max(...SIX_MONTH_TREND.map((m) => Math.max(m.income, m.spend)), 1);

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
            December 2026
          </p>
          <h1 className="mt-1 font-display text-[32px] leading-[1.12] font-medium tracking-[-0.02em] text-ink">
            Monthly Overview
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/transactions"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-pine px-4 text-sm font-medium text-[#FFFEFB] hover:bg-pine-hover"
          >
            Import CSV
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Active threshold alerts banner */}
      {alerts.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning-soft/70 px-4 py-3 text-sm text-ink sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <p className="text-[13px] leading-snug">
              <strong>{alerts.length} budget threshold alerts:</strong>{' '}
              {alerts
                .map((a) => `${a.category} (${Math.round((a.spent / a.limit) * 100)}%)`)
                .join(' · ')}
            </p>
          </div>
          <Link
            href="/budgets"
            className="text-xs font-medium text-pine hover:underline underline-offset-4 shrink-0"
          >
            Review budgets
          </Link>
        </div>
      )}

      {/* Ruled KPI Ledger Strip — no bouncy shadow boxes */}
      <section
        aria-label="Key financial metrics"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4"
      >
        <div className="bg-surface p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
            Total spend
          </p>
          <p className="mt-2 font-sans text-2xl font-medium tabular-nums text-ink">
            {formatMoney(totalSpend)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{expenses.length} outflows</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
            Total income
          </p>
          <p className="mt-2 font-sans text-2xl font-medium tabular-nums text-success">
            {formatMoney(totalIncome)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{income.length} deposit</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
            Net savings
          </p>
          <p className="mt-2 font-sans text-2xl font-medium tabular-nums text-pine">
            {formatMoney(netSavings)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{savingsRate}% savings rate</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
            Largest category
          </p>
          <p className="mt-2 font-display text-2xl font-medium text-ink">
            {categoryTotals[0]?.name ?? '—'}
          </p>
          <p className="mt-1 text-xs tabular-nums text-ink-muted">
            {categoryTotals[0] ? `${formatMoney(categoryTotals[0].total)} (${categoryTotals[0].pct}%)` : ''}
          </p>
        </div>
      </section>

      {/* Asymmetric two-column breakdown */}
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* 6-month trend */}
        <Card className="p-6">
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="font-display text-xl font-medium text-ink">Six-month cash flow</h2>
              <p className="mt-0.5 text-xs text-ink-muted">Income vs. recorded spending</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-pine" /> Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#B88B63]" /> Spend
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-6 items-end gap-3 h-48 border-b border-line pb-2">
            {SIX_MONTH_TREND.map((m) => (
              <div key={m.label} className="flex h-full flex-col justify-end gap-1.5">
                <div className="flex h-full items-end justify-center gap-1">
                  <div
                    className="w-3 rounded-t-xs bg-pine transition-all"
                    style={{ height: `${Math.round((m.income / maxTrend) * 100)}%` }}
                    title={`${m.label} income: ${formatMoney(m.income)}`}
                  />
                  <div
                    className="w-3 rounded-t-xs bg-[#B88B63] transition-all"
                    style={{ height: `${Math.round((m.spend / maxTrend) * 100)}%` }}
                    title={`${m.label} spend: ${formatMoney(m.spend)}`}
                  />
                </div>
                <span className="text-center text-[11px] font-medium text-ink-muted">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Spend by category */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-medium text-ink">Spend by category</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Share of total monthly outflows</p>

          <ul className="mt-5 space-y-3.5">
            {categoryTotals.map((cat) => (
              <li key={cat.name} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-ink">{cat.name}</span>
                  <span className="tabular-nums text-ink-muted">
                    {formatMoney(cat.total)}{' '}
                    <span className="text-xs text-ink-subtle">({cat.pct}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-pine"
                    style={{ width: `${Math.max(cat.pct, 2)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Top Merchants table */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-medium text-ink">Top merchants</h2>
            <p className="text-xs text-ink-muted">Highest cumulative spend in December</p>
          </div>
          <Link
            href="/transactions"
            className="text-xs font-medium text-pine hover:underline underline-offset-4"
          >
            All transactions
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-line bg-canvas/70 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
              <tr>
                <th className="px-6 py-3">Merchant</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3 text-right">Entries</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {merchantTotals.map((m) => (
                <tr key={m.merchant} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5 font-medium text-ink">{m.merchant}</td>
                  <td className="px-6 py-3.5">
                    <Badge tone="neutral">{m.category}</Badge>
                  </td>
                  <td className="px-6 py-3.5 text-right tabular-nums text-ink-muted">{m.count}</td>
                  <td className="px-6 py-3.5 text-right font-medium tabular-nums text-ink">
                    {formatMoney(m.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
