'use client';

import * as React from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { INITIAL_BUDGETS, INITIAL_TRANSACTIONS, formatMoney } from '@/lib/sample-data';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const PROMPTS = [
  'How much did I spend on dining this month?',
  'Which categories are near or over budget?',
  'What is my net savings rate for December?',
];

function buildLocalReply(question: string): string {
  const q = question.toLowerCase();
  const expenses = INITIAL_TRANSACTIONS.filter((t) => t.type === 'EXPENSE');
  const income = INITIAL_TRANSACTIONS.filter((t) => t.type === 'INCOME').reduce(
    (s, t) => s + t.amount,
    0,
  );
  const spend = expenses.reduce((s, t) => s + t.amount, 0);

  if (q.includes('dining')) {
    const dining = expenses
      .filter((t) => t.category === 'Dining')
      .reduce((s, t) => s + t.amount, 0);
    return `In December, you spent ${formatMoney(dining)} on Dining across 4 transactions. That puts you at 103% of your $130.00 monthly limit ($4.25 over).`;
  }
  if (q.includes('budget') || q.includes('over') || q.includes('limit')) {
    const flagged = INITIAL_BUDGETS.filter((b) => b.spent / b.limit >= 0.8);
    return `Two categories crossed alert thresholds in December: ${flagged
      .map(
        (b) =>
          `${b.category} (${formatMoney(b.spent)} of ${formatMoney(b.limit)}, ${Math.round((b.spent / b.limit) * 100)}%)`,
      )
      .join(' and ')}.`;
  }
  if (q.includes('save') || q.includes('saving') || q.includes('income')) {
    const net = income - spend;
    const rate = Math.round((net / income) * 100);
    return `Your recorded income is ${formatMoney(income)} and total spend is ${formatMoney(spend)}, leaving ${formatMoney(net)} net savings (${rate}% savings rate).`;
  }
  return `In December, your total spend is ${formatMoney(spend)} against ${formatMoney(income)} in income. Housing is your largest category ($1,850.00), followed by Groceries ($407.45).`;
}

export default function ChatPage() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState('');

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', content: buildLocalReply(trimmed) },
    ]);
    setInput('');
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-line pb-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
          Grounded Assistant
        </p>
        <h1 className="mt-1 font-display text-[32px] leading-[1.12] font-medium tracking-[-0.02em] text-ink">
          Financial Coach
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
        <div className="flex min-h-[480px] flex-col rounded-xl border border-line bg-surface">
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center">
                <p className="font-display text-xl font-medium text-ink">
                  Ask a question about December’s ledger
                </p>
                <p className="mt-1.5 max-w-md text-sm text-ink-muted">
                  Answers are generated strictly from aggregated monthly summaries — your raw
                  transactions table is never sent wholesale to the model.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => submit(p)}
                      className="rounded-lg border border-line bg-canvas px-3 py-2 text-left text-xs font-medium text-ink hover:border-pine/40 hover:bg-pine-soft/60 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  <div
                    className={
                      m.role === 'user'
                        ? 'max-w-[82%] rounded-xl bg-pine px-4 py-2.5 text-sm leading-relaxed text-[#FFFEFB]'
                        : 'max-w-[82%] rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm leading-relaxed text-ink'
                    }
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="flex items-center gap-2 border-t border-line p-3"
          >
            <input
              type="text"
              aria-label="Ask the financial coach"
              placeholder="Ask about categories, budgets, or savings..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
            />
            <Button type="submit" size="md" disabled={!input.trim()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask
            </Button>
          </form>
        </div>

        {/* Aggregated context transparency panel */}
        <Card className="h-fit p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-pine" aria-hidden="true" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
              Context scope
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Only compact monthly summaries are included in prompts — never your full database dump.
          </p>
          <dl className="space-y-2.5 border-t border-line pt-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Month</dt>
              <dd className="font-medium text-ink">2026-12</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Categories summarized</dt>
              <dd className="font-medium tabular-nums text-ink">6</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Active budgets</dt>
              <dd className="font-medium tabular-nums text-ink">{INITIAL_BUDGETS.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Alert status</dt>
              <dd>
                <Badge tone="warning">2 active</Badge>
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
