import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { SCORE_PROMPT } from "./prompts";

const FetchInput = z.object({ accessToken: z.string().min(10), country: z.string().length(2).default("us") });

type AdzunaJob = {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  description?: string;
  redirect_url?: string;
  salary_min?: number;
  salary_max?: number;
  created?: string;
};

export const fetchJobs = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => FetchInput.parse(d))
  .handler(async ({ data }) => {
    const { userId, supabase } = await getUserFromToken(data.accessToken);

    const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
    if (!profile) throw new Error("Profile not found");

    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    if (!appId || !appKey) throw new Error("Adzuna keys not configured");

    const what = (profile.target_titles?.[0] || "software engineer").toString();
    const where = profile.location_preference || "";
    const country = data.country;
    const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${appId}&app_key=${appKey}&what=${encodeURIComponent(what)}&where=${encodeURIComponent(where)}&results_per_page=20&content-type=application/json`;

    const r = await fetch(url);
    if (!r.ok) throw new Error(`Adzuna error ${r.status}`);
    const adz = (await r.json()) as { results?: AdzunaJob[] };
    const results = adz.results ?? [];

    // Upsert jobs and dedupe via external_id
    const rows = results.map((j) => ({
      external_id: `adzuna:${j.id}`,
      title: j.title || "",
      company: j.company?.display_name || "",
      location: j.location?.display_name || "",
      description: j.description || "",
      url: j.redirect_url || "",
      salary_min: j.salary_min ? Math.round(j.salary_min) : null,
      salary_max: j.salary_max ? Math.round(j.salary_max) : null,
      is_remote: /remote/i.test(j.description || "") || /remote/i.test(j.title || ""),
      source: "adzuna",
      posted_at: j.created || null,
    }));

    if (rows.length) {
      await supabase.from("jobs").upsert(rows, { onConflict: "external_id", ignoreDuplicates: true });
    }

    const externalIds = rows.map((r) => r.external_id);
    const { data: jobsRows } = await supabase.from("jobs").select("*").in("external_id", externalIds);
    const jobs = jobsRows ?? [];

    // Score each via AI (in parallel, capped)
    const profileForAI = {
      titles: profile.target_titles,
      seniority: profile.seniority,
      experience_years: profile.experience_years,
      skills: profile.skills,
      industries: profile.industries,
      remote: profile.remote_preference,
      salary: [profile.salary_min, profile.salary_max],
    };

    const scored = await Promise.all(
      jobs.map(async (job) => {
        try {
          const out = await callAIJson<{ score: number; reason: string }>(
            SCORE_PROMPT(profileForAI, { title: job.title || "", company: job.company || "", description: job.description || "" })
          );
          await supabase.from("job_scores").upsert({
            user_id: userId,
            job_id: job.id,
            score: out.score,
            reason: out.reason,
          });
          return { ...job, score: out.score, reason: out.reason };
        } catch (e) {
          console.error("score failed", e);
          return { ...job, score: 0, reason: "Could not score" };
        }
      })
    );

    scored.sort((a, b) => (b.score || 0) - (a.score || 0));
    return { jobs: scored };
  });