DROP POLICY IF EXISTS "providers public read" ON public.providers;
REVOKE SELECT ON public.providers FROM anon;
CREATE POLICY "providers signed-in read" ON public.providers FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);