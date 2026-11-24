CREATE SCHEMA IF NOT EXISTS private;
CREATE OR REPLACE FUNCTION private.provider_is_listed(_provider_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.services s WHERE s.provider_id = _provider_id AND s.status = 'published')
$$;
CREATE OR REPLACE FUNCTION private.owns_provider(_provider_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.providers p WHERE p.id = _provider_id AND p.user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION private.provider_is_listed(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.owns_provider(uuid) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.provider_is_listed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.owns_provider(uuid) TO authenticated;

DROP POLICY IF EXISTS "providers signed-in read" ON public.providers;
CREATE POLICY "providers listed or own read" ON public.providers FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR private.provider_is_listed(id) OR private.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "reviews authenticated read" ON public.reviews;
CREATE POLICY "reviews scoped read" ON public.reviews FOR SELECT TO authenticated
  USING (auth.uid() = reviewer_id OR private.owns_provider(provider_id) OR private.provider_is_listed(provider_id) OR private.has_role(auth.uid(), 'admin'::app_role));