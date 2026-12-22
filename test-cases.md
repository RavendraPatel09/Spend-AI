# SpendWise AI — Test Cases Matrix

| ID | Feature | Scenario | Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-AUTH-01 | Auth | Register new user with valid email/password | POST `/api/auth/register` with name, unique email, 8+ char password | Returns 201 with user profile (no passwordHash); user stored with bcrypt hash | High |
| TC-AUTH-02 | Auth | Reject duplicate email registration | Register an email that already exists | Returns 409 Conflict with clear error message | High |
| TC-AUTH-03 | Auth | Reject weak password or invalid email | POST `/api/auth/register` with bad email or short password | Returns 400 with Zod validation details | Medium |
| TC-AUTH-04 | Auth | Google OAuth provider configured | Inspect NextAuth config with Google provider env vars | Google provider enabled when credentials provided; login page renders sign-in option | Medium |
| TC-TX-01 | Transactions | Create manual expense transaction | POST `/api/transactions` with valid expense data | Returns 201; transaction persisted with `userId`, `source: MANUAL`, auto-categorized if category omitted | High |
| TC-TX-02 | Transactions | Reject invalid transaction input | POST `/api/transactions` with negative/zero amount or missing description | Returns 400 with validation error | High |
| TC-TX-03 | Transactions | Parse standard CSV bank statement | Pass CSV with `Date,Description,Amount` rows to `parseTransactionCsv` | Returns normalized transactions array with accurate numbers, dates, and inferred expense/income type | High |
| TC-TX-04 | Transactions | Parse CSV with split Debit/Credit columns | Pass CSV with `Date,Merchant,Debit,Credit` | Correctly converts debits to `EXPENSE` and credits to `INCOME` | High |
| TC-TX-05 | Transactions | Handle malformed CSV rows gracefully | Pass CSV containing invalid date and non-numeric amount rows | Valid rows imported; invalid rows reported with row numbers and reasons | High |
| TC-TX-06 | Transactions | Reject oversized CSV upload (>5 MB) | POST `/api/transactions/upload` with payload exceeding 5 MB | Returns 413 Payload Too Large | Medium |
| TC-TX-07 | Transactions | Update and delete own transaction | PATCH and DELETE `/api/transactions/[id]` as owner | Updates/deletes record and returns 200 | High |
| TC-AI-01 | AI Categorization | Categorize common merchants via fallback | Categorize "Whole Foods Market", "Uber", "Netflix", "Delta Air" without API key | Assigned Groceries, Transport, Entertainment, Travel respectively | High |
| TC-AI-02 | AI Categorization | Use OpenAI API response when configured | Mock OpenAI fetch returning valid category slug | Returns OpenAI-selected category and marks `aiCategorized: true` | High |
| TC-AI-03 | AI Categorization | User correction feedback loop | Recategorize "Blue Bottle Coffee" to Dining; categorize "Blue Bottle Coffee #12" next | `CategoryRule` saved; subsequent matching transaction auto-assigned Dining via rule priority | High |
| TC-AI-04 | AI Categorization | Graceful fallback on OpenAI failure | Mock OpenAI throwing network/500 error | Falls back to deterministic rule/keyword categorizer without failing request | High |
| TC-DASH-01 | Dashboard | Compute spend by category totals | Run `computeDashboardAnalytics` on mixed income/expense dataset | Returns accurate totals, percentages, and sorted category breakdown | High |
| TC-DASH-02 | Dashboard | Compute 6-month trend | Run analytics across transactions spanning 6 months | Returns chronological series of monthly spend and income | High |
| TC-DASH-03 | Dashboard | Compute top merchants ranking | Run analytics with repeated merchants | Returns top merchants sorted descending by total spend with counts | Medium |
| TC-DASH-04 | Dashboard | Dashboard renders KPI cards & empty state | Render dashboard components with zero and non-zero data | Displays formatted currency metrics or helpful empty state | Medium |
| TC-BUD-01 | Budgets | Create/update monthly category budget | POST `/api/budgets` with category, month, positive limitAmount | Returns 201/200 with persisted budget and live spent calculation | High |
| TC-BUD-02 | Budgets | Calculate budget progress status | Evaluate spent at 50%, 80%, 100%, 120% of limit | Returns status `ok`, `warning`, `exceeded`, `exceeded` with clamped bar percentage and exact raw % | High |
| TC-BUD-03 | Budgets | Reject invalid budget limit | POST `/api/budgets` with 0 or negative limit | Returns 400 validation error | Medium |
| TC-ALERT-01 | Smart Alerts | Trigger 80% warning alert | Add expense pushing category spend from 70% to 82% of budget | Creates single `WARNING` (threshold 80) alert | High |
| TC-ALERT-02 | Smart Alerts | Trigger 100% exceeded alert | Add expense pushing category spend to 105% of budget | Creates `EXCEEDED` (threshold 100) alert | High |
| TC-ALERT-03 | Smart Alerts | Deduplicate repeated threshold alerts | Re-evaluate alerts twice while still at 85% | Only one 80% alert exists for that user/category/month | High |
| TC-ALERT-04 | Smart Alerts | Mark alert as read/dismissed | PATCH `/api/alerts/[id]` with `{ isRead: true }` | Alert updated; unread count decremented | Medium |
| TC-CHAT-01 | AI Chat | Build aggregated RAG context (not raw dump) | Pass 500 transactions to `buildFinancialContext` | Produces compact summary with totals, category budgets, trends, top merchants, and <=10 relevant matches | High |
| TC-CHAT-02 | AI Chat | Answer natural-language spend question | POST `/api/chat` asking "How much did I spend on dining?" | Returns grounded answer citing exact aggregated dining total and persists both messages | High |
| TC-CHAT-03 | AI Chat | Reject empty chat prompt | POST `/api/chat` with whitespace-only message | Returns 400 validation error | Medium |
| TC-SEC-01 | Security | Block unauthenticated API access | Call `/api/transactions`, `/api/dashboard`, `/api/budgets`, `/api/alerts`, `/api/chat` without session | All return 401 Unauthorized | High |
| TC-SEC-02 | Security | Enforce cross-user data isolation | User B attempts PATCH/DELETE on User A's transaction, budget, or alert | Returns 404 Not Found; User A's data unchanged | High |
| TC-SEC-03 | Security | Sanitize CSV formula injection strings | Parse CSV containing `=cmd|'/C calc'!A0` in description | Neutralizes leading formula character before storage/display | High |
| TC-PERF-01 | Performance | Aggregate 1,000+ transactions quickly | Run `computeDashboardAnalytics` and `buildFinancialContext` on 1,500 transactions | Completes well under 500ms in-memory (supporting <2s total page load) | Medium |
| TC-RESP-01 | Responsiveness | Mobile viewport renders cleanly | Load landing & login pages at 375x812 in Playwright | Zero horizontal overflow; primary CTAs and nav accessible | Medium |
| TC-AUTH-05 | Auth (Frontend) | Login page inline Zod validation, visibility toggle & error states | Submit empty/invalid email or short password on `/login`; toggle password visibility; verify keyboard focus and responsive layout | Inline `role="alert"` errors appear without page reload; password toggles between masked/visible; loading states disable controls; clean 375px–1440px asymmetric layout | High |
| TC-FE-01 | Frontend UI | All 6 frontend screens render cleanly in warm ledger design system | Visit `/login`, `/signup`, `/dashboard`, `/transactions`, `/budgets`, `/chat` across 375px and 1440px | Zero console/type/lint errors; consistent Fraunces + DM Sans pairing and `#F6F3EE`/`#1B4332` palette; no horizontal overflow | High |
| TC-SEC-04 | Security | Auth rate limiting blocks brute-force attempts | Exceed 3 attempts within window on `checkRateLimit` | Excess requests blocked with `allowed: false` and positive `retryAfterSeconds`; resets after window | High |
| TC-SEC-05 | Security | CORS allowlist & HTTP security headers enforced | Send API OPTIONS preflight from disallowed vs. allowed origin; inspect response headers | Disallowed origin gets 403 without ACAO; allowed origin gets ACAO + Vary; `nosniff` and `DENY` headers set | Medium |
| TC-TX-08 | Transactions | CSV upload deduplication & idempotency | Re-upload same CSV or CSV containing duplicate rows (`date + amount + normalized merchant`) | Duplicate rows skipped cleanly without inserting duplicates; `duplicateCount` reported in response | High |
| TC-OBS-01 | Observability | Structured JSON logging & sensitive key redaction | Call `logger.info` with `password`/`apiKey` meta and `logRequest` for 429/500 responses | Emits valid JSON with `timestamp`, `level`, `event`, `requestId`; sensitive keys replaced with `[REDACTED]`; 4xx logs `warn`, 5xx logs `error` | Medium |
