CREATE TABLE public.referral_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  company_name text NOT NULL,
  company_website text,
  fee_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  currency text NOT NULL DEFAULT 'USD',
  description text NOT NULL,
  eligible_roles text[] NOT NULL DEFAULT '{}',
  requirements text,
  connection_type text NOT NULL DEFAULT 'current_employee',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX referral_listings_one_active_per_company ON public.referral_listings (user_id, lower(company_name)) WHERE is_active;
CREATE INDEX referral_listings_company_idx ON public.referral_listings (lower(company_name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_listings TO authenticated;
GRANT ALL ON public.referral_listings TO service_role;
ALTER TABLE public.referral_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read active or own listings" ON public.referral_listings FOR SELECT TO authenticated USING (is_active OR auth.uid() = user_id);
CREATE POLICY "insert own listings" ON public.referral_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own listings" ON public.referral_listings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own listings" ON public.referral_listings FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER referral_listings_touch BEFORE UPDATE ON public.referral_listings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.referral_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.referral_listings(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL,
  referrer_id uuid NOT NULL,
  target_job_title text NOT NULL,
  job_posting_url text,
  message text NOT NULL,
  additional_context text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_id <> referrer_id)
);
CREATE UNIQUE INDEX referral_requests_no_dupe ON public.referral_requests (requester_id, listing_id, coalesce(job_posting_url, '')) WHERE status IN ('pending','accepted');
GRANT SELECT, INSERT, UPDATE ON public.referral_requests TO authenticated;
GRANT ALL ON public.referral_requests TO service_role;
ALTER TABLE public.referral_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parties read requests" ON public.referral_requests FOR SELECT TO authenticated USING (auth.uid() = requester_id OR auth.uid() = referrer_id);
CREATE POLICY "requester inserts" ON public.referral_requests FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = requester_id AND status = 'pending'
  AND EXISTS (SELECT 1 FROM public.referral_listings l WHERE l.id = listing_id AND l.user_id = referrer_id AND l.is_active AND l.user_id <> auth.uid())
);
CREATE POLICY "parties update requests" ON public.referral_requests FOR UPDATE TO authenticated USING (auth.uid() = requester_id OR auth.uid() = referrer_id) WITH CHECK (auth.uid() = requester_id OR auth.uid() = referrer_id);
CREATE TRIGGER referral_requests_touch BEFORE UPDATE ON public.referral_requests FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.guard_referral_request_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.listing_id <> OLD.listing_id OR NEW.requester_id <> OLD.requester_id OR NEW.referrer_id <> OLD.referrer_id
     OR NEW.target_job_title <> OLD.target_job_title OR NEW.message <> OLD.message
     OR NEW.job_posting_url IS DISTINCT FROM OLD.job_posting_url OR NEW.additional_context IS DISTINCT FROM OLD.additional_context THEN
    RAISE EXCEPTION 'Only status can be changed';
  END IF;
  IF NEW.status <> OLD.status THEN
    IF auth.uid() = OLD.requester_id AND NOT (OLD.status = 'pending' AND NEW.status = 'cancelled') THEN
      RAISE EXCEPTION 'Requesters can only cancel pending requests';
    END IF;
    IF auth.uid() = OLD.referrer_id AND NOT (
      (OLD.status = 'pending' AND NEW.status IN ('accepted','declined')) OR (OLD.status = 'accepted' AND NEW.status = 'completed')
    ) THEN
      RAISE EXCEPTION 'Invalid status change';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER referral_requests_guard BEFORE UPDATE ON public.referral_requests FOR EACH ROW EXECUTE FUNCTION public.guard_referral_request_update();

CREATE OR REPLACE FUNCTION public.get_public_profiles(_ids uuid[])
RETURNS TABLE (id uuid, full_name text, avatar_url text, company text, current_position text, bio text, linkedin_url text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.full_name, p.avatar_url, p.company, p.current_position, p.bio, p.linkedin_url, p.created_at
  FROM public.profiles p WHERE p.id = ANY(_ids) AND auth.uid() IS NOT NULL
$$;
REVOKE EXECUTE ON FUNCTION public.get_public_profiles(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_profiles(uuid[]) TO authenticated;