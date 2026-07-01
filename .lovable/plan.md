# Stripe Subscriptions Setup

Enable Lovable's built-in Stripe payments and wire up a single $19/month plan with a 3-day free trial.

## Setup steps

1. **Enable Stripe payments** via Lovable's built-in integration (US seller country, tied to your existing Lovable-managed Stripe account). Creates a test environment immediately; live payments after Stripe account claim.
2. **Tax handling:** Since this is a digital SaaS product and you're US-based, use Stripe's full compliance handling (`managed_payments`). Stripe handles tax compliance, fraud, disputes, and buyer support in ~80 countries for +3.5% per transaction. You can change this per checkout or turn it off later.
3. **Create the product** in Stripe:
   - Product: Launchpad Careers Membership
   - Price: $19.00 USD / month, recurring
   - Tax code: SaaS/digital services (matched to Stripe's tax code list)
4. **Add subscription table** in the database to track each user's subscription status, current period end, and Stripe IDs (with RLS: users read their own row; service role writes via webhook).
5. **Checkout flow:**
   - "Subscribe" button on the pricing page → server function creates a Stripe Checkout Session with `subscription_data.trial_period_days: 3` and `managed_payments.enabled: true`.
   - Success/cancel return routes.
6. **Webhook handler** at `/api/public/webhooks/stripe` — verifies Stripe signature and updates the subscription table on `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, and trial-ending events.
7. **Gate premium features** with a small `useSubscription()` hook that reads the user's subscription row and treats `trialing` and `active` as entitled.

## Not in scope (later)

- One-time payments between users and career coaches — deferred per your note.

## Confirm before I proceed

Ready to enable Stripe? Once you approve this plan I'll run the enable step first, then set up the product, database, checkout, and webhook.
