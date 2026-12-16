/* eslint-disable @typescript-eslint/no-explicit-any -- the PostHog and Meta loader stubs are untyped by design */
/**
 * Browser analytics: PostHog for the funnel, Meta Pixel for ad attribution.
 * Every function is a safe no-op on the server, when an ID is not configured,
 * or when an ad blocker stops a script from loading.
 */
import type { User } from "@supabase/supabase-js";
import {
  ANALYTICS_CONFIG,
  META_EVENT_NAMES,
  type FunnelEvent,
  type MetaFunnelEvent,
} from "./config";
import { attributionProperties, captureAttribution, getMetaBrowserIds } from "./attribution";
import { sendConversion } from "./conversions.functions";

type Queue = unknown[] & { [method: string]: any };

declare global {
  interface Window {
    posthog?: Queue;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

const isBrowser = () => typeof window !== "undefined";
let initialized = false;

/**
 * PostHog's official loader, unminified: a queue that records calls until
 * array.js arrives from PostHog's CDN and replays them.
 */
function loadPostHog(key: string, apiHost: string) {
  const w = window;
  if (w.posthog && (w.posthog as any).__SV) return;
  const ph: Queue = (w.posthog || []) as Queue;
  w.posthog = ph;
  ph._i = [];
  ph.init = (apiKey: string, config: Record<string, unknown>, name?: string) => {
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.crossOrigin = "anonymous";
    script.async = true;
    script.src = `${String(config.api_host).replace(".i.posthog.com", "-assets.i.posthog.com")}/static/array.js`;
    document.head.appendChild(script);

    const target: Queue = name ? (ph[name] = [] as unknown as Queue) : ph;
    target.people = target.people || [];
    const stub = (obj: Queue, method: string) => {
      let owner = obj;
      let fn = method;
      const parts = method.split(".");
      if (parts.length === 2) {
        owner = obj[parts[0]];
        fn = parts[1];
      }
      owner[fn] = (...args: unknown[]) => {
        owner.push([fn, ...args]);
      };
    };
    for (const m of "capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset get_distinct_id getFeatureFlag isFeatureEnabled reloadFeatureFlags onFeatureFlags group".split(
      " ",
    )) {
      stub(target, m);
    }
    ph._i.push([apiKey, config, name]);
  };
  ph.__SV = 1;
  ph.init(key, {
    api_host: apiHost,
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    capture_pageleave: true,
  });
}

/** Meta's standard Pixel base code, unminified. */
function loadMetaPixel(pixelId: string) {
  const w = window;
  if (w.fbq) return;
  const fbq: any = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  };
  w.fbq = fbq;
  if (!w._fbq) w._fbq = fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  fbq("init", pixelId);
  fbq("track", "PageView");
}

/** Call once, as early as possible, in the browser. */
export function initAnalytics() {
  if (!isBrowser() || initialized) return;
  initialized = true;
  captureAttribution();
  const { posthogKey, posthogHost, metaPixelId } = ANALYTICS_CONFIG;
  try {
    if (posthogKey) {
      loadPostHog(posthogKey, posthogHost);
      const props = attributionProperties();
      if (Object.keys(props).length) window.posthog?.register(props);
    }
    if (metaPixelId) loadMetaPixel(metaPixelId);
  } catch (e) {
    console.warn("[analytics] init failed", e);
  }
}

/** Meta needs a PageView per screen in a single-page app. PostHog handles its own. */
export function trackPageView() {
  if (!isBrowser()) return;
  try {
    window.fbq?.("track", "PageView");
  } catch {
    /* ignore */
  }
}

export function newEventId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Funnel event to PostHog. */
export function track(event: FunnelEvent, properties: Record<string, unknown> = {}) {
  if (!isBrowser()) return;
  try {
    window.posthog?.capture(event, properties);
  } catch {
    /* ignore */
  }
}

/**
 * Funnel event to PostHog, the Meta Pixel and the Meta Conversions API.
 * The Pixel and the server share one event id, so Meta counts it once.
 */
/**
 * Saves a property on this visitor the first time only, so every later event
 * (signup, PDF download) carries it. Used to remember which free tool brought
 * someone in.
 */
export function registerOnce(properties: Record<string, string>) {
  if (!isBrowser()) return;
  try {
    window.posthog?.register_once(properties);
  } catch {
    /* ignore */
  }
}

export function trackConversion(event: MetaFunnelEvent, properties: Record<string, unknown> = {}) {
  if (!isBrowser()) return;
  const eventId = newEventId();
  track(event, { ...properties, event_id: eventId });
  const meta = META_EVENT_NAMES[event];
  try {
    window.fbq?.(meta.standard ? "track" : "trackCustom", meta.name, {}, { eventID: eventId });
  } catch {
    /* ignore */
  }
  if (!ANALYTICS_CONFIG.metaPixelId) return;
  const { fbc, fbp } = getMetaBrowserIds();
  void sendConversion({
    data: { event, eventId, sourceUrl: window.location.href, fbc, fbp },
  }).catch(() => {
    /* never break the app for analytics */
  });
}

const SIGNUP_FLAG = "lp_signup_tracked_";
const NEW_ACCOUNT_WINDOW_MS = 15 * 60 * 1000;

/**
 * Called whenever the signed-in user changes. Links the visitor to the user
 * in PostHog, and fires `signup` once for an account created in the last
 * 15 minutes. That covers email and Google sign-ups in one place.
 */
export function onUserChanged(user: User | null) {
  if (!isBrowser()) return;
  if (!user) {
    try {
      window.posthog?.reset();
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    window.posthog?.identify(user.id, { email: user.email });
  } catch {
    /* ignore */
  }

  const created = user.created_at ? Date.parse(user.created_at) : NaN;
  if (!Number.isFinite(created) || Date.now() - created > NEW_ACCOUNT_WINDOW_MS) return;
  const flag = SIGNUP_FLAG + user.id;
  try {
    if (localStorage.getItem(flag)) return;
    localStorage.setItem(flag, "1");
  } catch {
    /* storage blocked: may double-count, acceptable */
  }
  const provider = (user.app_metadata?.provider as string | undefined) ?? "email";
  trackConversion("signup", { method: provider });
}
