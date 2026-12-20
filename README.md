# SpendWise AI

An AI-powered personal finance and budget coach built with **Next.js (App Router)**, **TypeScript**, **TailwindCSS**, **PostgreSQL + Prisma**, **NextAuth.js**, and **OpenAI** (with deterministic local fallbacks when no API key is configured).

## Features

- **Authentication & Data Isolation**: Email/password registration & sign-in (bcrypt cost factor 12) + Google OAuth via NextAuth. Every API query and mutation is strictly scoped by the authenticated user's ID.
- **Manual Entry & CSV Import**: Add transactions manually or upload bank statement CSV exports with automatic header detection (`Date`, `Description`/`Merchant`, `Amount` or split `Debit`/`Credit`), row-level validation, formula-injection sanitization, and 5 MB size protection.
- **AI Auto-Categorization with Feedback Loop**: Automatically assigns categories using priority order: (1) user-trained `CategoryRule`, (2) CSV hint, (3) OpenAI (`gpt-4o-mini`), (4) deterministic keyword rules. Changing a transaction's category saves a rule so future matching imports are categorized automatically.
- **Analytics Dashboard**: Monthly KPI cards (total spend, total income, net savings, savings rate), Spend by Category donut chart, 6-month Income vs. Spend trend bar chart, and Top Merchants ranking.
- **Budget Goals**: Create, update, and delete monthly category budgets with accessible progress bars and status badges (`ok`, `warning`, `exceeded`).
- **Smart Alerts (80% & 100%)**: Automatically triggers deduplicated in-app alerts when spending reaches 80% or 100%+ of a monthly budget. Supports mark-as-read and dismiss actions.
- **RAG-Style AI Financial Coach**: Answers natural-language questions over a compact aggregated summary (totals, category spend vs. budgets, 6-month trend, top merchants, active alerts, and up to 10 relevant transactions) rather than dumping the raw database table. Persists conversation history per user.

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, TailwindCSS v4, Recharts, Lucide Icons
- **Backend**: Next.js Route Handlers (`src/app/api/**`), Zod validation, PapaParse
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js v4 (Credentials + Google OAuth, JWT sessions)
- **AI**: OpenAI API (`gpt-4o-mini`) + built-in deterministic fallback
- **Testing**: Jest, React Testing Library, Playwright
- **CI**: GitHub Actions (`.github/workflows/ci.yml`)

## Project Structure

```text
├── PRD.md                    # Product Requirements Document
├── tech-stack.md             # Stack decisions & architecture
├── test-cases.md             # Full test case matrix (TC-*)
├── log.md                    # Chronological engineering log
├── prompt.md                 # Feature/task implementation log
├── prisma/
│   ├── schema.prisma         # PostgreSQL data model
│   └── seed.ts               # Default categories + demo user seed
├── src/
│   ├── app/                  # App Router pages & API route handlers
│   ├── components/           # Shared UI shell & reusable cards
│   ├── lib/                  # Domain logic (csv, categorizer, analytics, budgets, chat-rag)
│   └── types/                # NextAuth session typing
└── tests/
    ├── unit/                 # Domain & validation unit tests
    ├── integration/          # API route & security isolation tests
    ├── components/           # React Testing Library UI tests
    └── e2e/                  # Playwright E2E & responsiveness tests
```

## Getting Started (Local Setup)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to a running PostgreSQL instance and `NEXTAUTH_SECRET` to a strong random string (`openssl rand -base64 32`).
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are optional (enables Google OAuth button).
   - `OPENAI_API_KEY` is optional (when omitted, SpendWise uses deterministic local categorization and grounded Q&A).

3. **Run Prisma migrations & seed**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
   The seed script creates the 12 default categories and a demo account:
   - Email: `demo@spendwise.ai`
   - Password: `DemoPass123!`

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## How to Run Tests

```bash
# Unit, integration & component tests (Jest + React Testing Library)
npm test

# With coverage report
npm run test:coverage

# Type checking & linting
npm run typecheck
npm run lint

# Playwright E2E tests (requires a running production build)
npm run build
npx playwright install chromium
npm run test:e2e
```

## Screenshots / Preview

- Landing Page — clean responsive hero & feature grid (`/`)
- Dashboard — KPI cards, category donut chart, 6-month trend & top merchants (`/dashboard`)
- Transactions — manual entry, CSV uploader & inline AI category editor (`/transactions`)
- Budgets & Alerts — category progress bars and 80%/100% warnings (`/budgets`, `/alerts`)
- AI Coach — grounded chat over aggregated spending summaries (`/chat`)

## Stretch / Future Work

- Recurring transaction & subscription detection
- PDF bank statement OCR parsing
- Multi-currency conversion
- Email/push notifications for budget alerts
- Exportable monthly financial health PDF reports
- Opt-in read-only bank aggregation (Plaid)
