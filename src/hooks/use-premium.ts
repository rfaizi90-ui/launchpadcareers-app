import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";

export function usePremium() {
  const { data } = useQuery({
    queryKey: ["auth", "premium"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const session = await authStore.ready();
      if (!session?.user) return false;
      const { data } = await supabase
        .from("profiles")
        .select("subscription_tier")
        .eq("id", session.user.id)
        .single();
      return data?.subscription_tier === "premium";
    },
  });
  return data === undefined ? null : data;
}
