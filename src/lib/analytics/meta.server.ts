/** Meta Conversions API. Server only. */
import { ANALYTICS_CONFIG } from "./config";

const GRAPH_VERSION = "v26.0";

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value.trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export type MetaServerEvent = {
  eventName: string;
  eventId: string;
  sourceUrl?: string;
  email?: string | null;
  externalId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbc?: string;
  fbp?: string;
  customData?: Record<string, unknown>;
};

/** Returns false (and logs) instead of throwing, so callers never fail on analytics. */
export async function sendMetaEvent(e: MetaServerEvent): Promise<boolean> {
  const pixelId = ANALYTICS_CONFIG.metaPixelId;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixelId || !token) return false;

  const userData: Record<string, unknown> = {};
  if (e.email) userData.em = [await sha256(e.email)];
  if (e.externalId) userData.external_id = [await sha256(e.externalId)];
  if (e.ip) userData.client_ip_address = e.ip;
  if (e.userAgent) userData.client_user_agent = e.userAgent;
  if (e.fbc) userData.fbc = e.fbc;
  if (e.fbp) userData.fbp = e.fbp;

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: e.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: e.eventId,
        action_source: "website",
        event_source_url: e.sourceUrl,
        user_data: userData,
        ...(e.customData ? { custom_data: e.customData } : {}),
      },
    ],
  };
  // Set META_TEST_EVENT_CODE while checking the setup in Events Manager → Test events.
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      console.error("[meta-capi]", res.status, (await res.text()).slice(0, 500));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[meta-capi] request failed", err);
    return false;
  }
}
