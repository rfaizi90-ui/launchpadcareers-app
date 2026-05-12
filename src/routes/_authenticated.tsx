import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  component: Guard,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
});

function Guard() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) {
        window.location.assign("/");
        return;
      }
      // Only mark ready once we've confirmed there IS a session, so we
      // never render protected children before the auth state is known.
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (!ready) return null;
  return <Outlet />;
}