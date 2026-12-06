import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { TAILOR_PROMPT } from "./prompts";
import { isPremium } from "./premium.server";
import { getRequest } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ResumeData } from "./resume-types";

/** Free plan: this many tailored resumes per calendar month (UTC). */
const FREE_TAILORS_PER_MONTH = 3;

function toPlainError(e: unknown, fallback: string): Error {
  if (e instanceof Error) return new Error(e.message || fallback);
  if (typeof e === "string") return new Error(e);
  try { return new Error(JSON.stringify(e)); } catch { return new Error(fallback); }
}

const Input = z.object({
  accessToken: z.string().min(10),
  resumeContent: z.string().min(20).max(20000),
  jobDescription: z.string().min(20).max(20000),
});

export type TailorOutput = {
  tailored_resume: string;
  changes: string[];
  gaps: string[];
};

export const tailorResume = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = Input.safeParse(d);
    if (!r.success) throw new Error("Invalid input: " + r.error.issues.map((i) => i.message).join(", "));
    return r.data;
  })
  .handler(async ({ data }) => {
    try {
      const { userId, supabase } = await getUserFromToken(data.accessToken);

      // Enforce the free-plan limit on the server (the UI alone can be bypassed).
      // `ai_usage` isn't in the generated DB types until they're regenerated,
      // so use an untyped view of the same (user-scoped, RLS-enforced) client.
      const db = supabase as unknown as SupabaseClient;
      const premium = await isPremium(supabase, userId);
      if (!premium) {
        const now = new Date();
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
        const { count, error } = await db
          .from("ai_usage")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("kind", "tailor")
          .gte("created_at", monthStart);
        if (error) {
          // Table missing (migration not applied yet) — don't block users over it.
          console.error("[tailorResume] usage check failed:", error.message);
        } else if ((count ?? 0) >= FREE_TAILORS_PER_MONTH) {
          throw new Error(
            `You've used your ${FREE_TAILORS_PER_MONTH} free tailored resumes this month. Upgrade to Premium for unlimited tailoring.`,
          );
        }
      }

      const out = await callAIJson<TailorOutput>(TAILOR_PROMPT(data.resumeContent, data.jobDescription));
      if (!out || typeof (out as any).tailored_resume !== "string") {
        throw new Error("AI returned an unexpected shape");
      }
      const { error: logError } = await db.from("ai_usage").insert({ user_id: userId, kind: "tailor" });
      if (logError) console.error("[tailorResume] usage log failed:", logError.message);
      return {
        tailored_resume: String((out as any).tailored_resume),
        changes: Array.isArray((out as any).changes) ? (out as any).changes.map(String) : [],
        gaps: Array.isArray((out as any).gaps) ? (out as any).gaps.map(String) : [],
      };
    } catch (e) {
      console.error("[tailorResume] error:", e);
      throw toPlainError(e, "Tailor failed");
    }
  });

const ParseInput = z.object({
  accessToken: z.string().min(10),
  text: z.string().min(20).max(40000),
});

const PARSE_PROMPT = (text: string) => `Extract the following resume into a strict JSON object with this exact shape:
{
  "name": string,
  "title": string,
  "email": string,
  "phone": string,
  "location": string,
  "website": string,
  "profile": string (2-4 sentence summary),
  "experience": [{ "company": string, "role": string, "start": string, "end": string, "bullets": string[] }],
  "education": [{ "school": string, "degree": string, "start": string, "end": string, "details": string }],
  "skills": string[],
  "languages": string[]
}

If a field is missing, use an empty string or empty array. Do NOT invent data. Return ONLY valid JSON.

Resume text:
${text}`;

export const parseResumeText = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = ParseInput.safeParse(d);
    if (!r.success) throw new Error("Invalid input: " + r.error.issues.map((i) => i.message).join(", "));
    return r.data;
  })
  .handler(async ({ data }) => {
    try {
      await getUserFromToken(data.accessToken);
      const out = await callAIJson<ResumeData>(PARSE_PROMPT(data.text));
      return out;
    } catch (e) {
      console.error("[parseResumeText] error:", e);
      throw toPlainError(e, "Parse failed");
    }
  });

const ParseGuestInput = z.object({
  text: z.string().min(20).max(20000),
});

/** Signed-out resume imports allowed per visitor (IP) per hour. */
const GUEST_PER_IP_PER_HOUR = 5;
/** Ceiling on signed-out imports across all visitors per hour (protects AI spend). */
const GUEST_GLOBAL_PER_HOUR = 300;

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Signed-out resume tailors allowed per visitor (IP) per day. */
const GUEST_TAILORS_PER_IP_PER_DAY = 2;

type GuestLimit = {
  /** Separates limits per feature in the shared guest_ai_usage table. */
  scope: "guest-ai" | "guest-tailor";
  perIp: number;
  windowMs: number;
  message: string;
};

const GUEST_IMPORT_LIMIT: GuestLimit = {
  scope: "guest-ai",
  perIp: GUEST_PER_IP_PER_HOUR,
  windowMs: 60 * 60 * 1000,
  message: "Too many imports right now. Create a free account to keep importing, or try again later.",
};

const GUEST_TAILOR_LIMIT: GuestLimit = {
  scope: "guest-tailor",
  perIp: GUEST_TAILORS_PER_IP_PER_DAY,
  windowMs: 24 * 60 * 60 * 1000,
  message: `You've used your ${GUEST_TAILORS_PER_IP_PER_DAY} free tailors for today. Create a free account to get ${FREE_TAILORS_PER_MONTH} more every month.`,
};

