/**
 * Server half of a Meta conversion: the browser fires the Pixel and calls this
 * with the same event id, and we forward it through the Conversions API with
 * the hashed email, IP and user agent, which ad blockers can't strip.
 */
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { META_EVENT_NAMES, type MetaFunnelEvent } from "./config";
import { sendMetaEvent } from "./meta.server";

type Input = {
  event: MetaFunnelEvent;
  eventId: string;
  sourceUrl?: string;
  fbc?: string;
  fbp?: string;
};

function str(v: unknown, max: number): string | undefined {
  return typeof v === "string" && v.length > 0 ? v.slice(0, max) : undefined;
}

function validate(raw: unknown): Input {
  const d = (raw ?? {}) as Record<string, unknown>;
  if (typeof d.event !== "string" || !(d.event in META_EVENT_NAMES))
    throw new Error("Invalid event");
  const eventId = str(d.eventId, 100);
  if (!eventId) throw new Error("Missing eventId");
  return {
    event: d.event as MetaFunnelEvent,
    eventId,
    sourceUrl: str(d.sourceUrl, 1000),
    fbc: str(d.fbc, 600),
    fbp: str(d.fbp, 200),
  };
}

/** Looks up the signed-in user from the bearer token, if there is one. Never throws. */
async function optionalUser(authHeader: string | null) {
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await supabase.auth.getUser(token);
    return data.user ?? null;
  } catch {
    return null;
  }
}

export const sendConversion = createServerFn({ method: "POST" })
  .inputValidator(validate)
  .handler(async ({ data }) => {
    const request = getRequest();
    const headers = request?.headers;
    const user = await optionalUser(headers?.get("authorization") ?? null);
    const ip =
      headers?.get("cf-connecting-ip") ||
      headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      null;
    const meta = META_EVENT_NAMES[data.event];
    const ok = await sendMetaEvent({
      eventName: meta.name,
      eventId: data.eventId,
      sourceUrl: data.sourceUrl,
      email: user?.email,
      externalId: user?.id,
      ip,
      userAgent: headers?.get("user-agent"),
      fbc: data.fbc,
      fbp: data.fbp,
    });
    return { ok };
  });
