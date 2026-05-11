ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text UNIQUE,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS current_position text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS linkedin_url text;

CREATE TABLE public.providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  headline text,
  years_experience integer,
  expertise text[] DEFAULT '{}'::text[],
  stripe_account_id text,
  onboarding_complete boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "providers public read" ON public.providers FOR SELECT USING (true);
CREATE POLICY "providers own write" ON public.providers FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  short_description text,
  description text,
  price_cents integer NOT NULL DEFAULT 0,
  duration_minutes integer NOT NULL DEFAULT 30,
  delivery_format text NOT NULL DEFAULT 'zoom',
  status text NOT NULL DEFAULT 'draft',
  tags text[] DEFAULT '{}'::text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "services public read published" ON public.services FOR SELECT
  USING (status = 'published' OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
CREATE POLICY "services owner write" ON public.services FOR ALL
  USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))
  WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
CREATE INDEX idx_services_provider ON public.services(provider_id);
CREATE INDEX idx_services_category_status ON public.services(category, status);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  stripe_payment_intent text,
  booking_status text NOT NULL DEFAULT 'confirmed',
  scheduled_at timestamptz,
  amount_cents integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bookings buyer read" ON public.bookings FOR SELECT
  USING (auth.uid() = buyer_id);
CREATE POLICY "bookings provider read" ON public.bookings FOR SELECT
  USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
CREATE POLICY "bookings buyer insert" ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "bookings buyer update" ON public.bookings FOR UPDATE
  USING (auth.uid() = buyer_id);
CREATE INDEX idx_bookings_buyer ON public.bookings(buyer_id);
CREATE INDEX idx_bookings_provider ON public.bookings(provider_id);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews public read" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "reviews reviewer insert" ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = reviewer_id AND booking_id IN (SELECT id FROM public.bookings WHERE buyer_id = auth.uid()));
CREATE POLICY "reviews reviewer update" ON public.reviews FOR UPDATE USING (auth.uid() = reviewer_id);
CREATE POLICY "reviews reviewer delete" ON public.reviews FOR DELETE USING (auth.uid() = reviewer_id);
CREATE INDEX idx_reviews_provider ON public.reviews(provider_id);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_providers_touch BEFORE UPDATE ON public.providers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_services_touch BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();