/**
 * Throws if this visitor exceeded the limit for this feature, or all guests together
 * exceeded the hourly ceiling; otherwise records the use.
 */
async function enforceGuestRateLimit(limit: GuestLimit = GUEST_IMPORT_LIMIT): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("[guest-ai] rate limit disabled: missing SUPABASE_SERVICE_ROLE_KEY");
    return;
  }
  const headers = getRequest()?.headers;
  const ip =
    headers?.get("cf-connecting-ip") ||
    headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const ipHash = await sha256Hex(`${limit.scope}:${ip}`);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const since = new Date(Date.now() - limit.windowMs).toISOString();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const [mine, all] = await Promise.all([
    admin.from("guest_ai_usage").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since),
    admin.from("guest_ai_usage").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  if (mine.error || all.error) {
    // Table missing (migration not applied yet) — log, don't break the builder.
    console.error("[guest-ai] rate limit check failed:", (mine.error || all.error)?.message);
    return;
  }
  if ((mine.count ?? 0) >= limit.perIp) throw new Error(limit.message);
  if ((all.count ?? 0) >= GUEST_GLOBAL_PER_HOUR) {
    throw new Error("Lots of people are using Launchpad right now. Create a free account to keep going, or try again later.");
  }
  await admin.from("guest_ai_usage").insert({ ip_hash: ipHash });
}

// Public, unauthenticated parser used by the guest /resume-builder.
// No DB writes, just an AI call to extract structured resume JSON.
export const parseResumeTextGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = ParseGuestInput.safeParse(d);
    if (!r.success) throw new Error("Invalid input: " + r.error.issues.map((i) => i.message).join(", "));
    return r.data;
  })
  .handler(async ({ data }) => {
    try {
      await enforceGuestRateLimit();
      const out = await callAIJson<ResumeData>(PARSE_PROMPT(data.text));
      return out;
    } catch (e) {
      console.error("[parseResumeTextGuest] error:", e);
      throw toPlainError(e, "Parse failed");
    }
  });

const TailorGuestInput = z.object({
  resumeContent: z.string().min(20).max(20000),
  jobDescription: z.string().min(20).max(20000),
});

export type TailorGuestOutput = {
  tailored: ResumeData;
  changes: string[];
  gaps: string[];
};

// Public, unauthenticated tailoring for the guest /resume-builder: the ad funnel's
// entry point. Rate-limited per visitor; returns structured data so the builder
// can render it in a template straight away. Nothing is stored.
export const tailorResumeGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = TailorGuestInput.safeParse(d);
    if (!r.success) throw new Error("Invalid input: " + r.error.issues.map((i) => i.message).join(", "));
    return r.data;
  })
  .handler(async ({ data }): Promise<TailorGuestOutput> => {
    try {
      await enforceGuestRateLimit(GUEST_TAILOR_LIMIT);
      const out = await callAIJson<TailorOutput>(TAILOR_PROMPT(data.resumeContent, data.jobDescription));
      if (!out || typeof (out as any).tailored_resume !== "string") {
        throw new Error("AI returned an unexpected shape");
      }
      const tailored = await callAIJson<ResumeData>(PARSE_PROMPT(String((out as any).tailored_resume)));
      return {
        tailored,
        changes: Array.isArray((out as any).changes) ? (out as any).changes.map(String) : [],
        gaps: Array.isArray((out as any).gaps) ? (out as any).gaps.map(String) : [],
      };
    } catch (e) {
      console.error("[tailorResumeGuest] error:", e);
      throw toPlainError(e, "Tailor failed");
    }
  });

const MilestonesInput = z.object({
  accessToken: z.string().min(10),
  text: z.string().min(20).max(40000),
});

export type ExtractedMilestone = {
  title: string;
  situation: string;
  action: string;
  result: string;
  skills_demonstrated: string[];
};

const MILESTONES_PROMPT = (text: string) => `You are a career coach. From the resume below, extract 4-8 concrete career milestones the candidate can reuse in interviews and job applications.

For each milestone return a JSON object with:
- title: short label (max 8 words)
- situation: 1-2 sentences on the context / problem
- action: 1-2 sentences on what THEY specifically did
- result: 1 sentence with the outcome (use real metrics from the resume when present; otherwise leave qualitative)
- skills_demonstrated: array of 2-5 short skill tags

Rules:
- Only use facts present in the resume. Do NOT invent metrics, companies, or outcomes.
- Prefer milestones with measurable impact, leadership, or scope.
- One milestone per distinct accomplishment — do not duplicate.

Return strict JSON of shape: { "milestones": Milestone[] }

Resume text:
${text}`;

export const extractMilestones = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = MilestonesInput.safeParse(d);
    if (!r.success) throw new Error("Invalid input: " + r.error.issues.map((i) => i.message).join(", "));
    return r.data;
  })
  .handler(async ({ data }) => {
    try {
      await getUserFromToken(data.accessToken);
      const out = await callAIJson<{ milestones: ExtractedMilestone[] }>(MILESTONES_PROMPT(data.text));
      return out.milestones || [];
    } catch (e) {
      console.error("[extractMilestones] error:", e);
      throw toPlainError(e, "Milestones extraction failed");
    }
  });