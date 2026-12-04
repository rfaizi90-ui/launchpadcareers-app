import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { authStore } from "@/lib/auth-store";
import { initAnalytics, onUserChanged, trackPageView } from "@/lib/analytics/client";

/** Starts analytics, keeps the signed-in user linked, and reports page views to Meta. */
export function AnalyticsBridge() {
  const router = useRouter();

  useEffect(() => {
    initAnalytics();
    let lastUserId: string | null | undefined;
    const handle = () => {
      const user = authStore.user;
      const id = user?.id ?? null;
      if (id === lastUserId) return;
      // Skip the very first "signed out" state so we don't reset a fresh visitor.
      if (lastUserId === undefined && id === null) {
        lastUserId = null;
        return;
      }
      lastUserId = id;
      onUserChanged(user);
    };
    void authStore.ready().then(handle);
    const unsubAuth = authStore.subscribe(handle);

    let lastPath = window.location.pathname;
    const unsubRouter = router.subscribe("onResolved", () => {
      const path = window.location.pathname;
      if (path === lastPath) return;
      lastPath = path;
      trackPageView();
    });
    return () => {
      unsubAuth();
      unsubRouter();
    };
  }, [router]);

  return null;
}
