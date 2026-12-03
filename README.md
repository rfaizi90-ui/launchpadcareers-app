# Launchpad Careers

AI-powered job search assistant: job search, resume builder and tailoring,
a career "memory bank" of milestones, an application-response generator,
a salary estimator, a coaching marketplace and referrals (beta).

**Live app:** https://launchpadcareers-app.lovable.app
**Lovable project:** https://lovable.dev/projects/35914d02-0e1a-4e52-8d50-076951dc2242

## Stack

| Area | What it uses |
| --- | --- |
| Framework | TanStack Start (React 19, file-based routes in `src/routes`), Vite |
| Hosting | Cloudflare Workers (`wrangler.jsonc`) via Lovable |
| Database & auth | Supabase (Postgres + Row Level Security). Migrations in `supabase/migrations` and `drizzle/migrations` |
| AI | Lovable AI Gateway (Gemini) — `src/lib/ai.server.ts`, prompts in `src/lib/prompts.ts` |
| Jobs data | TheirStack API — `src/lib/jobs.functions.ts` |
| Payments | Stripe via Lovable's connector — `src/lib/payments.functions.ts`, webhook at `src/routes/api/public/payments/webhook.ts` |
| Email | Lovable email queue — templates in `src/lib/email-templates` |

## How things fit together

- **Server functions** live in `src/lib/*.functions.ts`. They run on the server
  and are called from the browser like normal async functions.
- **Sign-in state** in the browser comes from `src/lib/auth-store.ts`. Always use
  `authStore.ready()` / `authStore.user` instead of calling
  `supabase.auth.getSession()` directly — repeated `getSession()` calls fight over
  Supabase's auth lock and freeze the app.
- **`src/start.ts` must register only `attachAuthBearer`.** Do not add the
  generated `attachSupabaseAuth` back; it reintroduces the freezes.
- **Premium** is decided by the `subscriptions` table (written by the Stripe
  webhook): `usePremium()` in the browser, `isPremium()` on the server.
  `profiles.subscription_tier` is a legacy mirror kept in sync by the webhook.
- **Usage limits:** the free plan gets 3 tailored resumes per month
  (`ai_usage` table); the signed-out resume import is rate-limited per visitor
  (`guest_ai_usage` table).

## Server secrets

Set in Lovable Cloud (never commit these): `SUPABASE_SERVICE_ROLE_KEY`,
`LOVABLE_API_KEY`, `THEIRSTACK_API_KEY`, `STRIPE_SANDBOX_API_KEY`,
`STRIPE_LIVE_API_KEY`, `PAYMENTS_SANDBOX_WEBHOOK_SECRET`,
`PAYMENTS_LIVE_WEBHOOK_SECRET`. The `.env*` files in the repo hold only public
(publishable) keys.

## Working on it

Changes made in Lovable are committed to this repo, and pushes to `main` sync back
into Lovable. To run locally you need Node.js:

```sh
npm install
npm run dev
```
