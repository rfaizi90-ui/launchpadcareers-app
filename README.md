# Launch Pad Careers

PROMPT START

Build me a full-stack web app called JobMatch — an AI-powered job seeker platform. Use Next.js 14 (App Router), Tailwind CSS, TypeScript, Supabase (auth + database), and the Anthropic Claude API for all AI features. Deploy-ready on Vercel.

What this app does

JobMatch helps job seekers in three ways:

Job dashboard — users set up a profile (target job title, experience, location, salary, remote preference). The app fetches matching job listings from the Adzuna API, scores them for relevance using Claude, and shows them in a clean dashboard with a daily email digest via Resend.

AI resume tailoring — users paste their base resume, select a job listing, and get a tailored version back: rewritten bullet points, integrated JD keywords, adjusted summary. Claude does the rewriting. No fabrication — only restructures real experience.

AI application responses (premium) — users build a "career memory bank" of achievements and stories. When they hit an application question, Claude draws on their bank to write a tailored, human-sounding response (150–250 words, no AI-speak).

Pages to build

RouteDescription/Marketing landing page. Hero, three feature sections (one per layer), pricing section, CTA to sign up/signupEmail + password signup/loginLogin form/dashboard/onboarding3-step profile setup wizard (protected)/dashboard/jobsJob listings dashboard (protected)/dashboard/resumeResume manager + tailoring (protected)/dashboard/milestonesCareer memory bank (protected, premium)/dashboard/applyApplication response generator (protected, premium)/dashboard/settingsEdit profile + digest preferences/pricingTwo-tier pricing page

