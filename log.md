# SpendWise AI — Development Log

Format: `[DATE] | Change | Reason`

- [2026-12-21] | Created `PRD.md`, `tech-stack.md`, `test-cases.md`, `log.md`, and `prompt.md` | Completed Phase 1 (Planning) before scaffolding codebase.
- [2026-12-21] | Assumption: Use OpenAI `gpt-4o-mini` when `OPENAI_API_KEY` is configured, with a deterministic local fallback for both categorization and grounded RAG chat | Keeps the app fully runnable and testable in local/CI environments without requiring live API secrets.
- [2026-12-21] | Assumption: Use JWT session strategy in NextAuth alongside Prisma user records | Allows email/password Credentials and Google OAuth to coexist cleanly with straightforward session verification in API routes.
