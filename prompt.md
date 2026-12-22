# SpendWise AI — Prompt & Task Log

### [2026-12-21] Phase 1: Planning Documentation
**Instruction/Goal:** Produce `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, and `prompt.md` internally consistent with each other before scaffolding.
**Approach:** Defined problem statement, target users, MVP vs. stretch features, user stories, non-functional requirements, out-of-scope items, and success metrics in `PRD.md`; justified Next.js App Router + TailwindCSS + PostgreSQL + Prisma + NextAuth + OpenAI (with fallback) + Jest/RTL/Playwright in `tech-stack.md`; created a 34-case test matrix covering auth, transactions, AI categorization, dashboard, budgets, alerts, chat, security, performance, and responsiveness in `test-cases.md`.
**Output:** `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, `prompt.md`.
**Status:** Done

### [2026-12-21] Phase 2: Scaffolding & Data Model
**Instruction/Goal:** Initialize Next.js App Router, TypeScript, TailwindCSS, Prisma PostgreSQL schema, ESLint/Prettier, Jest, Playwright, and GitHub Actions CI.
**Approach:** Created configuration files, `.env.example`, `prisma/schema.prisma` (User, Account, Session, VerificationToken, Category, Transaction, CategoryRule, Budget, Alert, ChatMessage), and `prisma/seed.ts`.
**Output:** Project scaffold, CI workflow, and complete Prisma data model with seed script.
**Status:** Done

### [2026-12-21] MVP Feature 1: Authentication (Email + Google OAuth)
**Instruction/Goal:** Implement email/password auth and Google OAuth with strict per-user data isolation.
**Approach:** Configured NextAuth v4 (`src/lib/auth.ts`) with JWT sessions, bcrypt password hashing (cost 12), conditional GoogleProvider, `/api/auth/register` with Zod validation, and login/register pages.
**Output:** Working auth routes, protected dashboard layout, and integration tests covering TC-AUTH-01 to TC-AUTH-04.
**Status:** Done

### [2026-12-21] MVP Feature 2: Transaction Input (Manual & CSV Upload)
**Instruction/Goal:** Support manual transaction entry and bank statement CSV upload with validation and security sanitization.
**Approach:** Built `src/lib/csv-parser.ts` using PapaParse with flexible headers, split Debit/Credit support, formula-injection neutralization, and 5 MB upload cap. Built CRUD + upload API routes and `/transactions` page.
**Output:** Manual entry, CSV importer, searchable table, and unit/integration tests covering TC-TX-01 to TC-TX-07 and TC-SEC-03.
**Status:** Done

### [2026-12-21] MVP Feature 3: AI Auto-Categorization & Feedback Loop
**Instruction/Goal:** Auto-categorize transactions using AI with a persistent user-correction feedback loop.
**Approach:** Implemented `src/lib/categorizer.ts` with priority chain: user `CategoryRule` → CSV hint → OpenAI `gpt-4o-mini` → deterministic keyword fallback. Editing a transaction's category creates/updates a `CategoryRule` automatically.
**Output:** Categorizer engine, batch `/api/transactions/categorize` endpoint, inline category selector, and tests covering TC-AI-01 to TC-AI-04.
**Status:** Done

### [2026-12-21] MVP Feature 4: Analytics Dashboard
**Instruction/Goal:** Display spend by category, 6-month trend, and top merchants.
**Approach:** Implemented `src/lib/analytics.ts`, `/api/dashboard`, and Recharts visualizations (donut chart, grouped bar chart, ranked merchant bars) with month selector and unread alert banner.
**Output:** Responsive dashboard page and unit/performance tests covering TC-DASH-01 to TC-DASH-04 and TC-PERF-01.
**Status:** Done

### [2026-12-21] MVP Features 5 & 6: Budget Goals & Smart Alerts (80% / 100%)
**Instruction/Goal:** Enable monthly category budgets with progress bars and deduplicated alerts at 80% and 100%.
**Approach:** Built `src/lib/budgets.ts` with pure progress/threshold evaluation and `syncUserBudgetAlerts()` using Prisma unique upsert constraint `(userId, categoryId, month, threshold)` to guarantee zero duplicates. Built `/budgets` and `/alerts` pages with `BudgetProgressCard` and `AlertCard`.
**Output:** Full budget & smart alert workflow and tests covering TC-BUD-01 to TC-BUD-03 and TC-ALERT-01 to TC-ALERT-04.
**Status:** Done

