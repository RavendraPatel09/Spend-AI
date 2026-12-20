'use client';

import * as React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input } from '@/components/ui';
import { CATEGORIES, INITIAL_BUDGETS, formatMoney, type DemoBudget } from '@/lib/sample-data';

export default function BudgetsPage() {
  const [budgets, setBudgets] = React.useState<DemoBudget[]>(INITIAL_BUDGETS);
  const [category, setCategory] = React.useState<string>('Shopping');
  const [limit, setLimit] = React.useState('');

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericLimit = Number(limit);
    if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
      toast.error('Enter a monthly limit greater than zero.');
      return;
    }

    setBudgets((prev) => {
      const exists = prev.find((b) => b.category === category);
      if (exists) {
        return prev.map((b) => (b.category === category ? { ...b, limit: numericLimit } : b));
      }
      return [...prev, { id: `b-${Date.now()}`, category, spent: 0, limit: numericLimit }];
    });
    setLimit('');
    toast.success(`Saved ${category} monthly budget (${formatMoney(numericLimit)}).`);
  }

  function handleDelete(id: string) {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    toast('Budget goal removed.');
  }

  return (
    <div className="space-y-8">
      <header className="border-b border-line pb-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
          Monthly Guardrails
        </p>
        <h1 className="mt-1 font-display text-[32px] leading-[1.12] font-medium tracking-[-0.02em] text-ink">
          Budget Goals
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          Smart alerts trigger automatically at <strong>80%</strong> (warning) and{' '}
          <strong>100%</strong> (exceeded) of any category limit.
        </p>
      </header>

      <Card className="p-6">
        <h2 className="font-display text-lg font-medium text-ink">Set or update a category limit</h2>
        <form onSubmit={handleSave} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <label htmlFor="budget-category" className="block text-[13px] font-medium text-ink">
              Category
            </label>
            <select
              id="budget-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              {CATEGORIES.filter((c) => c !== 'Income').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Monthly limit (USD)"
            type="number"
            min="1"
            step="0.01"
            placeholder="e.g. 500"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
          />
          <Button type="submit" size="md">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save limit
          </Button>
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {budgets.map((b) => {
          const rawPct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
          const barPct = Math.min(rawPct, 100);
          const remaining = b.limit - b.spent;
          const status = rawPct >= 100 ? 'exceeded' : rawPct >= 80 ? 'warning' : 'ok';

          const barColor =
            status === 'exceeded'
              ? 'bg-danger'
              : status === 'warning'
                ? 'bg-warning'
                : 'bg-success';

          return (
            <Card key={b.id} className="p-6">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-xl font-medium text-ink">{b.category}</h3>
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      status === 'exceeded'
                        ? 'danger'
                        : status === 'warning'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {status === 'exceeded'
                      ? '100%+ Exceeded'
                      : status === 'warning'
                        ? '80%+ Warning'
                        : 'On track'}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    aria-label={`Delete ${b.category} budget`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-ink-subtle hover:bg-danger-soft hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between text-sm">
                <span className="font-medium tabular-nums text-ink">
                  {formatMoney(b.spent)} spent
                </span>
                <span className="tabular-nums text-ink-muted">of {formatMoney(b.limit)}</span>
              </div>

              <div
                className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                role="progressbar"
                aria-valuenow={barPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${b.category} budget usage`}
              >
                <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barPct}%` }} />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums text-ink-muted">
                <span>{rawPct}% used</span>
                <span>
                  {remaining >= 0
                    ? `${formatMoney(remaining)} remaining`
                    : `${formatMoney(Math.abs(remaining))} over limit`}
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
