import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";

const Input = z.object({
  accessToken: z.string().min(10),
  title: z.string().min(2),
  location: z.string().min(2),
  yearsExperience: z.number().min(0).max(60),
  skills: z.string().optional(),
});

export const estimateSalary = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { userId, supabase } = await getUserFromToken(data.accessToken);
    const { data: profile } = await supabase.from("profiles").select("subscription_tier").eq("id", userId).single();
    if (profile?.subscription_tier !== "premium") {
      throw new Error("Premium feature — upgrade to estimate salaries.");
    }

    const prompt = `You are a compensation analyst with deep knowledge of current global labor market salary data (2024-2025). Estimate the realistic annual base salary for the role below, accounting for location-specific market rates, cost of living, and seniority signals.

Role: ${data.title}
Location: ${data.location}
Years of experience: ${data.yearsExperience}
Key skills: ${data.skills?.trim() || "(not specified)"}

Return ONLY a JSON object with this exact shape:
{
  "currency": "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "INR" | etc (ISO code matching the location),
  "low": <integer, 25th percentile annual base>,
  "median": <integer, 50th percentile annual base>,
  "high": <integer, 75th percentile annual base>,
  "rationale": "<one sentence, max 25 words, explaining the range with location + experience context>"
}

Use the local currency of the location. No commentary outside JSON.`;

    try {
      const out = await callAIJson<{ currency: string; low: number; median: number; high: number; rationale: string }>(prompt);
      return { ...out, error: null as string | null };
    } catch (e: any) {
      return { currency: "USD", low: 0, median: 0, high: 0, rationale: "", error: e?.message || "Could not estimate salary" };
    }
  });
