import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { getStripeEnvironment } from "@/lib/stripe";

export function usePremium() {
  const { data } = useQuery({
    queryKey: ["auth", "premium"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const session = await authStore.ready();
      if (!session?.user) return false;
      let env: "sandbox" | "live" = "sandbox";
      try { env = getStripeEnvironment(); } catch { /* fall back to sandbox */ }
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("status,current_period_end")
        .eq("user_id", session.user.id)
        .eq("environment", env)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!sub) return false;
      const notExpired = !sub.current_period_end || new Date(sub.current_period_end) > new Date();
      if ((sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") && notExpired) return true;
      if (sub.status === "canceled" && sub.current_period_end && new Date(sub.current_period_end) > new Date()) return true;
      return false;
    },
  });
  return data === undefined ? null : data;
}
