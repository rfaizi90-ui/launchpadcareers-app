-- QA fixes (2026-12-03)

-- 1. Users must not be able to change their own plan.
--    The "own profile update" policy lets a user update every column of their
--    profile, including subscription_tier. Only the Stripe webhook (service
--    role) may change it; for anyone else the old value is silently kept.
CREATE OR REPLACE FUNCTION public.protect_subscription_tier()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.subscription_tier := 'free';
  ELSIF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier THEN
    NEW.subscription_tier := OLD.subscription_tier;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_subscription_tier() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS profiles_protect_subscription_tier ON public.profiles;
CREATE TRIGGER profiles_protect_subscription_tier
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_subscription_tier();

-- 2. Usage log for metered AI features (free plan: 3 resume tailors / month).
--    Rows are written by server functions on the user's behalf. Users can read
--    their own usage but cannot delete it (so the limit can't be reset).
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_user_kind_created_idx ON public.ai_usage (user_id, kind, created_at DESC);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
CREATE POLICY "own usage read" ON public.ai_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own usage insert" ON public.ai_usage FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 3. Rate limit for the public (signed-out) resume import, which calls paid AI.
--    Only the server (service role) reads/writes it; no client policies.
--    Stores a SHA-256 hash of the visitor's IP, never the raw IP.
CREATE TABLE IF NOT EXISTS public.guest_ai_usage (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS guest_ai_usage_ip_created_idx ON public.guest_ai_usage (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS guest_ai_usage_created_idx ON public.guest_ai_usage (created_at DESC);
ALTER TABLE public.guest_ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guest_ai_usage FROM anon, authenticated;
GRANT ALL ON public.guest_ai_usage TO service_role;
