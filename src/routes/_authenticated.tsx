import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authStore, readySessionOrTimeout } from "@/lib/auth-store";
import { importGuestResume } from "@/lib/guest-resume";
import { track } from "@/lib/analytics/client";

export const Route = createFileRoute("/_authenticated")({
  component: Guard,
  // Show a spinner for the NEW route after 150ms instead of freezing the OLD one.
  pendingComponent: PendingSpinner,
  pendingMs: 150,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    // If auth is already initialized, this is synchronous. Otherwise race a
    // 3s timeout so navigation never hangs on a stuck auth lock.
    if (authStore.isInitialized) {
      if (!authStore.session) throw redirect({ to: "/login" });
      return;
    }
    const session = await readySessionOrTimeout(3000);
    if (!session && authStore.isInitialized) {
      throw redirect({ to: "/login" });
    }
    // Timeout without init: let navigation through — the client-side auth
    // listener in <Guard/> will redirect once state resolves.
  },
});

function PendingSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
    </div>
  );
}

function Guard() {
  const qc = useQueryClient();

  // Save a resume built on the public builder before signup into the new account.
  useEffect(() => {
    void authStore.ready().then(async (session) => {
      const userId = session?.user?.id;
      if (!userId) return;
      try {
        if (await importGuestResume(userId)) {
          track("guest_resume_imported");
          await qc.invalidateQueries({ queryKey: ["resumes"] });
          toast.success("We saved the resume you built. It's in My Resumes, ready to download.");
        }
      } catch (e) {
        console.error("[guest-resume] import failed", e);
      }
    });
  }, [qc]);

  useEffect(() => {
    let active = true;
    // Check the current state on mount, not just future events: on a direct page
    // load the initial auth event can fire before this component mounts, which
    // left signed-out (or expired) visitors on an endless "Loading…" screen.
    void authStore.ready().then((session) => {
      if (active && !session) {
        const next = window.location.pathname + window.location.search;
        window.location.assign(`/login?next=${encodeURIComponent(next)}`);
      }
    });
    // Later sign-outs (this tab or another) send the user home.
    const unsub = authStore.subscribe((session) => {
      if (authStore.isInitialized && !session) {
        window.location.assign("/");
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);
  return <Outlet />;
}