All /dashboard/* routes are protected — redirect to /login if unauthenticated.

Database schema (Supabase / Postgres)

sql

-- Profiles
create table profiles (
  id uuid references auth.users primary key,
  full_name text,
  target_titles text[],
  experience_years int,
  seniority text check (seniority in ('junior','mid','senior','lead','executive')),
  location_preference text,
  remote_preference text check (remote_preference in ('remote','hybrid','onsite','any')),
  salary_min int,
  salary_max int,
  currency text default 'USD',
  industries text[],
  skills text[],
  subscription_tier text default 'free' check (subscription_tier in ('free','premium')),
  digest_enabled boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Jobs cache
create table jobs (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  title text,
  company text,
  location text,
  description text,
  url text,
  salary_min int,
  salary_max int,
  is_remote boolean,
  source text,
  posted_at timestamptz,
  fetched_at timestamptz default now()
);

-- Saved jobs
create table saved_jobs (
  user_id uuid references profiles(id),
  job_id uuid references jobs(id),
  saved_at timestamptz default now(),
  primary key (user_id, job_id)
);

-- Resumes
create table resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  label text,
  content text,
  is_base boolean default false,
  created_at timestamptz default now()
);

-- Career milestones
create table milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  title text,
  situation text,
  action text,
  result text,
  skills_demonstrated text[],
  created_at timestamptz default now()
);

-- Digest log
create table digest_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  sent_at timestamptz default now(),
  job_ids uuid[]
);

Enable Row Level Security on all tables. Users can only read and write their own rows.

API routes to build

POST /api/jobs/fetch

Read current user's profile from Supabase

Call Adzuna API: https://api.adzuna.com/v1/api/jobs/{country}/search/1?app_id={}&app_key={}&what={target_title}&where={location}&results_per_page=20

Normalize results, deduplicate against existing jobs table, insert new ones

For each listing, call Claude to generate a relevance score (0–100) and one-sentence "why this fits" explanation against the user's profile

Return scored, sorted listings

Claude prompt for scoring:

You are a job relevance scorer. Given a user profile and a job listing, return a JSON object with:
- score: integer 0-100 (how well this role matches the user)
- reason: one sentence explaining the match (max 15 words, specific to this user's background)

User profile: {profile}
Job listing: {title} at {company} — {description_first_200_chars}

Return only valid JSON. No explanation.

POST /api/resume/tailor

Accepts: resume_content, job_description, user_profile

Calls Claude with this prompt:

You are an expert resume writer. Tailor the resume below for the job description provided.

Rules:
- Reorder and rewrite bullet points to surface the most relevant experience first
- Integrate keywords from the job description naturally into existing bullets
- Adjust the summary/headline to match the role's language and priorities
- NEVER fabricate experience, metrics, titles, or credentials
- Preserve the candidate's voice — do not make it sound AI-generated
- Keep all dates, company names, and credentials unchanged

Return a JSON object with:
- tailored_resume: the full rewritten resume as plain text
- changes: array of 3-5 strings describing what was changed and why
- gaps: array of strings listing any JD requirements not reflected in the resume (empty array if none)

Job description:
{job_description}

Base resume:
{resume_content}

Return only valid JSON.

POST /api/application/respond

Accepts: question, job_title, company_name, job_description, milestones

Calls Claude with this prompt:

You are an expert career coach and writer. Write a tailored application response for the question below.

Rules:
- Select the most relevant milestone(s) from the career bank provided
- Write 150-250 words of natural, human-sounding prose
- Do NOT use STAR headers (Situation, Action, Result) — write as flowing paragraphs
- Lead with the stakes or result, not the chronological setup
- Close with a specific connection to this role at this company
- Sound like a sharp, self-aware professional wrote this — not an AI
- Do not use filler phrases like "I am passionate about" or "leverage my skills"

Return a JSON object with:
- response: the drafted application response (plain text)
- milestone_used: title of the milestone this drew on
- angle: one sentence describing the strategic framing chosen
- alternative: one sentence suggesting a different milestone or angle if the user wants to regenerate

Application question: {question}
Role: {job_title} at {company_name}
Job description summary: {job_description_first_300_chars}

Career milestone bank:
{milestones_formatted}

Return only valid JSON.

POST /api/digest/send

Fetch top 5 highest-scored new jobs for each user (fetched in last 24h, not already in digest_log)

Render and send an HTML email via Resend

Log to digest_log

Trigger via Vercel Cron at 8am UTC daily (vercel.json cron config)

Key UI details

Job card (on /dashboard/jobs):

Company name + job title (bold)

Location + remote badge if applicable

Match score badge: green "High" (70+), amber "Medium" (40–69), gray "Low" (<40)

"Why this fits" one-liner in muted text

Posted date (relative: "2 days ago")

Three buttons: Save / Tailor Resume / Draft Response

Clicking "Tailor Resume" opens a modal with a resume selector and generate button

Clicking "Draft Response" opens a modal with a question input and generate button

Resume tailoring modal:

Dropdown to select base resume

"Generate" button with loading spinner

Split output: tailored resume (left, copyable) | what changed + gaps (right)

"Save this version" button (prompts for a label)

Application response modal:

Text area for the question

"Generate" button with loading spinner

Output with copy button

"Try a different angle" regenerates with a new framing

Locked with upgrade CTA for free tier users

Onboarding wizard (3 steps, progress bar at top):

Step 1: Full name, target job titles (tag input, multi), seniority level

Step 2: Location, remote preference, salary range (slider or min/max inputs), currency

Step 3: Industries (tag input), skills (tag input)

"Finish setup" saves to Supabase and redirects to /dashboard/jobs

Pricing page (two cards, side by side):

Free: job dashboard, email digest, 3 resume tailors/month

Premium ($19/month): unlimited resume tailoring + application responses + career memory bank + priority refresh

"Upgrade" button on premium card sets subscription_tier = premium in DB (Stripe integration stubbed with a comment)

Prompts file

Keep all Claude prompts in /lib/prompts.ts as exported constants so they are easy to iterate on without touching API route logic.

Environment variables

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
ADZUNA_APP_ID=
ADZUNA_APP_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=

Document all of these in .env.example with placeholder values and a one-line comment explaining where to get each key.

Code standards

TypeScript throughout, no any types where avoidable

All Claude API calls wrapped in try/catch with user-facing error states

All Supabase queries use the server client with RLS enforced

Loading skeletons on all data-fetching pages

Toast notifications for save, copy, generate, and error states

Empty states on all pages (no jobs yet, no resume saved, no milestones added)

Sidebar nav in dashboard layout: Jobs · Resume · Milestones · Apply · Settings

Mobile-responsive layout throughout

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://launchpadcareers-app.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/35914d02-0e1a-4e52-8d50-076951dc2242).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
