import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";
import { callAIJson } from "./ai.server";
import { SCORE_PROMPT } from "./prompts";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const FetchInput = z.object({
  accessToken: z.string().min(10),
  country: z.string().length(2).default("us"),
  what: z.string().optional(),
  whatPhrase: z.string().optional(),
  where: z.string().optional(),
  skills: z.string().optional(), // comma-separated, mapped to what_and
  exclude: z.string().optional(), // comma-separated, mapped to what_exclude
  distance_km: z.number().int().positive().max(500).optional(),
  salary_min: z.number().int().nonnegative().optional(),
  salary_max: z.number().int().nonnegative().optional(),
  full_time: z.boolean().optional(),
  part_time: z.boolean().optional(),
  contract: z.boolean().optional(),
  permanent: z.boolean().optional(),
  max_days_old: z.number().int().positive().max(365).optional(),
  sort_by: z.enum(["relevance", "date", "salary"]).optional(),
  remote_only: z.boolean().optional(),
  results_per_page: z.number().int().min(1).max(50).default(20),
});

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

    const where = (data.where?.trim() ?? profile.location_preference ?? "").toString();
    const country = data.country;

    // Build the shared param set (everything except keyword targeting).
    const buildParams = () => {
      const params = new URLSearchParams();
      params.set("app_id", appId);
      params.set("app_key", appKey);
      params.set("results_per_page", String(data.results_per_page));
      params.set("content-type", "application/json");
      if (where) params.set("where", where);
      if (data.skills?.trim()) params.set("what_and", data.skills.trim().replace(/,\s*/g, " "));
      if (data.exclude?.trim()) params.set("what_exclude", data.exclude.trim().replace(/,\s*/g, " "));
      if (data.distance_km) params.set("distance", String(data.distance_km));
      if (data.salary_min) params.set("salary_min", String(data.salary_min));
      if (data.salary_max) params.set("salary_max", String(data.salary_max));
      if (data.full_time) params.set("full_time", "1");
      if (data.part_time) params.set("part_time", "1");
      if (data.contract) params.set("contract", "1");
      if (data.permanent) params.set("permanent", "1");
      if (data.max_days_old) params.set("max_days_old", String(data.max_days_old));
      if (data.sort_by) params.set("sort_by", data.sort_by);
      return params;
    };

    const callAdzuna = async (keyword: { what?: string; whatPhrase?: string }): Promise<AdzunaJob[]> => {
      const params = buildParams();
      if (keyword.whatPhrase) params.set("what_phrase", keyword.whatPhrase);
      else if (keyword.what) params.set("what", keyword.what);
      const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?${params.toString()}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Adzuna error ${r.status}`);
      const adz = (await r.json()) as { results?: AdzunaJob[] };
      return adz.results ?? [];
    };

    // Decide query strategy:
    // 1. Explicit whatPhrase from caller → single phrase-matched call.
    // 2. Explicit what from caller (generic UI search) → single OR-matched call (fallback).
    // 3. Otherwise → up to 3 separate phrase-matched calls, one per target_title.
    let results: AdzunaJob[] = [];
    if (data.whatPhrase?.trim()) {
      results = await callAdzuna({ whatPhrase: data.whatPhrase.trim() });
    } else if (data.what?.trim()) {
      results = await callAdzuna({ what: data.what.trim() });
    } else {
      const titles = ((profile.target_titles as string[] | null) ?? [])
        .map((t) => t?.trim())
        .filter(Boolean)
        .slice(0, 3);
      const queries = titles.length ? titles : ["software engineer"];
      const batches = await Promise.all(queries.map((t) => callAdzuna({ whatPhrase: t })));
      const seen = new Set<string>();
      for (const batch of batches) {
        for (const j of batch) {
          const key = `adzuna:${j.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          results.push(j);
        }
      }
    }

    if (data.remote_only) {
      results = results.filter(
        (j) => /remote/i.test(j.description || "") || /remote/i.test(j.title || "")
      );
    }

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

    let jobs: any[] = [];
    if (rows.length) {
      const { error: upsertErr } = await supabaseAdmin
        .from("jobs")
        .upsert(rows, { onConflict: "external_id" });
      if (upsertErr) console.error("jobs upsert failed", upsertErr);
      const externalIds = rows.map((r) => r.external_id);
      const { data: jobsRows, error: selErr } = await supabaseAdmin
        .from("jobs")
        .select("*")
        .in("external_id", externalIds);
      if (selErr) console.error("jobs select failed", selErr);
      jobs = jobsRows ?? [];
    }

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