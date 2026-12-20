import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui';

const PREVIEW_ROWS = [
  { merchant: 'Whole Foods Market', category: 'Groceries', amount: '$142.85', badge: 'AI' },
  { merchant: 'Blue Bottle Coffee', category: 'Dining', amount: '$14.50', badge: 'Rule' },
  { merchant: 'PG&E Electric', category: 'Utilities', amount: '$118.40', badge: 'AI' },
];

export function MarketingHero() {
  return (
    <section className="mx-auto max-w-[1160px] px-5 pt-14 pb-20 sm:px-8 lg:pt-20 lg:pb-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16">
        {/* Left column: clear, product-specific value prop */}
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
            CSV-first personal finance
          </p>
          <h1 className="mt-4 font-display text-[40px] leading-[1.08] font-medium tracking-[-0.025em] text-ink sm:text-[52px]">
            Upload a statement. Ask where your money actually went.
          </h1>
          <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-ink-muted sm:text-[17px]">
            SpendWise categorizes your bank CSVs automatically, flags budgets at 80% and 100%, and
            answers plain-English questions over your own numbers — without asking for a bank
            login.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-pine px-6 text-sm font-medium text-[#FFFEFB] transition-colors hover:bg-pine-hover"
            >
              Get started free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-12 items-center justify-center rounded-lg px-4 text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              See how it works
            </a>
          </div>

          <p className="mt-6 border-t border-line pt-5 text-xs text-ink-subtle">
            Free while in beta · Zero bank credentials stored · Works with standard CSV exports
          </p>
        </div>

        {/* Right column: real ledger + grounded AI Coach product mockup */}
        <div
          aria-label="Preview of SpendWise AI ledger and financial coach"
          className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
                December 2026 Ledger
              </p>
              <p className="mt-0.5 font-sans text-xl font-medium tabular-nums text-ink">
                $2,547.74{' '}
                <span className="text-xs font-normal text-ink-muted">spent of $5,400.00</span>
              </p>
            </div>
            <Badge tone="warning">Dining 103%</Badge>
          </div>

          <div className="divide-y divide-line border-b border-line">
            {PREVIEW_ROWS.map((row) => (
              <div key={row.merchant} className="flex items-center justify-between py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{row.merchant}</p>
                  <p className="text-xs text-ink-muted">{row.category}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge tone={row.badge === 'Rule' ? 'success' : 'pine'}>{row.badge}</Badge>
                  <span className="font-medium tabular-nums text-ink">{row.amount}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Grounded AI Q&A snippet */}
          <div className="mt-5 space-y-2.5">
            <div className="flex justify-end">
              <p className="max-w-[85%] rounded-lg bg-pine px-3.5 py-2 text-xs leading-relaxed text-[#FFFEFB]">
                How much did I spend on dining this month?
              </p>
            </div>
            <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-ink">
              In December, you spent <strong className="tabular-nums">$134.25</strong> on Dining
              across 4 entries — <strong className="text-danger tabular-nums">$4.25 over</strong>{' '}
              your $130.00 monthly limit.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
