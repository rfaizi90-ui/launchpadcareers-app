import { Link, useLocation } from "@tanstack/react-router";
import { Briefcase, FileText, MessageSquareQuote, BookHeart, LogOut, User, DollarSign, Menu, Store, Handshake } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const items = [
  { to: "/dashboard/jobs", label: "Jobs", icon: Briefcase },
  { to: "/dashboard/resume", label: "Resume", icon: FileText },
  { to: "/dashboard/milestones", label: "Milestones", icon: BookHeart },
  { to: "/dashboard/apply", label: "Response Generator", icon: MessageSquareQuote },
  { to: "/dashboard/salary", label: "Salary Estimator", icon: DollarSign },
  { to: "/dashboard/marketplace", label: "Marketplace", icon: Store, beta: true },
  { to: "/dashboard/referrals", label: "Referrals", icon: Handshake, beta: true },
  { to: "/dashboard/settings", label: "Profile", icon: User },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const loc = useLocation();
  const [milestonesNew, setMilestonesNew] = useState(false);
  const [applyNew, setApplyNew] = useState(false);
  useEffect(() => {
    const sync = () => {
      try { setMilestonesNew(!!localStorage.getItem("milestones:new")); } catch {}
    };
    sync();
    window.addEventListener("milestones:new", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("milestones:new", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const sync = () => {
      try { setApplyNew(!!localStorage.getItem("apply:newJob")); } catch {}
    };
    sync();
    window.addEventListener("apply:newJob", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("apply:newJob", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    onNavigate?.();
    // Redirect is handled by the _authenticated Guard's auth listener.
  };
  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 font-serif text-lg font-semibold p-5 border-b border-sidebar-border">
        Launchpad
      </div>
      <nav className="relative flex-1 p-3 space-y-1 overflow-hidden">
        <img
          src="/brand/spot/blobs.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-2 left-1/2 -translate-x-1/2 w-48 opacity-25"
        />
        {items.map((it) => {
          const active = loc.pathname.startsWith(it.to);
          const showDot =
            (it.to === "/dashboard/milestones" && milestonesNew) ||
            (it.to === "/dashboard/apply" && applyNew);
          return (
            <Link key={it.to} to={it.to} onClick={onNavigate} className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-cream/70 hover:text-cream hover:bg-sidebar-accent/50"}`}>
              <span className="relative inline-flex">
                <it.icon className="size-4" />
                {showDot && (
                  <span className="absolute -top-1 -right-1 size-2 rounded-full bg-red-500 ring-2 ring-sidebar" aria-label="New" />
                )}
              </span>
              <span className="flex-1">{it.label}</span>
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
    </div>
  );
}

export function AppSidebar() {
  return (
    <aside className="hidden md:flex w-60 flex-col border-r border-sidebar-border h-screen sticky top-0 shrink-0">
      <SidebarContent />
    </aside>
  );
}

export function MobileTopBar() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  const current = items.find((i) => loc.pathname.startsWith(i.to));
  return (
    <div className="md:hidden sticky top-0 z-30 flex items-center gap-3 border-b border-sidebar-border bg-sidebar text-sidebar-foreground px-4 py-3">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="text-cream hover:bg-sidebar-accent/50"><Menu className="size-5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64 bg-sidebar border-sidebar-border">
          <VisuallyHidden><SheetTitle>Navigation</SheetTitle></VisuallyHidden>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex items-center gap-2 font-serif font-semibold">
        {current?.label || "Launchpad"}
      </div>
    </div>
  );
}