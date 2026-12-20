'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, BellRing, Plus, Wallet } from 'lucide-react';
import { currentMonthKey, formatCurrency } from '@/lib/format';
import type { DashboardAnalytics } from '@/lib/analytics';

interface DashboardResponse extends DashboardAnalytics {
  unreadAlertsCount: number;
}

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetch(`/api/dashboard?month=${encodeURIComponent(month)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load dashboard');
        return (await res.json()) as DashboardResponse;
      })
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError('Could not load dashboard metrics.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Financial Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of your spending, trends, and top merchants</p>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="dash-month" className="sr-only">
            Select month
          </label>
          <input
            id="dash-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          />
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add / Import
          </Link>
        </div>
      </div>

      {data && data.unreadAlertsCount > 0 && (
        <Link
          href="/alerts"
          className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100/70"
        >
          <span className="flex items-center gap-2 font-medium">
            <BellRing className="h-4 w-4 text-amber-600" />
            You have {data.unreadAlertsCount} unread budget alert
            {data.unreadAlertsCount === 1 ? '' : 's'} (80%/100% threshold).
          </span>
          <span className="font-semibold underline">View alerts</span>
        </Link>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                Total Spend
                <ArrowDownRight className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(data.summary.totalSpend)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.summary.transactionCount} transactions this month
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                Total Income
                <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(data.summary.totalIncome)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Recorded inflows in {data.month}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                Net Savings
                <Wallet className="h-4 w-4 text-indigo-500" />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  data.summary.netSavings >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(data.summary.netSavings)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.summary.savingsRate.toFixed(1)}% savings rate
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Top Category</div>
              <p className="mt-2 truncate text-2xl font-bold text-slate-900">
                {data.spendByCategory[0]?.name ?? '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.spendByCategory[0]
                  ? `${formatCurrency(data.spendByCategory[0].total)} (${data.spendByCategory[0].percentage}%)`
                  : 'No expenses yet'}
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Spend by Category</h2>
              {data.spendByCategory.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                  No expenses logged for {data.month}.
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-center">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.spendByCategory}
                          dataKey="total"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {data.spendByCategory.map((entry) => (
                            <Cell key={entry.categoryId} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {data.spendByCategory.slice(0, 6).map((cat) => (
                      <li key={cat.categoryId} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate text-slate-700">{cat.name}</span>
                        </span>
                        <span className="font-medium text-slate-900">
                          {formatCurrency(cat.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">6-Month Income vs. Spend</h2>
              <div className="mt-4 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                    <Legend />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="spend" name="Spend" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Top Merchants */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Top Merchants ({data.month})</h2>
            {data.topMerchants.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Add or import transactions to see your highest-spend merchants.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.topMerchants.map((merchant) => {
                  const maxVal = data.topMerchants[0].total || 1;
                  const widthPct = Math.round((merchant.total / maxVal) * 100);
                  return (
                    <div key={merchant.merchant}>
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <span className="font-medium text-slate-900">{merchant.merchant}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            {merchant.categoryName} · {merchant.count} tx
                          </span>
                        </div>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(merchant.total)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
