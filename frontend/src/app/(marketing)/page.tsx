import type { Metadata } from 'next';
import { MarketingNavbar } from '@/components/marketing/MarketingNavbar';
import { MarketingHero } from '@/components/marketing/MarketingHero';

export const metadata: Metadata = {
  title: 'SpendWise AI — Upload a statement. Know where your money went.',
  description:
    'A privacy-first personal finance ledger. Import bank CSVs, auto-categorize spending with AI that learns from your edits, track 80%/100% budget alerts, and ask plain-English questions.',
  openGraph: {
    title: 'SpendWise AI — Calm, Private Personal Finance',
    description:
      'Categorize CSV bank statements automatically, track category budgets, and ask questions over your own numbers without sharing a bank login.',
    type: 'website',
  },
};

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <MarketingNavbar />
      <main>
        <MarketingHero />
      </main>
    </div>
  );
}
