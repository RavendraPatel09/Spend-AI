# SpendWise AI — Deployment & Rollback Guide

## 1. Environment Variables (Names Only — Never Commit Values)

### Backend / Full-Stack Root App (`.env.example`)
| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (Supabase / Railway / Neon) |
| `NEXTAUTH_URL` | Yes | Canonical URL of the backend/app origin |
| `NEXTAUTH_SECRET` | Yes | Strong random secret (`openssl rand -base64 32`) |
| `ALLOWED_ORIGIN` | Optional | Comma-separated frontend origins allowed by CORS middleware |
| `GOOGLE_CLIENT_ID` | Optional | Enables Google OAuth sign-in |
| `GOOGLE_CLIENT_SECRET` | Optional | Enables Google OAuth sign-in |
| `OPENAI_API_KEY` | Optional | Enables OpenAI `gpt-4o-mini` categorization & RAG chat |
| `OPENAI_MODEL` | Optional | Defaults to `gpt-4o-mini` |

### Standalone Frontend (`frontend/.env.example`)
| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Optional | Backend API origin (leave blank for same-origin proxy) |

## 2. Database Setup (Supabase or Railway)
1. Provision a managed **PostgreSQL 15+** database on Supabase or Railway.
2. Copy the pooled connection string into your host's `DATABASE_URL` environment variable.
3. Generate the Prisma client and apply migrations cleanly:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Optionally seed the 12 default categories (and demo account for staging only):
   ```bash
   npm run db:seed
   ```

## 3. Deploy Backend / Full-Stack App (Vercel or Railway)
1. Connect the GitHub repository.
2. Set the build command to `npm run build` (`prisma generate && next build`).
3. Configure all required environment variables from Section 1.
4. Verify the health endpoint after deploy:
   ```bash
   curl -i https://<your-backend-domain>/api/health
   ```
   Expected: HTTP `200` with `{"status":"ok","database":"connected",...}`.

## 4. Deploy `frontend/` to Vercel
1. Create a Vercel project pointing **Root Directory** to `frontend`.
2. Framework preset: **Next.js**.
3. Set `NEXT_PUBLIC_API_URL` to your deployed backend URL.
4. Deploy and confirm `typecheck`, `lint`, and `next build` pass cleanly.
5. Add the deployed frontend origin to the backend's `ALLOWED_ORIGIN` env var so CORS allows authenticated requests.

## 5. Rollback Plan
- **Frontend / App Rollback (Vercel)**:
  1. Open Vercel Project → **Deployments**.
  2. Locate the last known healthy deployment.
  3. Click **⋯ → Promote to Production** (instant rollback with zero rebuild).
- **Database Rollback (Prisma / Postgres)**:
  1. Take a pre-migration snapshot/backup in Supabase or Railway before running destructive migrations.
  2. For additive schema changes, rolling back the app deployment alone is safe.
  3. For breaking schema changes, restore the pre-migration snapshot or apply a forward-fix migration via `prisma migrate deploy`.

## 6. Post-Launch Smoke Test Checklist
- [ ] `GET /api/health` returns `200 OK` with `database: "connected"`.
- [ ] Email signup → login → Google OAuth flow succeeds end-to-end.
- [ ] Upload a real CSV statement; verify categorization and dashboard totals update.
- [ ] Set a budget and trigger 80% and 100% alerts; verify zero duplicates.
- [ ] Ask the AI chat coach a spending question; verify answer matches aggregated totals.
- [ ] Verify mobile layout on a real 375px+ device.
