import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { TAILOR_PROMPT } from "./prompts";
import type { ResumeData } from "./resume-types";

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
      await getUserFromToken(data.accessToken);
      const out = await callAIJson<TailorOutput>(TAILOR_PROMPT(data.resumeContent, data.jobDescription));
      if (!out || typeof (out as any).tailored_resume !== "string") {
        throw new Error("AI returned an unexpected shape");
      }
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
  text: z.string().min(20).max(40000),
});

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
      const out = await callAIJson<ResumeData>(PARSE_PROMPT(data.text));
      return out;
    } catch (e) {
      console.error("[parseResumeTextGuest] error:", e);
      throw toPlainError(e, "Parse failed");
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