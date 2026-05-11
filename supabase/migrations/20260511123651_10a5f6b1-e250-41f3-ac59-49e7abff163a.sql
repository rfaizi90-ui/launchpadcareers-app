
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "admins read all roles" ON public.user_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Profiles: allow admins to read every profile (for admin dashboard stats)
CREATE POLICY "admins read all profiles" ON public.profiles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Bookings: allow admins to read all bookings
CREATE POLICY "admins read all bookings" ON public.bookings
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Services: allow admins to read all services
CREATE POLICY "admins read all services" ON public.services
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Milestones: admins can read all (counts only)
CREATE POLICY "admins read all milestones" ON public.milestones
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Resumes: admins can read all
CREATE POLICY "admins read all resumes" ON public.resumes
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Grant the bootstrap admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('e6290b4f-0069-4c73-b66e-1176dcae7711', 'admin')
ON CONFLICT DO NOTHING;
