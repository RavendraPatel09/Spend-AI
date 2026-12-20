'use client';

import { AlertTriangle, Check, X } from 'lucide-react';

export interface AlertItemProps {
  id: string;
  categoryName: string;
  threshold: number;
  message: string;
  isRead: boolean;
  month: string;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function AlertCard({
  id,
  categoryName,
  threshold,
  message,
  isRead,
  month,
  onMarkRead,
  onDismiss,
}: AlertItemProps) {
  const isExceeded = threshold >= 100;

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
        isExceeded
          ? 'border-rose-200 bg-rose-50/70'
          : 'border-amber-200 bg-amber-50/70'
      } ${isRead ? 'opacity-75' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 rounded-lg p-2 ${
            isExceeded ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{categoryName}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                isExceeded ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              {threshold}% threshold
            </span>
            <span className="text-xs text-slate-500">{month}</span>
            {!isRead && <span className="text-xs font-medium text-emerald-700">New</span>}
          </div>
          <p className="mt-1 text-sm text-slate-700">{message}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center">
        {!isRead && (
          <button
            type="button"
            onClick={() => onMarkRead(id)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Check className="h-3.5 w-3.5" />
            Mark read
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(id)}
          aria-label="Dismiss alert"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" />
          Dismiss
        </button>
      </div>
    </div>
  );
}
