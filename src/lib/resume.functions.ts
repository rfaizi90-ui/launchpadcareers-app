import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { TAILOR_PROMPT } from "./prompts";
import type { ResumeData } from "./resume-types";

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
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    await getUserFromToken(data.accessToken);
    const out = await callAIJson<TailorOutput>(TAILOR_PROMPT(data.resumeContent, data.jobDescription));
    return out;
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
  .inputValidator((d: unknown) => ParseInput.parse(d))
  .handler(async ({ data }) => {
    await getUserFromToken(data.accessToken);
    const out = await callAIJson<ResumeData>(PARSE_PROMPT(data.text));
    return out;
  });

const ParseGuestInput = z.object({
  text: z.string().min(20).max(40000),
});

// Public, unauthenticated parser used by the guest /resume-builder.
// No DB writes, just an AI call to extract structured resume JSON.
export const parseResumeTextGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ParseGuestInput.parse(d))
  .handler(async ({ data }) => {
    const out = await callAIJson<ResumeData>(PARSE_PROMPT(data.text));
    return out;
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
  .inputValidator((d: unknown) => MilestonesInput.parse(d))
  .handler(async ({ data }) => {
    await getUserFromToken(data.accessToken);
    const out = await callAIJson<{ milestones: ExtractedMilestone[] }>(MILESTONES_PROMPT(data.text));
    return out.milestones || [];
  });