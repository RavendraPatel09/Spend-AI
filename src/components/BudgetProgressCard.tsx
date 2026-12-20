'use client';

import { Trash2 } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import type { BudgetStatus } from '@/lib/budgets';

export interface BudgetCardProps {
  id: string;
  categoryName: string;
  categoryColor: string;
  spentAmount: number;
  limitAmount: number;
  remainingAmount: number;
  percentage: number;
  barPercentage: number;
  status: BudgetStatus;
  onDelete?: (id: string) => void;
}

export function BudgetProgressCard({
  id,
  categoryName,
  categoryColor,
  spentAmount,
  limitAmount,
  remainingAmount,
  percentage,
  barPercentage,
  status,
  onDelete,
}: BudgetCardProps) {
  const barColor =
    status === 'exceeded'
      ? 'bg-rose-600'
      : status === 'warning'
        ? 'bg-amber-500'
        : 'bg-emerald-600';

  const badgeStyles =
    status === 'exceeded'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : status === 'warning'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  const badgeLabel =
    status === 'exceeded' ? 'Exceeded' : status === 'warning' ? 'Near limit (80%+)' : 'On track';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="h-3 w-3 rounded-full shrink-0"
            style={{ backgroundColor: categoryColor }}
            aria-hidden="true"
          />
          <h3 className="font-semibold text-slate-900">{categoryName}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyles}`}>
            {badgeLabel}
          </span>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(id)}
              aria-label={`Delete ${categoryName} budget`}
              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between text-sm">
        <span className="font-semibold text-slate-900">{formatCurrency(spentAmount)} spent</span>
        <span className="text-slate-500">of {formatCurrency(limitAmount)}</span>
      </div>

      <div
        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={Math.round(barPercentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${categoryName} budget progress`}
      >
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${barPercentage}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
        <span>{percentage.toFixed(1)}% used</span>
        <span>
          {remainingAmount >= 0
            ? `${formatCurrency(remainingAmount)} left`
            : `${formatCurrency(Math.abs(remainingAmount))} over`}
        </span>
      </div>
    </div>
  );
}
