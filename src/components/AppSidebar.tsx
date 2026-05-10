import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { Briefcase, FileText, MessageSquareQuote, BookHeart, LogOut, User, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const items = [
  { to: "/dashboard/jobs", label: "Jobs", icon: Briefcase },
  { to: "/dashboard/resume", label: "Resume", icon: FileText },
  { to: "/dashboard/milestones", label: "Milestones", icon: BookHeart },
  { to: "/dashboard/apply", label: "Response Generator", icon: MessageSquareQuote },
  { to: "/dashboard/salary", label: "Salary Estimator", icon: DollarSign, beta: true },
  { to: "/dashboard/settings", label: "Profile", icon: User },
] as const;

export function AppSidebar() {
  const nav = useNavigate();
  const loc = useLocation();
  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    nav({ to: "/" });
  };
  return (
    <aside className="hidden md:flex w-60 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground h-screen sticky top-0 shrink-0">
      <Link to="/" className="flex items-center gap-2 font-serif text-lg font-semibold p-5 border-b border-sidebar-border">
        <span className="size-8 rounded-full grid place-items-center bg-[var(--sun)] border-2 border-ink">
          <span className="text-cream font-bold text-sm">L</span>
        </span>
        Launchpad
      </Link>
      <nav className="flex-1 p-3 space-y-1">
        {items.map((it) => {
          const active = loc.pathname.startsWith(it.to);
          return (
            <Link key={it.to} to={it.to} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-cream/70 hover:text-cream hover:bg-sidebar-accent/50"}`}>
              <it.icon className="size-4" /> <span className="flex-1">{it.label}</span>
              {"beta" in it && it.beta && (
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--sun)] text-cream">Beta</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={signOut}>
          <LogOut className="size-4" /> Sign out
        </Button>
      </div>
    </aside>
  );
}