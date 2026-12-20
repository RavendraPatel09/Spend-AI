# SpendWise AI — Technical Stack & Architecture

## 1. Stack Selection & Justification

| Layer | Technology | Justification |
|---|---|---|
| **Frontend Framework** | Next.js 15 (App Router) + React 19 + TypeScript | Unified full-stack developer experience, Server Components, file-based routing, native API route handlers, and first-class Vercel deployment. |
| **Styling & UI** | TailwindCSS v4 + Lucide Icons + Recharts | Rapid, consistent responsive design system; lightweight charting for category donuts, monthly trends, and merchant bars; crisp accessible icons. |
| **Backend / API** | Next.js App Router Route Handlers (`src/app/api/**`) | Co-located with frontend, shared TypeScript types and Zod schemas, zero separate server deployment overhead. |
| **Database & ORM** | PostgreSQL + Prisma ORM | Relational integrity for users, transactions, categories, budgets, rules, alerts, and chat history; type-safe queries; straightforward migrations. |
| **Authentication** | NextAuth.js v4 (Credentials + Google OAuth) | Battle-tested Next.js auth with JWT sessions, easy Google OAuth integration, and bcrypt-hashed email/password credentials. |
| **Validation** | Zod | Runtime validation for all API payloads, CSV rows, and environment parsing. |
| **CSV Parsing** | PapaParse | Mature, RFC-4180 compliant CSV parser with header mapping and streaming-friendly error reporting. |
| **AI / LLM** | OpenAI API (`gpt-4o-mini`) + local deterministic fallback | Fast, low-cost structured JSON categorization and grounded RAG-style Q&A. Fallback ensures full app usability and deterministic testing without API keys. |
| **Testing** | Jest + React Testing Library + Playwright | Unit & integration tests for domain logic, API handlers, and UI components; Playwright for critical E2E user flows and responsive checks. |
| **Tooling & CI** | ESLint + Prettier + GitHub Actions | Automated lint, typecheck, and test execution on every push and pull request. |
| **Deployment** | Vercel + Supabase / Railway (PostgreSQL) | Zero-config Next.js hosting on Vercel paired with managed Postgres. |

## 2. High-Level Architecture

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts   # NextAuth handler
│   │   ├── auth/register/route.ts        # Email/password registration
│   │   ├── transactions/route.ts         # GET (filter/list), POST (manual)
│   │   ├── transactions/[id]/route.ts    # PATCH (edit + feedback rule), DELETE
│   │   ├── transactions/upload/route.ts  # POST CSV upload & batch import
│   │   ├── transactions/categorize/route.ts # POST batch AI re-categorization
│   │   ├── categories/route.ts           # GET categories for user
│   │   ├── dashboard/route.ts            # GET aggregated analytics
│   │   ├── budgets/route.ts              # GET/POST budgets with spent progress
│   │   ├── budgets/[id]/route.ts         # PATCH/DELETE budget
│   │   ├── alerts/route.ts               # GET alerts
│   │   ├── alerts/[id]/route.ts          # PATCH mark read / dismiss
│   │   └── chat/route.ts                 # GET history, POST RAG-style question
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                    # Responsive sidebar + mobile nav shell
│   │   ├── dashboard/page.tsx            # Analytics dashboard
│   │   ├── transactions/page.tsx         # List, manual entry, CSV upload, edit
│   │   ├── budgets/page.tsx              # Budget goals & progress bars
│   │   ├── alerts/page.tsx               # Smart alerts center
│   │   └── chat/page.tsx                 # AI financial coach chat
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                          # Landing page
├── components/                           # Reusable UI components
├── lib/
│   ├── auth.ts                           # NextAuth options & session helpers
│   ├── db.ts                             # Prisma client singleton
│   ├── validation.ts                     # Zod schemas & sanitizers
│   ├── csv-parser.ts                     # Bank CSV header detection & parsing
│   ├── categorizer.ts                    # Rule + OpenAI + keyword categorization
│   ├── analytics.ts                      # Dashboard aggregation helpers
│   ├── budgets.ts                        # Budget progress & threshold alert engine
│   ├── chat-rag.ts                       # Aggregated context builder + LLM/fallback
│   ├── constants.ts                      # Default categories & color palette
│   └── format.ts                         # Currency & date formatters
└── types/
    └── next-auth.d.ts                    # Session user.id typing
