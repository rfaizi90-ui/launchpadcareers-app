/**
 * Analytics settings. Both IDs below are public (they ship to every browser),
 * so they live in code. Leave a value empty to switch that tool off.
 *
 * Secrets never go here: the Meta Conversions API token is read on the
 * server from the META_CAPI_TOKEN secret (see docs/analytics-setup-04-12-26.md).
 */
export const ANALYTICS_CONFIG = {
  /** PostHog → Project settings → Project API key (starts with "phc_"). */
  posthogKey: "phc_rpFPfyuWDqVq8jJzWi4snZKp5a5MAB5nZDjK6BNSnVRb",
  /** US cloud. Use "https://eu.i.posthog.com" if the project is in the EU. */
  posthogHost: "https://us.i.posthog.com",
  /** Meta Events Manager → Data sources → your dataset (pixel) ID, digits only. */
  metaPixelId: "2619035751915047",
} as const;

/** The funnel events. Names are what show up in PostHog. */
export type FunnelEvent =
  | "signup"
  | "resume_created"
  | "resume_pdf_downloaded"
  | "trial_started"
  | "subscription_paid"
  // Guest resume builder (the ad funnel's entry point)
  | "guest_tailor_used"
  | "download_gate_shown"
  | "guest_resume_imported"
  // Free SEO tools (/tools/*)
  | "tool_used"
  | "tool_cta_clicked"
  // Free resume builder download (no account, so kept apart from resume_pdf_downloaded and Meta)
  | "builder_pdf_downloaded";

/** Funnel events that are also sent to Meta, and the name Meta sees. */
export const META_EVENT_NAMES = {
  signup: { name: "CompleteRegistration", standard: true },
  resume_pdf_downloaded: { name: "ResumeDownload", standard: false },
} as const;

export type MetaFunnelEvent = keyof typeof META_EVENT_NAMES;
