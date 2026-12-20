'use client';

import * as React from 'react';
import { Plus, Search, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input } from '@/components/ui';
import {
  CATEGORIES,
  INITIAL_TRANSACTIONS,
  formatMoney,
  type DemoTransaction,
} from '@/lib/sample-data';

export default function TransactionsPage() {
  const [rows, setRows] = React.useState<DemoTransaction[]>(INITIAL_TRANSACTIONS);
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [showManual, setShowManual] = React.useState(false);

  // Manual entry state
  const [date, setDate] = React.useState('2026-12-21');
  const [merchant, setMerchant] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [type, setType] = React.useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [category, setCategory] = React.useState<string>('Dining');

  const filtered = rows.filter((tx) => {
    const matchesCat = categoryFilter === 'ALL' || tx.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.merchant.toLowerCase().includes(q) ||
      tx.description.toLowerCase().includes(q) ||
      tx.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  function handleCategoryChange(id: string, nextCategory: string) {
    const target = rows.find((r) => r.id === id);
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, category: nextCategory, aiCategorized: false } : r)),
    );
    if (target) {
      toast.success(
        `Saved rule: future "${target.merchant}" entries will categorize as ${nextCategory}.`,
      );
    }
  }

  function handleDelete(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
    toast('Transaction removed from ledger.');
  }

  function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!merchant.trim() || !Number.isFinite(num) || num <= 0) {
      toast.error('Enter a merchant name and positive amount.');
      return;
    }

    const entry: DemoTransaction = {
      id: `tx-${Date.now()}`,
      date,
      merchant: merchant.trim(),
      description: 'Manual entry',
      category: type === 'INCOME' ? 'Income' : category,
      amount: num,
      type,
      source: 'MANUAL',
      aiCategorized: false,
    };

    setRows((prev) => [entry, ...prev]);
    setMerchant('');
    setAmount('');
    setShowManual(false);
    toast.success(`Added ${entry.merchant} (${formatMoney(entry.amount)}).`);
  }

  async function handleCsvSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('CSV file exceeds the 5 MB upload limit.');
      e.target.value = '';
      return;
    }

    const text = await file.text();
    const lineCount = text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
    const dataRows = Math.max(0, lineCount - 1);
    toast.success(
      `Ready to import "${file.name}" (${dataRows} row${dataRows === 1 ? '' : 's'} detected).`,
    );
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
            Ledger Entries
          </p>
          <h1 className="mt-1 font-display text-[32px] leading-[1.12] font-medium tracking-[-0.02em] text-ink">
            Transactions
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={() => setShowManual((prev) => !prev)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Manual entry
          </Button>
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-pine px-4 text-sm font-medium text-[#FFFEFB] hover:bg-pine-hover">
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Upload CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={handleCsvSelect}
            />
          </label>
        </div>
      </header>

      {/* Manual entry inline form */}
      {showManual && (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-lg font-medium text-ink">Add manual transaction</h2>
          <form onSubmit={handleAddManual} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <Input
              label="Merchant"
              placeholder="e.g. Trader Joe’s"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              required
            />
            <Input
              label="Amount (USD)"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label htmlFor="tx-type" className="block text-[13px] font-medium text-ink">
                Type
              </label>
              <select
                id="tx-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
                className="h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tx-cat" className="block text-[13px] font-medium text-ink">
                Category
              </label>
              <select
                id="tx-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={type === 'INCOME'}
                className="h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink disabled:opacity-60"
              >
                {CATEGORIES.filter((c) => c !== 'Income').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-5 pt-1">
              <Button type="button" variant="ghost" onClick={() => setShowManual(false)}>
                Cancel
              </Button>
              <Button type="submit">Save entry</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search transactions"
            placeholder="Filter by merchant, description, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 w-full rounded-lg border border-line-strong bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-11 rounded-lg border border-line-strong bg-surface px-3.5 text-sm text-ink sm:w-48"
        >
          <option value="ALL">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Ruled ledger table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-line bg-canvas/70 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-subtle">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Merchant</th>
                <th className="px-5 py-3">Category (edits train AI)</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-ink-muted">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-canvas/40">
                    <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-ink-muted">
                      {tx.date}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{tx.merchant}</p>
                      <p className="text-xs text-ink-muted">{tx.description}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Category for ${tx.merchant}`}
                          value={tx.category}
                          onChange={(e) => handleCategoryChange(tx.id, e.target.value)}
                          className="h-8 rounded-md border border-line bg-canvas px-2 text-xs font-medium text-ink"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        {tx.aiCategorized && <Badge tone="pine">AI</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="neutral">{tx.source}</Badge>
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums ${
                        tx.type === 'INCOME' ? 'text-success' : 'text-ink'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '−'}
                      {formatMoney(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        aria-label={`Delete ${tx.merchant}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-subtle hover:bg-danger-soft hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
