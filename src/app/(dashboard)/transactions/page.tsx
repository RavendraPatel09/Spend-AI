'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface TransactionItem {
  id: string;
  date: string;
  description: string;
  merchant: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  source: 'MANUAL' | 'CSV';
  aiCategorized: boolean;
  category: Category;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Manual form state
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [categoryId, setCategoryId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // CSV upload state
  const [uploading, setUploading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (categoryFilter) params.set('categoryId', categoryFilter);

    const [txRes, catRes] = await Promise.all([
      fetch(`/api/transactions?${params.toString()}`),
      fetch('/api/categories'),
    ]);

    if (txRes.ok) {
      const json = await txRes.json();
      setTransactions(json.transactions ?? []);
    }
    if (catRes.ok) {
      const json = await catRes.json();
      setCategories(json.categories ?? []);
    }
    setLoading(false);
  }, [search, categoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setSubmitting(true);

    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date,
        description,
        amount: Number(amount),
        type,
        categoryId: categoryId || undefined,
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(data.error || 'Could not add transaction');
      return;
    }

    setDescription('');
    setAmount('');
    setCategoryId('');
    setStatusMsg(`Added "${data.transaction.description}" under ${data.transaction.category.name}.`);
    loadData();
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg('');
    setStatusMsg('');

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/transactions/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    setUploading(false);
    e.target.value = '';

    if (!res.ok) {
      setErrorMsg(data.error || 'CSV upload failed');
      return;
    }

    setStatusMsg(
      `Imported ${data.importedCount} transactions${data.skippedCount > 0 ? ` (${data.skippedCount} rows skipped due to validation errors)` : ''}.`,
    );
    loadData();
  }

  async function handleCategoryChange(txId: string, nextCategoryId: string) {
    setStatusMsg('');
    setErrorMsg('');
    const res = await fetch(`/api/transactions/${txId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryId: nextCategoryId, createRule: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Failed to update category');
      return;
    }
    setStatusMsg(
      data.ruleSaved
        ? `Updated category to ${data.transaction.category.name} and saved merchant rule for future imports.`
        : `Updated category to ${data.transaction.category.name}.`,
    );
    loadData();
  }

  async function handleDelete(txId: string) {
    const res = await fetch(`/api/transactions/${txId}`, { method: 'DELETE' });
    if (res.ok) {
      setTransactions((prev) => prev.filter((t) => t.id !== txId));
    }
  }

  async function handleAutoCategorize() {
    setStatusMsg('');
    const res = await fetch('/api/transactions/categorize', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setStatusMsg(`AI scanned ${data.scannedCount} uncategorized items and updated ${data.updatedCount}.`);
      loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Transactions</h1>
          <p className="text-sm text-slate-500">
            Add manually, upload CSV bank statements, and train auto-categorization
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoCategorize}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
          >
            <Sparkles className="h-4 w-4" />
            AI Re-categorize
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Import CSV'}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleCsvUpload} disabled={uploading} />
          </label>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Manual Entry Form */}
      <form
        onSubmit={handleAddTransaction}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Add Transaction Manually</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="date"
            required
            aria-label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Merchant / Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm lg:col-span-2"
          />
          <input
            type="number"
            required
            min="0.01"
            step="0.01"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            aria-label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </select>
          <select
            aria-label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Auto (AI)</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Add transaction'}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search merchant, description, notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        />
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm sm:w-52"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Category (edit to teach AI)</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading transactions...
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No transactions found. Add one above or import a CSV statement.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {tx.date.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{tx.merchant}</div>
                    <div className="text-xs text-slate-500">{tx.description}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: tx.category.color }}
                      />
                      <select
                        aria-label={`Category for ${tx.description}`}
                        value={tx.category.id}
                        onChange={(e) => handleCategoryChange(tx.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {tx.aiCategorized && (
                        <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          AI
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {tx.source}
                    </span>
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                      tx.type === 'INCOME' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'INCOME' ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(tx.id)}
                      aria-label={`Delete ${tx.description}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