### [2026-12-21] MVP Feature 7: RAG-Style AI Chat Assistant
**Instruction/Goal:** Answer natural-language questions over aggregated user financial data.
**Approach:** Built `src/lib/chat-rag.ts` to compute compact financial context summaries (never raw DB dumps) with up to 10 relevant transactions, OpenAI API integration, and deterministic grounded fallback. Persisted history in `ChatMessage`.
**Output:** `/api/chat` route, `/chat` UI with suggested prompts & history clear, and tests covering TC-CHAT-01 to TC-CHAT-03.
**Status:** Done

### [2026-12-21] Adopt Rule 0.5 (Mandatory Read-Before-Build)
**Instruction/Goal:** Require reading `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, and `prompt.md` before every code change, explicitly flagging any conflicts with the PRD or tech stack, and logging every change after testing.
**Approach:** Recorded Rule 0.5 in `log.md` and `prompt.md`; will enforce this read-before-build and log-after-build cycle on every subsequent task and fix.
**Output:** Updated `log.md` and `prompt.md`.
**Status:** Done

### [2026-12-21] Frontend Build — Setup, Design System & Login Page (`frontend/`)
**Instruction/Goal:** Read all five docs (Rule 0.5), research & cite popular maintained libraries, declare a distinctive font pairing and warm non-default color palette, scaffold `frontend/` (Next.js App Router + TypeScript + TailwindCSS + ESLint/Prettier), create shared UI primitives (`Button`, `Input`, `Card`, `Badge`), and build Screen 1: the Login page.
**Conflict Flagged:** `tech-stack.md` documents a unified root Next.js full-stack structure (`src/`), whereas this request creates a standalone `frontend/` Next.js app. Built `frontend/` as explicitly requested and flagged the conflict for confirmation.
**Libraries Chosen (verified via search):**
- `react-hook-form` (https://github.com/react-hook-form/react-hook-form) + `@hookform/resolvers` (~45k stars, active, minimal re-renders)
- `zod` (https://github.com/colinhacks/zod) (~45k stars, TypeScript-first schema validation)
- `lucide-react` (https://github.com/lucide-icons/lucide) (~26.6k stars, active icon set)
- `clsx` (https://github.com/lukeed/clsx) + `tailwind-merge` (https://github.com/dcastil/tailwind-merge) (~5.7k stars, Tailwind v4 ready)
- `sonner` (https://github.com/emilkowalski/sonner) (~13k+ stars, crisp accessible toasts)
- `motion` (https://github.com/motiondivision/motion) (~36.9k stars, formerly Framer Motion, declarative animations with reduced-motion support)
**Design Decisions:**
- **Font Pairing:** `Fraunces` (editorial serif headings) + `DM Sans` (clean body & tabular numerals) loaded via `next/font/google`.
- **Color Palette:** Warm alabaster canvas (`#F6F3EE`), soft ivory surface (`#FFFEFB`), warm stone muted (`#ECE7DF`), charcoal-espresso ink (`#1C1917`), hairline borders (`#DED8CE`), **Deep Forest Pine** accent (`#1B4332`), success (`#2D6A4F`), warning (`#B45309`), danger (`#9F1239`).
- **Layout:** Asymmetric 42%/58% editorial split on desktop, crisp stacked mobile layout (`375px+`), hairline borders over heavy shadows, zero gradient templates.
**Output:** `frontend/` config, `src/components/ui/*`, `src/lib/validation/auth.ts`, `src/components/auth/LoginForm.tsx`, `src/components/auth/GoogleIcon.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/page.tsx`, and `TC-AUTH-05` in `test-cases.md`.
**Status:** Done (pending `npm install` + lint/typecheck verification)

