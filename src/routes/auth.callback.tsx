import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  component: Callback,
});

function Callback() {
  useEffect(() => {
    let cancelled = false;
    const go = async () => {
      const { data } = await supabase.auth.getSession();
      let next: string | null = null;
      try { next = sessionStorage.getItem("postAuthNext"); } catch { /* ignore */ }
      if (next) { try { sessionStorage.removeItem("postAuthNext"); } catch { /* ignore */ } }
      const target = (next && next.startsWith("/") && !next.startsWith("//"))
        ? next
        : (data.session ? "/dashboard/resume" : "/login");
      if (!cancelled) window.location.replace(target);
    };
    void go();
    return () => { cancelled = true; };
  }, []);
  return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Signing you in…</div>;
}