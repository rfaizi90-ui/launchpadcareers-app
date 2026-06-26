
-- 1. Restrict providers.stripe_account_id from anon/authenticated
REVOKE SELECT (stripe_account_id) ON public.providers FROM anon;
REVOKE SELECT (stripe_account_id) ON public.providers FROM authenticated;

-- 2. Provider UPDATE policy on bookings (scoped)
CREATE POLICY "bookings provider update" ON public.bookings
  FOR UPDATE TO authenticated
  USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))
  WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- 3. Move has_role out of API-exposed schema
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Recreate dependent policies to reference private.has_role
DROP POLICY "admins read all roles" ON public.user_roles;
CREATE POLICY "admins read all roles" ON public.user_roles
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY "admins read all profiles" ON public.profiles;
CREATE POLICY "admins read all profiles" ON public.profiles
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY "admins read all bookings" ON public.bookings;
CREATE POLICY "admins read all bookings" ON public.bookings
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY "admins read all services" ON public.services;
CREATE POLICY "admins read all services" ON public.services
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY "admins read all milestones" ON public.milestones;
CREATE POLICY "admins read all milestones" ON public.milestones
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY "admins read all resumes" ON public.resumes;
CREATE POLICY "admins read all resumes" ON public.resumes
  FOR SELECT USING (private.has_role(auth.uid(), 'admin'::public.app_role));

-- Drop public has_role
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
