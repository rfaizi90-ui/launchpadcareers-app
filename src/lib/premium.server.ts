import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { hasPremiumAccess } from "./premium";

/**
 * Single source of truth for premium access on the server.
 *
 * Same rule as src/hooks/use-premium.ts (both use src/lib/premium.ts): admins
 * always have premium; everyone else needs an entitled row in `subscriptions`
 * (most recent row, any environment).
 *
 * Pass the caller's own (RLS-scoped) client: `user_roles` only lets a user
 * read their own roles, so the admin check cannot be spoofed for another user.
 */
export async function isPremium(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const [roleRes, subRes] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status,current_period_end")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  return hasPremiumAccess({ isAdmin: !!roleRes.data, sub: subRes.data });
}
