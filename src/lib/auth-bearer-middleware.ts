import { createMiddleware } from "@tanstack/react-start";
import { authStore } from "./auth-store";

/**
 * Project-specific bearer attacher. Reads the access token from the
 * centralized auth store instead of calling `supabase.auth.getSession()`
 * on every server-function call. That avoids repeated contention on
 * supabase-js's internal auth lock (which can stall during token
 * refresh and freeze rapid navigation).
 *
 * Replaces the auto-generated `attachSupabaseAuth`.
 */
export const attachAuthBearer = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    // Instant once initialized; only does work if the token is about to expire
    // (bounded by a timeout inside the store, so it can never hang a request).
    let token: string | null = null;
    try { token = (await authStore.ready())?.access_token ?? null; } catch { token = authStore.accessToken; }
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);