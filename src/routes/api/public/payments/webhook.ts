import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import { captureServerEvent } from "@/lib/analytics/posthog.server";

let _supabase: ReturnType<typeof createClient<Database>> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient<Database>(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return _supabase;
}

/** Funnel events for PostHog. Never throws: analytics must not fail the webhook. */
async function trackSubscriptionFunnel(subscription: any, env: StripeEnv, previousStatus?: string) {
  const userId = subscription.metadata?.userId;
  if (!userId) return;
  const props = {
    environment: env,
    stripe_subscription_id: subscription.id,
    plan: subscription.items?.data?.[0]?.price?.lookup_key ?? null,
    value: (subscription.items?.data?.[0]?.price?.unit_amount ?? 0) / 100,
    currency: subscription.currency ?? "usd",
  };
  try {
    if (previousStatus === undefined) {
      // New subscription: trialing = trial started; active = paid straight away.
      if (subscription.status === "trialing") await captureServerEvent(userId, "trial_started", props);
      else if (subscription.status === "active") await captureServerEvent(userId, "subscription_paid", { ...props, first_payment: true });
    } else if (previousStatus === "trialing" && subscription.status === "active") {
      // Trial converted: Stripe charged the first month.
      await captureServerEvent(userId, "subscription_paid", { ...props, first_payment: true, from_trial: true });
    }
  } catch (e) {
    console.error("[analytics] subscription funnel event failed", e);
  }
}

async function handleSubscriptionCreated(subscription: any, env: StripeEnv) {
  const userId = subscription.metadata?.userId;
  if (!userId) {
    console.error("No userId in subscription metadata");
    return;
  }
  const item = subscription.items?.data?.[0];
  const priceId = item?.price?.lookup_key
    || item?.price?.metadata?.lovable_external_id
    || item?.price?.id;
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await getSupabase().from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      product_id: productId,
      price_id: priceId,
      status: subscription.status,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" }
  );

  await syncProfileTier(userId, subscription.status, periodEnd);
  await trackSubscriptionFunnel(subscription, env);
}

async function handleSubscriptionUpdated(subscription: any, env: StripeEnv, previousAttributes?: any) {
  const item = subscription.items?.data?.[0];
  const priceId = item?.price?.lookup_key
    || item?.price?.metadata?.lovable_external_id
    || item?.price?.id;
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await getSupabase()
    .from("subscriptions")
    .update({
      status: subscription.status,
      product_id: productId,
      price_id: priceId,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);

  const userId = subscription.metadata?.userId;
  if (userId) await syncProfileTier(userId, subscription.status, periodEnd);
  if (typeof previousAttributes?.status === "string") {
    await trackSubscriptionFunnel(subscription, env, previousAttributes.status);
  }
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  await getSupabase()
    .from("subscriptions")
    .update({
      status: "canceled",
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);

  const userId = subscription.metadata?.userId;
  if (userId) await syncProfileTier(userId, "canceled", null);
}

// Keeps the legacy profiles.subscription_tier column in sync. The app itself
// decides premium from the `subscriptions` table (usePremium / isPremium); this
// uses the exact same rules so the two can never disagree.
async function syncProfileTier(userId: string, status: string, periodEndUnix: number | null) {
  const notExpired = !periodEndUnix || periodEndUnix * 1000 > Date.now();
  const active = ((status === "active" || status === "trialing" || status === "past_due") && notExpired)
    || (status === "canceled" && !!periodEndUnix && periodEndUnix * 1000 > Date.now());
  await getSupabase()
    .from("profiles")
    .update({ subscription_tier: active ? "premium" : "free" })
    .eq("id", userId);
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);

  switch (event.type) {
    case "customer.subscription.created":
      await handleSubscriptionCreated(event.data.object, env);
      break;
    case "customer.subscription.updated":
      await handleSubscriptionUpdated(event.data.object, env, (event.data as any).previous_attributes);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    default:
      console.log("Unhandled event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          console.error("Webhook received with invalid or missing env query parameter:", rawEnv);
          return Response.json({ received: true, ignored: "invalid env" });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});