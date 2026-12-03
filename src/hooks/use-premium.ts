import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { getStripeEnvironment } from "@/lib/stripe";

type SubRow = { status: string | null; current_period_end: string | null };

/**
 * Premium = an entitled row in the `subscriptions` table (written by the Stripe
 * webhook). This is the single source of truth, matching `isPremium()` on the server.
 */
export function isEntitled(sub: SubRow | null | undefined): boolean {
  if (!sub?.status) return false;
  const now = Date.now();
  const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null;
  const notExpired = end === null || end > now;
  if ((sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") && notExpired) return true;
  if (sub.status === "canceled" && end !== null && end > now) return true;
  return false;
}

/** Returns `null` while loading, then `true`/`false`. Never stays `null` on errors. */
export function usePremium(): boolean | null {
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
      const { data: sub, error } = await supabase
        .from("subscriptions")
        .select("status,current_period_end")
        .eq("user_id", userId!)
        .eq("environment", env)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return isEntitled(sub);
    },
  });

  if (!authReady) return null;
  if (!userId) return false;
  if (isError) return false;
  return data === undefined ? null : data;
}
