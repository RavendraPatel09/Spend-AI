import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Bot,
  FileSpreadsheet,
  PieChart,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';

const features = [
  {
    icon: FileSpreadsheet,
    title: 'Manual & CSV Import',
    desc: 'Add transactions in seconds or upload bank CSV statements with automatic header detection and validation.',
  },
  {
    icon: Sparkles,
    title: 'AI Auto-Categorization',
    desc: 'Smart categorization powered by OpenAI with a built-in feedback loop that remembers every correction you make.',
  },
  {
    icon: PieChart,
    title: 'Visual Analytics Dashboard',
    desc: 'Track spend by category, 6-month income vs. expense trends, and your top merchants at a glance.',
  },
  {
    icon: Target,
    title: 'Category Budget Goals',
    desc: 'Set monthly spending limits per category with clear, real-time progress visualization.',
  },
  {
    icon: BellRing,
    title: 'Smart 80% / 100% Alerts',
    desc: 'Receive timely, deduplicated in-app alerts before you cross your monthly budget limits.',
  },
  {
    icon: Bot,
    title: 'RAG-Style AI Coach',
    desc: 'Ask natural-language questions over aggregated summaries of your own data — never raw DB dumps.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-lg">SpendWise AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy-first personal finance coach
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Know where every dollar goes — without linking your bank login
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600">
              Upload your CSV statements, let AI categorize every transaction, stay ahead of budgets
              with smart 80%/100% alerts, and ask plain-English questions about your spending.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 sm:w-auto"
              >
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                Sign in to dashboard
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Everything you need to master monthly spending
            </h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-emerald-300 hover:bg-white hover:shadow-sm"
                  >
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
        SpendWise AI — Built with Next.js, PostgreSQL, Prisma, NextAuth &amp; OpenAI.
      </footer>
    </div>
  );
}
