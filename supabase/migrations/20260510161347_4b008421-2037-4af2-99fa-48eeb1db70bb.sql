
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS resume_type text NOT NULL DEFAULT 'base',
  ADD COLUMN IF NOT EXISTS job_title text,
  ADD COLUMN IF NOT EXISTS company_name text;

ALTER TABLE public.resumes
  ADD CONSTRAINT resumes_type_check CHECK (resume_type IN ('base','tailored'));
