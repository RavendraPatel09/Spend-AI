# SpendWise AI — Production Readiness Review

**Date:** 2026-12-21  
**Status:** **NOT READY FOR PRODUCTION DEPLOY** (open items flagged below)

Per **Rule 0.5** and **Prompt 6**, this document honestly distinguishes between verified/hardened items and unresolved blockers. Do **not** deploy to production until the blockers listed in Section 2 are resolved or explicitly waived.

## 1. Audited & Hardened ✅
- **Secrets hygiene**: Only `.env.example` and `frontend/.env.example` exist in the repository; zero real API keys, tokens, or DB credentials detected; `.env*` gitignored in both root and `frontend/`.
- **Env var cross-check**: Scanned all `process.env.*` references across `src/` and `frontend/src/` and updated `.env.example` to include `ALLOWED_ORIGIN` and `NEXT_PUBLIC_API_URL`.
- **Auth & session hardening**: bcrypt cost factor 12; JWT `maxAge: 7d` and `updateAge: 24h` (`src/lib/auth.ts`); sliding-window rate limiting on `/api/auth/register` (5/15m per IP) and Credentials login (10/15m per email) via `src/lib/rate-limit.ts`.
- **CORS & HTTP security headers**: Allowlist-only CORS middleware (`src/middleware.ts`) + `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` in both `next.config.ts` and `frontend/next.config.ts`.
- **Cross-user data isolation**: Every API query scopes `where: { userId }`; OpenAI RAG prompts never mix user contexts; covered by `tests/integration/api-security.test.ts`.
- **Input validation & CSV safety**: Zod schemas on all API endpoints; 5 MB CSV upload limit; spreadsheet formula-injection neutralization (`sanitizeCsvText`).
- **Database indexing**: Prisma schema includes composite indexes on `Transaction(userId, date)`, `Transaction(userId, categoryId)`, `Budget(userId, month)`, `Alert(userId, isDismissed, createdAt)`, `ChatMessage(userId, createdAt)`, plus unique constraints preventing duplicate alerts and rules.
- **Health check & observability foundations**: Added `GET /api/health` (`src/app/api/health/route.ts`) and structured JSON logger (`src/lib/logger.ts`).
- **Frontend resilience & quality**: Added `frontend/src/app/error.tsx` and `frontend/src/app/global-error.tsx`. Verified `npm --prefix frontend run typecheck` (0 errors) and `npm --prefix frontend run lint` (0 warnings, 0 errors).

## 2. Open Blockers & Unverified Items (Do Not Ignore) ⚠️
1. **High-severity `npm audit` findings in `frontend/`** — `npm --prefix frontend audit --audit-level=high` reported **2 high** (and 1 moderate) advisories requiring **major version upgrades**:
   - `next` → `16.5.3` (via bundled `postcss <=8.5.22`)
   - `zod` → `4.6.7` (`GHSA-mrhx-c7xc-m3w5`)
2. **Root test suite & build not yet executed locally** — Root `npm install` was canceled after stalling without output in the earlier turn; Jest unit/integration tests, Playwright E2E, and root `next build` must be run on a clean clone before launch.
3. **Production infrastructure & credentials not provisioned** — No live PostgreSQL (`DATABASE_URL`), Vercel project, `NEXTAUTH_SECRET`, Google OAuth credentials, `OPENAI_API_KEY`, or Sentry DSN are configured in this environment.
4. **Live `prisma migrate deploy` not yet executed** — Requires a fresh PostgreSQL instance.
5. **Accessibility audit (axe/Lighthouse) not yet executed** — Requires running against a live production build.
6. **Multi-instance rate limiter** — `src/lib/rate-limit.ts` is in-memory; switch to Redis/Upstash if running multiple serverless/container instances.
7. **Architectural decision pending** — `tech-stack.md` still reflects the unified root `src/` Next.js layout; confirm whether to update it for the split `frontend/` app.

## 3. Known Limitations / Stretch Items (Post-MVP)
Per `PRD.md`, the following remain intentionally out of scope for MVP:
- Recurring transaction detection & subscription calendar
- Multi-currency conversion
- PDF statement OCR parsing
- Shared household budgets
- Email/push alert notifications
- Exportable monthly PDF reports
- Opt-in Plaid / Open Banking sync
