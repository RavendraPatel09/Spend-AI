'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { BudgetProgressCard } from '@/components/BudgetProgressCard';
import { currentMonthKey } from '@/lib/format';
import type { BudgetStatus } from '@/lib/budgets';

interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface BudgetRow {
  id: string;
  month: string;
  categoryId: string;
  category: Category;
  spentAmount: number;
  limitAmount: number;
  remainingAmount: number;
  percentage: number;
  barPercentage: number;
  status: BudgetStatus;
}

export default function BudgetsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [budRes, catRes] = await Promise.all([
      fetch(`/api/budgets?month=${encodeURIComponent(month)}`),
      fetch('/api/categories'),
    ]);

    if (budRes.ok) {
      const json = await budRes.json();
      setBudgets(json.budgets ?? []);
    }
    if (catRes.ok) {
      const json = await catRes.json();
      const filtered = (json.categories ?? []).filter((c: Category) => c.slug !== 'income');
      setCategories(filtered);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);

    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId,
        month,
        limitAmount: Number(limitAmount),
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || 'Could not save budget');
      return;
    }

    setLimitAmount('');
    loadData();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setBudgets((prev) => prev.filter((b) => b.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Budget Goals</h1>
          <p className="text-sm text-slate-500">
            Set monthly limits per category. Alerts trigger automatically at 80% and 100%.
          </p>
        </div>
        <input
          type="month"
          aria-label="Budget month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Create or Update Budget Goal</h2>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            aria-label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            min="1"
            step="0.01"
            placeholder="Monthly limit ($)"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save budget'}
          </button>
        </div>
      </form>

      {budgets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No budgets set for {month} yet. Choose a category above to start tracking.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b) => (
            <BudgetProgressCard
              key={b.id}
              id={b.id}
              categoryName={b.category.name}
              categoryColor={b.category.color}
              spentAmount={b.spentAmount}
              limitAmount={b.limitAmount}
              remainingAmount={b.remainingAmount}
              percentage={b.percentage}
              barPercentage={b.barPercentage}
              status={b.status}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
