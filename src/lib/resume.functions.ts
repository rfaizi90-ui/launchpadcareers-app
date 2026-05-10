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