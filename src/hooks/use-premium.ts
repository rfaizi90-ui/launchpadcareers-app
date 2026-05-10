import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function usePremium() {
  const [premium, setPremium] = useState<boolean | null>(null);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setPremium(false); return; }
      const { data } = await supabase.from("profiles").select("subscription_tier").eq("id", user.id).single();
      setPremium(data?.subscription_tier === "premium");
    })();
  }, []);
  return premium;
}