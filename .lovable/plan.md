## JobMatch — Build Plan

AI-powered job seeker platform built on the supported Lovable stack. Same features, schema, and prompts as the spec — adapted to TanStack Start, Lovable Cloud (Postgres + auth), Lovable AI Gateway (Claude/Gemini), Resend connector for digests, Adzuna via secret keys.

### 1. Backend infrastructure
- Enable Lovable Cloud (Supabase under the hood)
- Create schema: `profiles`, `jobs`, `saved_jobs`, `resumes`, `milestones`, `digest_log` with RLS (own-row read/write)
- Auto-create `profiles` row on signup via trigger
- Add secrets: `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`
- Connect Resend connector
- Schedule pg_cron daily 8am UTC → calls `/api/public/digest/send`

### 2. Design system (Confident Slate)
- Update `src/styles.css` with deep slate dark + electric blue accent, professional SaaS feel
- Inter for body, tighter heading scale, soft shadows, rounded-xl cards
- Custom button variants: `hero`, `premium`

### 3. Public pages
- `/` — marketing landing: hero, 3 feature sections (Jobs / Resume / Apply), pricing teaser, CTA
- `/pricing` — Free vs Premium ($19) cards
- `/login`, `/signup` — email + password (Lovable Cloud auth, autoConfirm)

### 4. Protected dashboard (`/_authenticated/dashboard/*`)
- Layout with sidebar nav: Jobs · Resume · Milestones · Apply · Settings
- `/dashboard/onboarding` — 3-step wizard (profile, location/salary, skills/industries)
- `/dashboard/jobs` — fetch button, job cards with score badges, Save/Tailor/Draft modals
- `/dashboard/resume` — resume CRUD + tailoring modal
- `/dashboard/milestones` — career bank CRUD (premium)
- `/dashboard/apply` — application response generator (premium)
- `/dashboard/settings` — edit profile + digest toggle

### 5. AI server functions (`src/lib/*.functions.ts`)
- `jobs.functions.ts` → `fetchJobs`: Adzuna call → dedupe → Claude scores each via AI Gateway
- `resume.functions.ts` → `tailorResume`: Claude rewrites with tool-call structured output
- `application.functions.ts` → `generateResponse`: Claude drafts response from milestones
- All prompts centralized in `src/lib/prompts.ts`
- Premium gating in handlers (check `subscription_tier`)

### 6. Server route
- `/api/public/digest/send` — auth via shared secret, fetches top jobs per opted-in user, sends via Resend, logs to `digest_log`

### 7. Polish
- Loading skeletons, toasts, empty states everywhere
- Mobile responsive
- Stripe stubbed: "Upgrade" button flips `subscription_tier` to premium with a `// TODO: Stripe` comment

### Technical notes
- Adzuna keys + Resend will be requested via secrets/connector flows after Cloud is up
- AI Gateway = `LOVABLE_API_KEY` (auto-provisioned), default model `google/gemini-3-flash-preview` (Claude isn't on the gateway; Gemini 3 Flash is the recommended default and handles the same prompts well)
- All protected routes gated via `_authenticated` layout with `beforeLoad` redirect
