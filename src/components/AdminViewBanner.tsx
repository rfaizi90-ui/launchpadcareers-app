import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminViewBanner() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      await authStore.ready(); const user = authStore.user;
      if (!user) { if (active) setIsAdmin(false); return; }
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (active) setIsAdmin(!!data);
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  if (!isAdmin) return null;
  return (
    <div className="sticky top-0 z-40 w-full bg-[var(--sun)] text-ink border-b border-ink/20 px-4 py-2 flex items-center justify-center gap-3 text-sm font-medium flex-wrap">
      <Shield className="size-4" />
      <span>You're viewing the user app as an admin.</span>
      <Button asChild size="sm" variant="outline" className="bg-ink text-cream border-ink hover:bg-ink/90 hover:text-cream">
        <Link to="/admin">Open Admin Account</Link>
      </Button>
    </div>
  );
}