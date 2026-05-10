import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { RESPOND_PROMPT } from "./prompts";

const Input = z.object({
  accessToken: z.string().min(10),
  question: z.string().min(5).max(2000),
  jobTitle: z.string().min(1).max(200),
  company: z.string().min(1).max(200),
  jobDescription: z.string().max(20000).default(""),
  regenerate: z.boolean().default(false),
});

export type ResponseOutput = {
  response: string;
  milestone_used: string;
  angle: string;
  alternative: string;
};

export const generateResponse = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { userId, supabase } = await getUserFromToken(data.accessToken);

    const { data: profile } = await supabase.from("profiles").select("subscription_tier").eq("id", userId).single();
    if (profile?.subscription_tier !== "premium") {
      throw new Error("Premium feature — upgrade to draft application responses.");
    }

    const { data: milestones } = await supabase
      .from("milestones")
      .select("title, situation, action, result, skills_demonstrated")
      .eq("user_id", userId);

    if (!milestones || milestones.length === 0) {
      throw new Error("Add at least one milestone in your career bank first.");
    }

    const formatted = milestones
      .map(
        (m, i) =>
          `${i + 1}. ${m.title}\n   Situation: ${m.situation}\n   Action: ${m.action}\n   Result: ${m.result}\n   Skills: ${(m.skills_demonstrated || []).join(", ")}`
      )
      .join("\n\n");

    const suffix = data.regenerate ? "\n\nIMPORTANT: Use a different milestone or angle than the obvious choice." : "";
    const out = await callAIJson<ResponseOutput>(
      RESPOND_PROMPT({
        question: data.question,
        jobTitle: data.jobTitle,
        company: data.company,
        jobDescription: data.jobDescription,
        milestones: formatted,
      }) + suffix
    );
    return out;
  });