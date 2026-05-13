import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function usePremium() {
  const { data } = useQuery({
    queryKey: ["auth", "premium"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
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