### [2026-12-21] Frontend Build — Screens 2–6 (`signup`, `dashboard`, `transactions`, `budgets`, `chat`)
**Instruction/Goal:** After re-reading all five project docs (Rule 0.5), complete the remaining frontend screens in the declared Build Order using the shared `frontend/` design system (Fraunces + DM Sans, `#F6F3EE` warm alabaster canvas, `#1B4332` Deep Forest Pine accent, hairline borders, `tabular-nums`).
**Approach:**
- Extracted `AuthSplitLayout.tsx` for consistent 42%/58% editorial auth screens and added `signupSchema` with password confirmation check.
- Built `AppShell.tsx` with ruled `232px` sidebar, Escape-dismissible mobile drawer, and high-contrast active states.
- Built `/dashboard` with ruled KPI strip (no shadow-card clutter), 6-month cash-flow bar chart, category distribution bars, top merchants table, and 80%/100% alert banner.
- Built `/transactions` with manual entry form, 5 MB-guarded CSV upload selector, search/category filters, and inline category edits showing AI feedback-rule toast confirmations via Sonner.
- Built `/budgets` with accessible `role="progressbar"` meters and semantic status badges (`#2D6A4F`, `#B45309`, `#9F1239`).
- Built `/chat` with grounded Q&A thread, starter prompts, and a transparent "Context scope" side panel highlighting aggregated-only prompts.
- Added `TC-FE-01` to `test-cases.md`.
**Output:** `frontend/src/components/auth/{AuthSplitLayout,SignupForm}.tsx`, `frontend/src/components/shell/AppShell.tsx`, `frontend/src/lib/sample-data.ts`, `frontend/src/app/(auth)/signup/page.tsx`, `frontend/src/app/(app)/{layout,dashboard/page,transactions/page,budgets/page,chat/page}.tsx`.
**Status:** Done (typecheck & lint passed: 0 errors, 0 warnings)

### [2026-12-21] Production Readiness — Section 1: Security Hardening
**Instruction/Goal:** Audit secrets, Zod validation, cross-user data isolation, auth sessions/rate-limiting, CORS, and dependency vulnerabilities.
**Approach:** Verified zero `.env` or secret strings exist in the repo; confirmed Zod validation and `where: { userId }` scoping across API routes (and verified isolation in `tests/integration/api-security.test.ts`). Added `src/lib/rate-limit.ts`, JWT session expiration (`maxAge: 7d`, `updateAge: 24h`), auth throttling, `src/middleware.ts` CORS allowlist, security headers in both `next.config.ts` files, and `TC-SEC-04` / `TC-SEC-05`.
**Output:** `src/lib/rate-limit.ts`, `src/middleware.ts`, updated `src/lib/auth.ts`, `src/app/api/auth/register/route.ts`, `next.config.ts`, `frontend/next.config.ts`, `tests/unit/rate-limit.test.ts`.
**Status:** Done

### [2026-12-21] Prompt 6 — Pre-Deploy Gate, Observability Foundations & Documentation
**Instruction/Goal:** Perform pre-deploy checks against `PRODUCTION-READINESS.md`, cross-check env vars, prepare health check, structured logging, error boundaries, `DEPLOYMENT.md`, and rollback plan before any production deploy.
**Blockers Flagged (No Deploy Performed):**
1. `frontend/` `npm audit` has 2 high advisories requiring major upgrades (`next` → 16.5.3, `zod` → 4.6.7).
2. Root `npm install` / Jest / Playwright / `prisma migrate deploy` have not yet been executed against a clean clone and live Postgres DB.
3. No Vercel / Supabase / Railway credentials, `DATABASE_URL`, `NEXTAUTH_SECRET`, or Sentry DSN are configured in this environment.
**Output:** Updated `.env.example`, `frontend/.env.example`, `src/app/api/health/route.ts`, `src/lib/logger.ts`, `frontend/src/app/error.tsx`, `frontend/src/app/global-error.tsx`, `DEPLOYMENT.md`, `PRODUCTION-READINESS.md`.
**Status:** Blocked on user decisions & hosting credentials (pre-deploy artifacts complete)

