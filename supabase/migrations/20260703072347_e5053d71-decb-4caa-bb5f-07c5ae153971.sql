-- Fix: bookings_buyer_update_unrestricted_fields
-- There is no buyer UPDATE policy on bookings, but add a defense-in-depth
-- RESTRICTIVE policy to guarantee that if any future UPDATE policy is added,
-- buyers can never modify payment/identity fields. Trigger already exists
-- (prevent_buyer_payment_field_changes) to enforce column-level restrictions.
DROP POLICY IF EXISTS "bookings buyer no update" ON public.bookings;
CREATE POLICY "bookings buyer no update"
  ON public.bookings
  AS RESTRICTIVE
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() <> buyer_id
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = bookings.provider_id AND p.user_id = auth.uid())
  );

-- Fix: email_unsubscribe_tokens_token_exposure
-- Store SHA-256 hash of tokens at rest so a DB leak does not enable unsubscribe abuse.
-- Raw token still travels in the email URL; only the hash is persisted.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER TABLE public.email_unsubscribe_tokens
  ADD COLUMN IF NOT EXISTS token_hash text;

-- Backfill: hash existing plaintext tokens where not already hashed.
UPDATE public.email_unsubscribe_tokens
SET token_hash = encode(extensions.digest(token, 'sha256'), 'hex')
WHERE token_hash IS NULL;

ALTER TABLE public.email_unsubscribe_tokens
  ALTER COLUMN token_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS email_unsubscribe_tokens_token_hash_key
  ON public.email_unsubscribe_tokens (token_hash);

-- Drop the plaintext token column so raw tokens are no longer stored.
ALTER TABLE public.email_unsubscribe_tokens
  DROP COLUMN IF EXISTS token;
