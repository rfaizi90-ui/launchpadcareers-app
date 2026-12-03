import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

/**
 * Centralized auth state. Subscribes to supabase.auth.onAuthStateChange
 * exactly once, caches the current session in memory, and exposes
 * synchronous getters plus a `ready()` promise.
 *
 * Replaces scattered `await supabase.auth.getSession()` calls that each
 * contend on supabase-js's internal auth lock. With autoRefreshToken on,
 * that lock can be held during a token refresh — many concurrent
 * getSession() calls (rapid tab switching, per-request bearer middleware,
 * multiple hooks) can then stall indefinitely.
 *
 * `ready()` always resolves to the CURRENT session (not the one captured when
 * the page first loaded), so signing in/out without a page reload and hourly
 * token refreshes are picked up everywhere.
 */

let currentSession: Session | null = null;
let initialized = false;
let initPromise: Promise<void> | null = null;
let refreshPromise: Promise<void> | null = null;
const listeners = new Set<(s: Session | null) => void>();

/** Refresh this many ms before the access token expires. */
const REFRESH_MARGIN_MS = 60_000;
/** Never let a refresh attempt block callers for longer than this. */
const REFRESH_TIMEOUT_MS = 5_000;

function setSession(session: Session | null) {
  currentSession = session ?? null;
  initialized = true;
  for (const l of listeners) {
    try { l(currentSession); } catch { /* ignore */ }
  }
}

function ensureInit(): Promise<void> {
  if (initPromise) return initPromise;
  if (typeof window === "undefined") {
    // Never fetch on the server — no localStorage session there.
    initPromise = Promise.resolve();
    return initPromise;
  }
  // Subscribe first so no sign-in/out/refresh event is missed while the
  // initial session is loading. The callback must stay synchronous and must
  // not call other supabase.auth methods (that can deadlock the auth lock).
  supabase.auth.onAuthStateChange((_event, session) => setSession(session));
  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (!initialized) setSession(data.session ?? null);
    } catch {
      if (!initialized) setSession(null);
    }
  })();
  return initPromise;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), ms))]);
}

/** If the cached access token is (nearly) expired, refresh it once, bounded by a timeout. */
function freshen(): Promise<void> {
  const s = currentSession;
  if (!s?.expires_at) return Promise.resolve();
  if (s.expires_at * 1000 - Date.now() > REFRESH_MARGIN_MS) return Promise.resolve();
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        // getSession() refreshes an expired token; onAuthStateChange then
        // updates currentSession. Bounded so a stuck lock can't hang the UI.
        const res = await withTimeout(supabase.auth.getSession(), REFRESH_TIMEOUT_MS);
        if (res?.data?.session) currentSession = res.data.session;
      } catch { /* keep the cached session */ }
      finally { refreshPromise = null; }
    })();
  }
  return refreshPromise;
}

// Kick off initialization eagerly in the browser so getters are warm.
if (typeof window !== "undefined") {
  void ensureInit();
}

export const authStore = {
  /** Resolves to the current session once auth is initialized, with a fresh access token. */
  async ready(): Promise<Session | null> {
    await ensureInit();
    await freshen();
    return currentSession;
  },
  /** Synchronous — may return null if not yet initialized. */
  get session(): Session | null {
    return currentSession;
  },
  get user(): User | null {
    return currentSession?.user ?? null;
  },
  get accessToken(): string | null {
    return currentSession?.access_token ?? null;
  },
  get isInitialized(): boolean {
    return initialized;
  },
  subscribe(fn: (s: Session | null) => void): () => void {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
};

/** Race an auth check against a timeout so navigation never hangs. */
export async function readySessionOrTimeout(ms = 3000): Promise<Session | null> {
  if (initialized) return currentSession;
  await withTimeout(ensureInit(), ms);
  return currentSession;
}