```

## 3. Data Model Summary (Prisma / PostgreSQL)
- **User**: `id`, `name`, `email`, `passwordHash?`, `image?`, `createdAt`, `updatedAt`.
- **Category**: `id`, `name`, `slug`, `color`, `icon`, `isDefault`, `userId?` (null for global defaults).
- **Transaction**: `id`, `userId`, `categoryId`, `date`, `description`, `merchant`, `amount` (Decimal), `type` (`EXPENSE` | `INCOME`), `notes?`, `source` (`MANUAL` | `CSV`), `aiCategorized`, `createdAt`, `updatedAt`. Indexed on `(userId, date)` and `(userId, categoryId)`.
- **CategoryRule**: `id`, `userId`, `categoryId`, `pattern` (normalized merchant/keyword), `createdAt`. Unique on `(userId, pattern)`.
- **Budget**: `id`, `userId`, `categoryId`, `month` (`YYYY-MM`), `limitAmount` (Decimal), `createdAt`, `updatedAt`. Unique on `(userId, categoryId, month)`.
- **Alert**: `id`, `userId`, `categoryId`, `budgetId`, `month` (`YYYY-MM`), `threshold` (`80` | `100`), `spentAmount`, `limitAmount`, `message`, `isRead`, `isDismissed`, `createdAt`. Unique on `(userId, categoryId, month, threshold)`.
- **ChatMessage**: `id`, `userId`, `role` (`USER` | `ASSISTANT`), `content`, `createdAt`. Indexed on `(userId, createdAt)`.
- **Account / Session / VerificationToken**: Standard NextAuth Prisma adapter tables for Google OAuth compatibility.

## 4. Security Decisions
- All API routes (except `/api/auth/**`) call `requireSession()` which verifies the NextAuth session and extracts `session.user.id`.
- Every database query includes `where: { userId }` to guarantee strict tenant isolation.
- Single-item mutations (`PATCH`/`DELETE`) verify record ownership before modifying.
- Passwords hashed with `bcryptjs` (cost factor 12).
- CSV imports cap file size at 5 MB and neutralize spreadsheet formula characters (`=`, `+`, `-`, `@`) on display strings when appropriate while preserving numeric amounts.
- Environment secrets are excluded via `.gitignore` and documented via `.env.example`.

## 5. Testing Strategy
- **Unit tests (`tests/unit/`)**: `csv-parser`, `categorizer` (rules, keyword fallback, mocked OpenAI), `analytics` aggregations, `budgets` & alert threshold engine, `chat-rag` context builder & local responder, `validation` schemas.
- **Integration / API tests (`tests/integration/`)**: Route handler tests with mocked Prisma and mocked NextAuth session verifying happy paths, validation errors, 401 unauthorized checks, and cross-user isolation (404/403).
- **Component tests (`tests/components/`)**: Key UI components such as budget progress cards, transaction forms, and alert lists rendered via React Testing Library.
- **E2E tests (`tests/e2e/`)**: Playwright tests verifying public landing page, auth flows, navigation, and responsive layouts across desktop and mobile viewports.

## 6. Assumptions & Adjustments
- **OpenAI fallback**: Since API keys may not be present in local/CI environments, both AI categorization and the AI chat assistant cleanly degrade to deterministic, grounded local implementations using the exact same interfaces.
- **JWT session strategy**: Selected so Credentials and Google OAuth work smoothly together without requiring DB session lookups on every request, while still storing users/accounts in PostgreSQL.
