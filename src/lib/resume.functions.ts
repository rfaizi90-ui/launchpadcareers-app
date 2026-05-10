import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { TAILOR_PROMPT } from "./prompts";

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