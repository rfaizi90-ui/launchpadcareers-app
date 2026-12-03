-- QA fixes: plan-field protection + usage limits

-- 1. Users can't change their own plan; only the Stripe webhook (service role) can.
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
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_user_kind_created_idx ON public.ai_usage (user_id, kind, created_at DESC);
GRANT SELECT, INSERT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own usage read" ON public.ai_usage;
CREATE POLICY "own usage read" ON public.ai_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own usage insert" ON public.ai_usage;
CREATE POLICY "own usage insert" ON public.ai_usage FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 3. Rate limit for the signed-out resume import (server-only table, stores hashed IPs).
CREATE TABLE IF NOT EXISTS public.guest_ai_usage (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS guest_ai_usage_ip_created_idx ON public.guest_ai_usage (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS guest_ai_usage_created_idx ON public.guest_ai_usage (created_at DESC);
REVOKE ALL ON public.guest_ai_usage FROM anon, authenticated;
GRANT ALL ON public.guest_ai_usage TO service_role;
ALTER TABLE public.guest_ai_usage ENABLE ROW LEVEL SECURITY;