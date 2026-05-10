
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  target_titles text[] default '{}',
  experience_years int,
  seniority text check (seniority in ('junior','mid','senior','lead','executive')),
  location_preference text,
  remote_preference text check (remote_preference in ('remote','hybrid','onsite','any')),
  salary_min int,
  salary_max int,
  currency text default 'USD',
  industries text[] default '{}',
  skills text[] default '{}',
  subscription_tier text default 'free' check (subscription_tier in ('free','premium')),
  digest_enabled boolean default true,
  onboarded boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Jobs cache (shared, readable by all authenticated users)
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  title text,
  company text,
  location text,
  description text,
  url text,
  salary_min int,
  salary_max int,
  is_remote boolean default false,
  source text,
  posted_at timestamptz,
  fetched_at timestamptz default now()
);
alter table public.jobs enable row level security;
create policy "auth can read jobs" on public.jobs for select to authenticated using (true);

-- Per-user job scores (so each user sees their own match score)
create table public.job_scores (
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  score int,
  reason text,
  created_at timestamptz default now(),
  primary key (user_id, job_id)
);
alter table public.job_scores enable row level security;
create policy "own scores select" on public.job_scores for select using (auth.uid() = user_id);
create policy "own scores insert" on public.job_scores for insert with check (auth.uid() = user_id);
create policy "own scores update" on public.job_scores for update using (auth.uid() = user_id);
create policy "own scores delete" on public.job_scores for delete using (auth.uid() = user_id);

-- Saved jobs
create table public.saved_jobs (
  user_id uuid references public.profiles(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete cascade,
  saved_at timestamptz default now(),
  primary key (user_id, job_id)
);
alter table public.saved_jobs enable row level security;
create policy "own saved select" on public.saved_jobs for select using (auth.uid() = user_id);
create policy "own saved insert" on public.saved_jobs for insert with check (auth.uid() = user_id);
create policy "own saved delete" on public.saved_jobs for delete using (auth.uid() = user_id);

-- Resumes
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  content text,
  is_base boolean default false,
  created_at timestamptz default now()
);
alter table public.resumes enable row level security;
create policy "own resumes all" on public.resumes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Career milestones
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  situation text,
  action text,
  result text,
  skills_demonstrated text[] default '{}',
  created_at timestamptz default now()
);
alter table public.milestones enable row level security;
create policy "own milestones all" on public.milestones for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Digest log
create table public.digest_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sent_at timestamptz default now(),
  job_ids uuid[] default '{}'
);
alter table public.digest_log enable row level security;
create policy "own digest select" on public.digest_log for select using (auth.uid() = user_id);
