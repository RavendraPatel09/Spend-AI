# SpendWise AI — Development Log

Format: `[DATE] | Change | Reason`

- [2026-12-21] | Created `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, and `prompt.md` | Completed Phase 1 (Planning) before scaffolding codebase.
- [2026-12-21] | Assumption: Use OpenAI `gpt-4o-mini` when `OPENAI_API_KEY` is configured, with a deterministic local fallback for both categorization and grounded RAG chat | Keeps the app fully runnable and testable in local/CI environments without requiring live API secrets.
- [2026-12-21] | Assumption: Use JWT session strategy in NextAuth alongside Prisma user records | Allows email/password Credentials and Google OAuth to coexist cleanly with straightforward session verification in API routes.
- [2026-12-21] | Scaffolded Next.js 15, TypeScript, TailwindCSS v4, ESLint, Prettier, Jest, Playwright, GitHub Actions CI, `.env.example`, and `prisma/schema.prisma` | Completed Phase 2 (Scaffolding).
- [2026-12-21] | Implemented NextAuth (Credentials + optional Google OAuth), `/api/auth/register`, login/register UI, and protected dashboard layout | Completed MVP Feature 1 (Auth).
- [2026-12-21] | Implemented `src/lib/csv-parser.ts` (flexible headers, split Debit/Credit, formula-injection sanitization) and transaction CRUD + upload API routes and UI | Completed MVP Feature 2 (Transactions & CSV Upload).
- [2026-12-21] | Implemented `src/lib/categorizer.ts` (user rule priority → CSV hint → OpenAI → keyword fallback) and feedback-loop rule saving on `PATCH /api/transactions/[id]` | Completed MVP Feature 3 (AI Auto-Categorization).
- [2026-12-21] | Implemented `src/lib/analytics.ts`, `/api/dashboard`, and Recharts dashboard UI (spend by category, 6-month trend, top merchants) | Completed MVP Feature 4 (Dashboard).
- [2026-12-21] | Implemented `src/lib/budgets.ts`, `/api/budgets`, `/api/alerts`, and reusable `BudgetProgressCard`/`AlertCard` components with deduplicated 80%/100% threshold evaluation | Completed MVP Features 5 & 6 (Budgets & Smart Alerts).
- [2026-12-21] | Implemented `src/lib/chat-rag.ts`, `/api/chat`, and chat UI using compact aggregated context (never raw DB dump) with persistent history | Completed MVP Feature 7 (AI Chat Assistant).
- [2026-12-21] | Wrote unit, integration/security, component, and Playwright E2E test suites mapped to `test-cases.md` plus `README.md` | Completed Phase 4 & 5 code artifacts; running verification suite next.
- [2026-12-21] | Adopted Rule 0.5 (Mandatory Read-Before-Build): read `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, and `prompt.md` before writing or changing any code, stop and flag any PRD/tech-stack conflicts explicitly, and log every change afterward | User requirement for all current and future tasks.
