import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { getStripeEnvironment } from "@/lib/stripe";
import { hasPremiumAccess, isEntitled } from "@/lib/premium";

// Premium rules live in src/lib/premium.ts so the server uses the same ones.
export { isEntitled };

export type PremiumInfo = { premium: boolean; viaAdmin: boolean };

/**
 * Premium = admin role, or an entitled row in the `subscriptions` table (written
 * by the Stripe webhook). Matches `isPremium()` on the server.
 *
 * Returns `null` while loading. `viaAdmin` is true when access comes from the
 * admin role alone (no paid plan, so there is no billing to manage).
 */
export function usePremiumInfo(): PremiumInfo | null {
  // Start "unknown" on both server and client so the first render matches the
  // server HTML (avoids a hydration mismatch); the effect fills in the user.
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    let active = true;
    void authStore.ready().then((s) => {
      if (!active) return;
      setUserId(s?.user?.id);
      setAuthReady(true);
    });
    const unsub = authStore.subscribe((s) => { setUserId(s?.user?.id); setAuthReady(true); });
    return () => { active = false; unsub(); };
  }, []);

  const { data, isError } = useQuery({
    // Keyed by user so one account's status is never shown to another.
    queryKey: ["auth", "premium", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      let env: "sandbox" | "live" = "sandbox";
      try { env = getStripeEnvironment(); } catch { /* fall back to sandbox */ }
      const [subRes, roleRes] = await Promise.all([
        supabase
          .from("subscriptions")
          .select("status,current_period_end")
          .eq("user_id", userId!)
          .eq("environment", env)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId!).eq("role", "admin").maybeSingle(),
      ]);
      if (subRes.error) throw subRes.error;
      const isAdmin = !!roleRes.data;
      const entitled = isEntitled(subRes.data);
      return { premium: hasPremiumAccess({ isAdmin, sub: subRes.data }), viaAdmin: isAdmin && !entitled };
    },
  });

  if (!authReady) return null;
  const none: PremiumInfo = { premium: false, viaAdmin: false };
  if (!userId) return none;
  if (isError) return none;
  return data === undefined ? null : data;
}

/** Returns `null` while loading, then `true`/`false`. Never stays `null` on errors. */
export function usePremium(): boolean | null {
  const info = usePremiumInfo();
  return info === null ? null : info.premium;
}