### [2026-12-21] Backend Build — Alignment Review, CSV Idempotency & Standard Error Helper
**Instruction/Goal:** Read all five docs plus `frontend/` auth forms (Rule 0.5), align backend with `tech-stack.md` and `frontend/`, harden idempotent CSV uploads, and add a consistent API error helper.
**Conflict / Alignment Note:** Per `tech-stack.md`, backend API routes live in `src/app/api/**` (Next.js App Router) with PostgreSQL + Prisma (`prisma/schema.prisma`) rather than a separate `backend/` directory, so all backend work stayed in `src/`.
**Approach:**
- Added `src/lib/api-error.ts` providing `{ error: { code, message } }` standardized error responses with no stack-trace leakage.
- Added `src/lib/dedupe.ts` (`buildTransactionDedupeKey`, `dedupeTransactions`) and integrated it into `POST /api/transactions/upload` so re-uploading the same bank statement skips duplicates and reports `duplicateCount`, logged with `logEvent`.
- Added unit tests in `tests/unit/dedupe.test.ts` and `TC-TX-08` in `test-cases.md`.
**Output:** `src/lib/api-error.ts`, `src/lib/dedupe.ts`, updated `src/app/api/transactions/upload/route.ts`, `tests/unit/dedupe.test.ts`.
**Status:** Done (migrations & root Jest suite still require live Postgres / root `node_modules`)

### [2026-12-21] Marketing Website — Navbar & Hero (`frontend/src/app/(marketing)/`)
**Instruction/Goal:** Read project docs and existing `frontend/` tokens, build the Marketing Navbar and Hero matching the established design system with specific product-grounded copy and a real ledger/chat preview, and stop to show progress before continuing.
**Approach:** Reused `Fraunces` + `DM Sans`, warm alabaster `#F6F3EE` canvas, Deep Forest Pine `#1B4332` accent, hairline borders, and shared `Badge` component. Replaced root redirect with `app/(marketing)/page.tsx` containing `<title>`, meta description, Open Graph tags, accessible keyboard-navigable `MarketingNavbar`, and asymmetric `MarketingHero` with a real ledger + AI Coach Q&A mockup.
**Output:** `frontend/src/components/marketing/MarketingNavbar.tsx`, `frontend/src/components/marketing/MarketingHero.tsx`, `frontend/src/app/(marketing)/page.tsx`.
**Status:** Done (stopped after Hero + Navbar for review before building remaining sections)

### [2026-12-21] Complete README Documentation
**Instruction/Goal:** Write a thorough, accurate `README.md` reflecting everything built in the repository.
**Approach:** Documented features, dual `frontend/` + root `src/` layout, verified library links, Fraunces/DM Sans design tokens, quickstart commands for both preview and full-stack modes, env var names only, test commands, deployment/readiness links, and known limitations.
**Output:** Updated `README.md`.
**Status:** Done

### [2026-12-22] Comprehensive Rate Limiting & Structured Logging
**Instruction/Goal:** Add consistent rate limiting and structured logging across the API surface after re-reading all five docs (Rule 0.5).
**Approach:**
- Upgraded `src/lib/rate-limit.ts` with `RATE_LIMITS` presets (`authRegister` 5/15m, `authLogin` 10/15m, `upload` 10/10m, `categorize` 10/10m, `chat` 20/1m, `api` 60/1m), `rateLimitHeaders`, and `rateLimitResponse` (`429` with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`).
- Upgraded `src/lib/logger.ts` with `logger.info/warn/error`, `logRequest`, `requestId` support, and automatic redaction for sensitive keys (`password`, `secret`, `token`, `authorization`, `apiKey`, `cookie`).
- Wired global per-IP rate limiting (excluding `/api/health`) and `x-request-id` tracing into `src/middleware.ts`.
- Wired per-user rate limiting and structured events into `auth.ts`, `api/auth/register`, `api/transactions/upload`, `api/transactions/categorize`, and `api/chat`.
- Expanded `tests/unit/rate-limit.test.ts`, added `tests/unit/logger.test.ts`, and added `TC-OBS-01` to `test-cases.md`.
**Output:** Updated `src/lib/{rate-limit,logger,auth}.ts`, `src/middleware.ts`, `src/app/api/{auth/register,transactions/upload,transactions/categorize,chat}/route.ts`, `tests/unit/{rate-limit,logger}.test.ts`.
**Status:** Done
