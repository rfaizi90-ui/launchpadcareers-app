import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Single source of truth for premium access on the server.
 *
 * Mirrors the logic in src/hooks/use-premium.ts: reads the most recent
 * subscription row for the user (any environment) and treats it as active if
 * status is active/trialing/past_due with a future (or null) period end, or
 * canceled with a future period end (end-of-period access).
 */
export async function isPremium(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status,current_period_end")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!sub) return false;
  const notExpired = !sub.current_period_end || new Date(sub.current_period_end) > new Date();
  if ((sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") && notExpired) return true;
  if (sub.status === "canceled" && sub.current_period_end && new Date(sub.current_period_end) > new Date()) return true;
  return false;
}