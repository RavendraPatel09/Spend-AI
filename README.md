# SpendWise AI

**A privacy-first personal finance ledger and budget coach.** Upload bank CSV statements without sharing live bank logins, let AI categorize every transaction (and learn from your corrections), track monthly budgets with deduplicated 80% / 100% alerts, and ask plain-English questions over compact summaries of your own numbers.

> **Status:** All MVP features, the editorial `frontend/` UI (6 app screens + marketing Hero/Navbar), API security hardening, and pre-deploy docs are implemented. See [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md) for remaining pre-launch items (`npm audit` major bumps and live Postgres/hosting setup).

---

## Key Features

- **CSV-First & Manual Transaction Entry** — Flexible header detection (`Date`, `Description`/`Merchant`, `Amount` or split `Debit`/`Credit`), row-level validation, 5 MB upload cap, spreadsheet formula-injection sanitization, and idempotent deduplication (`date + amount + normalized merchant`) so re-uploading the same statement never duplicates rows.
- **AI Auto-Categorization with Feedback Loop** — Categorizes in priority order: (1) user-trained `CategoryRule`, (2) CSV hint, (3) OpenAI (`gpt-4o-mini`), (4) deterministic keyword fallback. Reassigning a transaction's category saves a merchant rule for future imports.
- **Monthly Analytics Dashboard** — KPI ledger strip (total spend, income, net savings, savings rate), spend by category breakdown, 6-month income vs. spend cash-flow chart, and top merchants ranking.
- **Category Budget Goals & Smart Alerts** — Create, edit, and delete monthly limits per category with accessible progress bars (`ok`, `warning` at 80%, `exceeded` at 100%+). Alerts are deduplicated per user/category/month/threshold.
- **RAG-Style AI Financial Coach** — Answers natural-language questions over a compact aggregated summary (totals, category spend vs. budgets, 6-month trends, top merchants, active alerts, and up to 10 relevant matches) — **never** dumping your entire raw transaction table into the prompt. Persists chat history per user.
- **Authentication & Strict Data Isolation** — Email/password registration and sign-in (`bcryptjs` cost 12, JWT sessions with 7-day expiry) plus optional Google OAuth via NextAuth. Every database query and mutation is scoped strictly by `userId`.
- **Security & Observability Hardening** — Sliding-window rate limiting on auth routes, allowlist-only CORS middleware, HTTP security headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), standardized API error helper (`{ error: { code, message } }`), structured JSON logger, `GET /api/health` endpoint, and frontend error boundaries.

---

## Repository Architecture

This repo currently contains **two runnable Next.js 15 surfaces** (see [tech-stack.md](./tech-stack.md) and [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md) for the consolidation note):

```text
├── PRD.md                    # Product Requirements Document & NFRs
├── tech-stack.md             # Stack decisions & Prisma data model summary
├── test-cases.md             # Test matrix (TC-AUTH, TC-TX, TC-AI, TC-DASH, TC-BUD, TC-ALERT, TC-CHAT, TC-SEC, TC-PERF, TC-RESP, TC-FE)
├── log.md                    # Chronological engineering & decision log
├── prompt.md                 # Feature-by-feature implementation & design log
├── DEPLOYMENT.md             # Step-by-step deploy & rollback guide
├── PRODUCTION-READINESS.md   # Honest pre-launch audit & open blockers
├── .env.example              # Backend/root env var template (placeholders only)
├── prisma/
│   ├── schema.prisma         # PostgreSQL schema (User, Account, Session, Category, Transaction, CategoryRule, Budget, Alert, ChatMessage)
│   └── seed.ts               # 12 default categories + demo account seed
├── src/                      # Root Next.js API routes & domain logic
│   ├── app/api/              # Auth, health, transactions, upload, categorize, dashboard, budgets, alerts, chat
│   ├── lib/                  # auth, db, validation, csv-parser, dedupe, categorizer, analytics, budgets, chat-rag, rate-limit, api-error, logger
│   └── middleware.ts         # Allowlist CORS middleware for /api/*
├── tests/                    # Jest unit, API integration/security, RTL component, and Playwright E2E tests
└── frontend/                 # Standalone editorial Next.js 15 frontend
    ├── .env.example          # NEXT_PUBLIC_API_URL template
    └── src/
        ├── app/(marketing)/  # Landing page (Navbar + Hero with live ledger/chat preview)
        ├── app/(auth)/       # Asymmetric Login & Signup pages
        ├── app/(app)/        # Overview Dashboard, Transactions/CSV, Budgets, AI Coach
        └── components/       # Shared UI primitives (Button, Input, Card, Badge) & shell
```

---

## Tech Stack & Design System

