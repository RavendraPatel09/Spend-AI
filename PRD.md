# SpendWise AI — Product Requirements Document (PRD)

## 1. Problem Statement
Most personal finance apps either require linking sensitive bank credentials through third-party aggregators or leave users drowning in raw spreadsheets with no actionable guidance. Individuals who want quick clarity on where their money goes need a lightweight, privacy-conscious tool where they can import bank statements (or enter transactions manually), automatically categorize spending, track category budgets with timely warnings, and ask plain-English questions about their own finances.

## 2. Target Users
- **Solo professionals & freelancers** who track monthly expenses across multiple cards/accounts and want quick visibility without complex accounting software.
- **Students & early-career earners** building budgeting habits who benefit from automated categorization and proactive alerts before overspending.
- **Privacy-conscious individuals** who prefer uploading CSV statements rather than sharing live bank logins.

## 3. MVP Feature List
1. **Authentication & Account Isolation**
   - Email/password sign-up and sign-in (salted bcrypt hashing, JWT session strategy).
   - Google OAuth sign-in via NextAuth.
   - Strict per-user data isolation: every query and mutation is scoped by the authenticated user's ID.
2. **Transaction Input (Manual & CSV Upload)**
   - Manual entry form for date, description/merchant, amount, type (`expense` | `income`), optional category, and notes.
   - CSV/bank statement upload with flexible header detection (`date`, `description`/`merchant`/`name`, `amount`, optional `debit`/`credit`, optional `category`), row-level validation, preview summary, and batch persistence.
   - Transaction listing with search, category filter, month filter, edit, and delete.
3. **AI Auto-Categorization with Feedback Loop**
   - Automatic category assignment during manual entry (when omitted), CSV import, and on-demand batch re-categorization.
   - Uses OpenAI API (`gpt-4o-mini`) when `OPENAI_API_KEY` is configured, with a deterministic keyword + merchant-rule fallback when unavailable or rate-limited.
   - User-correction feedback loop: whenever a user manually changes a transaction's category, a `CategoryRule` (merchant/keyword → category) is saved for that user so future imports auto-categorize consistently.
4. **Analytics Dashboard**
   - KPI summary cards: total spend, total income, net savings, transaction count (selected month).
   - Spend by category visualization (donut/bar chart via Recharts).
   - Monthly spending & income trend (6-month bar/area chart).
   - Top merchants breakdown (ranked horizontal bars / list with transaction count and total spend).
5. **Budget Goals per Category**
   - Create, edit, and delete monthly spending limits per category.
   - Progress visualization showing spent amount, limit, remaining budget, percentage consumed, and status (`ok`, `warning`, `exceeded`).
6. **Smart Alerts (80% & 100% Thresholds)**
   - Automatic threshold evaluation when transactions are created/imported/updated or budgets are changed.
   - Alerts generated at **80%** (`warning`) and **100%+** (`exceeded`) of a category's monthly budget.
   - Deduplication per user/category/month/threshold so repeated imports do not spam identical alerts.
   - In-app alert banner/list with unread badge and "mark as read" / "dismiss" actions.
7. **AI Chat Assistant over User Data (RAG-style Aggregation)**
   - Natural-language Q&A scoped strictly to the authenticated user's data.
   - Privacy & token efficiency: never dumps the entire raw transactions table into the prompt. Instead, computes a compact, structured financial context summary (totals, category spend vs. budget, monthly trends, top merchants, active alerts, and top matching transactions for query keywords).
   - Persists conversation history (`ChatMessage`) per user with ability to clear history.
   - Uses OpenAI API when configured; falls back to an intelligent local grounded responder using the exact same aggregated summary when `OPENAI_API_KEY` is missing.

## 4. Stretch Features (Post-MVP)
- Recurring transaction detection & subscription calendar.
- Multi-currency support with live FX conversion.
- PDF bank statement parsing via OCR/LLM extraction.
- Shared household budgets and role-based access.
- Email/push notifications for 80%/100% budget alerts.
- Exportable monthly financial health PDF reports.
- Plaid/Open Banking read-only integration (opt-in).

## 5. User Stories
- As a new user, I can register with email/password or Google OAuth so my financial data stays private.
- As a user, I can manually add an expense or income transaction in under 15 seconds.
- As a user, I can upload a bank CSV export and see invalid rows flagged before/during import.
- As a user, I can have uploaded transactions automatically categorized without manually tagging each one.
- As a user, when I recategorize "Blue Bottle Coffee" from "Other" to "Dining", future "Blue Bottle Coffee" imports are automatically tagged "Dining".
- As a user, I can open my dashboard and immediately see spend by category, 6-month trend, and top merchants.
- As a user, I can set a \$500 monthly budget for Groceries and see a progress bar reflecting real-time spend.
- As a user, I receive an in-app alert when my Groceries spend hits \$400 (80%) and another when it reaches \$500+ (100%).
- As a user, I can ask the AI assistant "How much did I spend on dining this month compared to last month?" and receive a grounded, accurate answer.

## 6. Non-Functional Requirements
- **Security & Privacy**: Password hashing via bcrypt; strict session verification on all protected API routes; zero cross-user data leakage; Zod input validation on all endpoints; CSV upload size limit (5 MB) and formula-injection sanitization; no secrets committed to git.
- **Performance**: Dashboard API aggregation executes efficiently and targets < 2s page load with 1,000+ transactions per user using indexed queries (`userId`, `date`, `categoryId`).
- **Reliability**: Graceful degradation when OpenAI API is unavailable or unconfigured (deterministic categorization & grounded local chat fallback).
- **Responsiveness & Accessibility**: Mobile-first layout supporting 375px through 1440px+ viewports; semantic HTML, labeled inputs, accessible contrast ratios, keyboard navigation.
- **Maintainability**: TypeScript strict mode, ESLint + Prettier formatting, CI running lint/typecheck/tests on push, clear separation of domain logic in `src/lib/`.

## 7. Out of Scope (MVP)
- Live bank account linking (Plaid, Yodlee, Finicity).
- Tax filing or investment portfolio tracking.
- Bill pay, money transfers, or payment processing.
- Native iOS/Android mobile apps.
- Real-time stock/crypto market feeds.

## 8. Success Metrics
- **Categorization accuracy**: >= 85% accuracy on common consumer merchant descriptions on first pass; >= 95% after user correction rules.
- **Upload reliability**: 100% of valid standard CSV rows parsed without error; clear error reporting for malformed rows.
- **Budget alert precision**: Exact triggering at 80% and 100% thresholds with zero duplicate alerts per month/threshold.
- **Data isolation**: 0 cross-user data leaks verified by automated security tests.
- **Test coverage**: 100% of planned test cases in `test-cases.md` mapped to automated tests passing in CI.
- **Dashboard latency**: < 2.0s initial load / API response under realistic seed volume (1,000+ transactions).
