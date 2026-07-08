
-- 1) Reviews: restrict SELECT to authenticated users only.
DROP POLICY IF EXISTS "reviews public read" ON public.reviews;
CREATE POLICY "reviews authenticated read"
  ON public.reviews
  FOR SELECT
  TO authenticated
  USING (true);

-- 2) Jobs: revoke broad SELECT and grant column-level SELECT excluding
--    internal sourcing fields (external_id, source).
REVOKE SELECT ON public.jobs FROM anon;
REVOKE SELECT ON public.jobs FROM authenticated;
GRANT SELECT (
  id, title, company, location, description, url,
  salary_min, salary_max, is_remote, posted_at, fetched_at
) ON public.jobs TO authenticated;
