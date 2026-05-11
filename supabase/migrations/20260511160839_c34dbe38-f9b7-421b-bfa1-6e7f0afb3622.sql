-- 1. Add 'qa' to app_role enum (idempotent guard via DO block)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'qa'
      AND enumtypid = 'public.app_role'::regtype
  ) THEN
    ALTER TYPE public.app_role ADD VALUE 'qa';
  END IF;
END $$;

-- 2. providers: calendly_url
ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS calendly_url text;

-- 3. bookings: stripe + calendly fields
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS stripe_checkout_session_id text,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS calendly_booking_completed boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS bookings_stripe_session_idx
  ON public.bookings (stripe_checkout_session_id);