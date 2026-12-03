import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { authStore, readySessionOrTimeout } from "@/lib/auth-store";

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
    return () => { active = false; unsub(); };
  }, []);
  return <Outlet />;
}
