/** Server-side PostHog capture, for events that happen outside the browser (Stripe). */
import { ANALYTICS_CONFIG } from "./config";
import type { FunnelEvent } from "./config";

export async function captureServerEvent(
  distinctId: string,
  event: FunnelEvent,
  properties: Record<string, unknown> = {},
): Promise<void> {
  const { posthogKey, posthogHost } = ANALYTICS_CONFIG;
  if (!posthogKey || !distinctId) return;
  try {
    const res = await fetch(`${posthogHost}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: posthogKey,
        event,
        distinct_id: distinctId,
        properties: { ...properties, $lib: "launchpad-server" },
        timestamp: new Date().toISOString(),
      }),
    });
    if (!res.ok) console.error("[posthog] capture failed", res.status);
  } catch (err) {
    console.error("[posthog] capture failed", err);
  }
}
