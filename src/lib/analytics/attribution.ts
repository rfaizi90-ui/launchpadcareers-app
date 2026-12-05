/**
 * Remembers where a visitor came from (UTM tags and Meta's click id) so every
 * later event, including signup days later, can be credited to the ad.
 * Browser only.
 */

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export type Attribution = Partial<Record<(typeof UTM_KEYS)[number] | "fbclid", string>> & {
  landing_page?: string;
  referrer?: string;
  captured_at?: string;
};

const FIRST_KEY = "lp_attr_first";
const LAST_KEY = "lp_attr_last";
const NINETY_DAYS = 90 * 24 * 60 * 60;

function read(key: string): Attribution | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: Attribution) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}

function getCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}

/** Call once per page load. Stores first touch (never overwritten) and last touch. */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const found: Attribution = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) found[key] = v.slice(0, 200);
  }
  const fbclid = params.get("fbclid");
  if (fbclid) {
    found.fbclid = fbclid.slice(0, 500);
    // Same format the Meta Pixel uses, so the server can send it to the Conversions API.
    setCookie("_fbc", `fb.1.${Date.now()}.${found.fbclid}`, NINETY_DAYS);
  }
  if (!Object.keys(found).length) return;

  const touch: Attribution = {
    ...found,
    landing_page: window.location.pathname,
    // Only outside referrers are useful; a reload would otherwise record our own page.
    referrer:
      document.referrer && !document.referrer.startsWith(window.location.origin)
        ? document.referrer
        : undefined,
    captured_at: new Date().toISOString(),
  };
  if (!read(FIRST_KEY)) write(FIRST_KEY, touch);
  write(LAST_KEY, touch);
}

export function getAttribution(): { first: Attribution | null; last: Attribution | null } {
  if (typeof window === "undefined") return { first: null, last: null };
  return { first: read(FIRST_KEY), last: read(LAST_KEY) };
}

/** Flattened for event properties: first_utm_source, last_utm_campaign, ... */
export function attributionProperties(): Record<string, string> {
  const { first, last } = getAttribution();
  const out: Record<string, string> = {};
  for (const [prefix, touch] of [
    ["first", first],
    ["last", last],
  ] as const) {
    if (!touch) continue;
    for (const key of [...UTM_KEYS, "fbclid", "landing_page"] as const) {
      const v = touch[key];
      if (v) out[`${prefix}_${key}`] = v;
    }
  }
  return out;
}

/** Meta browser ids, read from the cookies the Pixel (or captureAttribution) sets. */
export function getMetaBrowserIds(): { fbc?: string; fbp?: string } {
  if (typeof document === "undefined") return {};
  return { fbc: getCookie("_fbc"), fbp: getCookie("_fbp") };
}