### Core Stack
| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router) + React 19 + TypeScript (strict) |
| **Styling & Motion** | TailwindCSS v4 + [Motion](https://github.com/motiondivision/motion) (`useReducedMotion`) |
| **Forms & Validation** | [React Hook Form](https://github.com/react-hook-form/react-hook-form) + [Zod](https://github.com/colinhacks/zod) |
| **Icons & Toasts** | [Lucide React](https://github.com/lucide-icons/lucide) + [Sonner](https://github.com/emilkowalski/sonner) |
| **Utilities** | [clsx](https://github.com/lukeed/clsx) + [tailwind-merge](https://github.com/dcastil/tailwind-merge) |
| **Backend & DB** | Next.js Route Handlers + PostgreSQL + Prisma ORM |
| **Auth** | NextAuth.js v4 (Credentials + Google OAuth, JWT strategy) |
| **CSV Parsing** | PapaParse (RFC-4180 compliant) |
| **AI / LLM** | OpenAI API (`gpt-4o-mini`) + deterministic local fallback |
| **Testing & CI** | Jest + React Testing Library + Playwright + GitHub Actions |

### Editorial Ledger Design System (`frontend/`)
- **Typography (`next/font/google`)**: **Fraunces** (headings) + **DM Sans** (body & `tabular-nums` figures)
- **Color Palette**: Warm Alabaster canvas (`#F6F3EE`), Soft Ivory surface (`#FFFEFB`), Warm Stone muted (`#ECE7DF`), Charcoal-Espresso ink (`#1C1917`), hairline borders (`#DED8CE`), **Deep Forest Pine** accent (`#1B4332`), Success (`#2D6A4F`), Warning (`#B45309`), Danger (`#9F1239`)
- **Layout**: Deliberate asymmetric splits, crisp hairline rules over heavy drop shadows, accessible focus rings, mobile-first responsiveness (`375px` to `1440px+`)

---

## Getting Started

### Option A: Run the `frontend/` App (Instant Preview)
```bash
npm --prefix frontend install
npm --prefix frontend run dev
```
Open **http://localhost:3000**:
- `/` — Marketing landing page (Navbar + Hero)
- `/login` — Sign in (Zod + Google OAuth)
- `/signup` — Create account
- `/dashboard` — Monthly Overview (alerts, KPI strip, 6-month trend, categories, top merchants)
- `/transactions` — Manual entry, CSV upload selector, inline AI rule edits
- `/budgets` — Category limits & 80% / 100% progress meters
- `/chat` — Grounded AI Financial Coach

### Option B: Run the Full-Stack Root App (with PostgreSQL)
1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL` and `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
3. **Apply schema & seed demo data**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
   Demo credentials created by `prisma/seed.ts`:
   - Email: `demo@spendwise.ai`
   - Password: `DemoPass123!`
4. **Start the server**
   ```bash
   npm run dev
   ```
   Verify DB connectivity at `http://localhost:3000/api/health`.

---

## Environment Variables (Names Only)

| Variable | Scope | Required | Description |
|---|---|---|---|
| `DATABASE_URL` | Root / API | Yes | PostgreSQL connection string |
| `NEXTAUTH_URL` | Root / API | Yes | Canonical backend/app origin |
| `NEXTAUTH_SECRET` | Root / API | Yes | Random signing secret for JWT sessions |
| `ALLOWED_ORIGIN` | Root / API | Optional | Comma-separated origins permitted by CORS middleware |
| `GOOGLE_CLIENT_ID` | Root / API | Optional | Enables Google OAuth sign-in |
| `GOOGLE_CLIENT_SECRET` | Root / API | Optional | Enables Google OAuth sign-in |
| `OPENAI_API_KEY` | Root / API | Optional | Enables OpenAI categorization & RAG chat (local fallback used when omitted) |
| `OPENAI_MODEL` | Root / API | Optional | Defaults to `gpt-4o-mini` |
| `NEXT_PUBLIC_API_URL` | `frontend/` | Optional | Backend API origin for split deployments |

---

## Testing & Verification

```bash
# Frontend checks (verified passing)
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run format:check

# Root full-stack checks & test suite
npm run typecheck
npm run lint
npm test                # Jest unit, integration/security & RTL component tests
npm run test:coverage
npm run build
npm run test:e2e        # Playwright E2E & mobile responsiveness
```

---

## Deployment

Full deployment instructions (Supabase/Railway PostgreSQL + Vercel), `prisma migrate deploy`, smoke-test checklist, and rollback steps are documented in [DEPLOYMENT.md](./DEPLOYMENT.md).

Before launching publicly, review all open items in [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md).

---

## Known Limitations & Future Work (Stretch)

- **Rate limiter**: `src/lib/rate-limit.ts` is in-memory; replace with Redis/Upstash for multi-instance production scaling.
- **Dependency audit**: `frontend/` has 2 high `npm audit` advisories tied to major upgrades (`next` 16 / `zod` 4) — intentionally not auto-forced without review.
- **Planned post-MVP features** (from [PRD.md](./PRD.md)): recurring transaction detection, multi-currency FX conversion, PDF statement OCR parsing, shared household budgets, email/push budget alerts, exportable monthly PDF reports, and opt-in Plaid/Open Banking integration.

---

## Documentation Index

- [PRD.md](./PRD.md) — Product scope, user stories, NFRs, and success metrics
- [tech-stack.md](./tech-stack.md) — Architecture and data model
- [test-cases.md](./test-cases.md) — Full test case matrix
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Deployment & rollback runbook
- [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md) — Pre-launch audit & blockers
- [log.md](./log.md) — Engineering decision log
- [prompt.md](./prompt.md) — Task/implementation log
