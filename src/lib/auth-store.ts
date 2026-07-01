import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

/**
 * Centralized auth state. Subscribes to supabase.auth.onAuthStateChange
 * exactly once, caches the current session in memory, and exposes
 * synchronous getters plus a single `ready()` promise.
 *
 * Replaces scattered `await supabase.auth.getSession()` calls that each
 * contend on supabase-js's internal auth lock. With autoRefreshToken on,
 * that lock can be held during a token refresh — many concurrent
 * getSession() calls (rapid tab switching, per-request bearer middleware,
 * multiple hooks) can then stall indefinitely.
 */

let currentSession: Session | null = null;
let initialized = false;
let initPromise: Promise<Session | null> | null = null;
let listeners = new Set<(s: Session | null) => void>();

function ensureInit(): Promise<Session | null> {
  if (initPromise) return initPromise;
  if (typeof window === "undefined") {
    // Never fetch on the server — no localStorage session there.
    initPromise = Promise.resolve(null);
    return initPromise;
  }
  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      currentSession = data.session ?? null;
    } catch {
      currentSession = null;
    }
    initialized = true;
    supabase.auth.onAuthStateChange((_event, session) => {
      currentSession = session ?? null;
      initialized = true;
      for (const l of listeners) {
        try { l(currentSession); } catch { /* ignore */ }
      }
    });
    return currentSession;
  })();
  return initPromise;
}

// Kick off initialization eagerly in the browser so getters are warm.
if (typeof window !== "undefined") {
  void ensureInit();
}

export const authStore = {
  /** Await first-time initialization. Instant after first call. */
  ready(): Promise<Session | null> {
    return ensureInit();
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
    return () => listeners.delete(fn);
  },
};

/** Race an auth check against a timeout so navigation never hangs. */
export async function readySessionOrTimeout(ms = 3000): Promise<Session | null> {
  if (initialized) return currentSession;
  return Promise.race<Session | null>([
    ensureInit(),
    new Promise<Session | null>((resolve) => setTimeout(() => resolve(currentSession), ms)),
  ]);
}