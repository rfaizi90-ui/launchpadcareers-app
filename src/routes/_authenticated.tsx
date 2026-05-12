import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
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
        // Hard navigate to home on sign-out. Avoids client-side router races
        // (chunk reload, sidebar navigation, Guard listener) that can leave
        // the user stuck on a dashboard URL with no rendered route.
        window.location.assign("/");
      }
    });
    setReady(true);
    return () => data.subscription.unsubscribe();
  }, []);
  if (!ready) return null;
  return <Outlet />;
}