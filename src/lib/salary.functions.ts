import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";

const Input = z.object({
  accessToken: z.string().min(10),
  country: z.string().length(2).default("us"),
  title: z.string().min(2),
  description: z.string().optional(),
});

export const estimateSalary = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { userId, supabase } = await getUserFromToken(data.accessToken);
    const { data: profile } = await supabase.from("profiles").select("subscription_tier").eq("id", userId).single();
    if (profile?.subscription_tier !== "premium") {
      throw new Error("Premium feature — upgrade to estimate salaries.");
    }
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    if (!appId || !appKey) throw new Error("Adzuna keys not configured");

    // Adzuna jobsworth only accepts title + description (country goes in the URL path).
    const description = (data.description?.trim() || data.title).slice(0, 4000);
    const params = new URLSearchParams();
    params.set("app_id", appId);
    params.set("app_key", appKey);
    params.set("title", data.title.slice(0, 200));
    params.set("description", description);
    params.set("content-type", "application/json");

    const url = `https://api.adzuna.com/v1/api/jobs/${data.country}/jobsworth?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) {
      const text = await r.text();
      console.error("Adzuna jobsworth error", r.status, text.slice(0, 300));
      return { predicted: 0, error: `We couldn't estimate this role right now (status ${r.status}). Try a different title or add a few skills.` as string };
    }
    const json = await r.json();
    const predicted: number = typeof json === "number" ? json : (json?.value ?? json?.salary ?? 0);
    return { predicted, error: null as string | null };
  });
