CREATE OR REPLACE FUNCTION private.has_booked_provider(_provider_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.bookings b WHERE b.provider_id = _provider_id AND b.buyer_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION private.has_booked_provider(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_booked_provider(uuid) TO authenticated;
DROP POLICY IF EXISTS "providers listed or own read" ON public.providers;
CREATE POLICY "providers listed or own read" ON public.providers FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR private.provider_is_listed(id) OR private.has_booked_provider(id) OR private.has_role(auth.uid(), 'admin'::app_role));