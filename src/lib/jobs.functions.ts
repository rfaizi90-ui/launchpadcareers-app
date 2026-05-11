import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  query: z.string().optional().default(""),
  remote: z.enum(["any", "remote", "onsite"]).optional().default("any"),
  location: z.string().optional().default(""),
  seniority: z.array(z.string()).optional().default([]),
  employment: z.array(z.string()).optional().default([]),
  offset: z.number().int().min(0).default(0),
  limit: z.number().int().min(1).max(50).default(20),
});

export const searchJobs = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const key = process.env.THEIRSTACK_API_KEY;
    if (!key) throw new Error("THEIRSTACK_API_KEY not configured");

    const body: Record<string, unknown> = {
      limit: data.limit,
      offset: data.offset,
      posted_at_max_age_days: 15,
      job_title_or: data.query.trim() ? [data.query.trim()] : [],
      remote: data.remote === "remote" ? true : data.remote === "onsite" ? false : null,
      job_location_pattern_or: data.location.trim() ? [data.location.trim()] : [],
      job_seniority_or: data.seniority,
      employment_statuses_or: data.employment,
    };

    const res = await fetch("https://api.theirstack.com/v1/jobs/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`TheirStack ${res.status}: ${t.slice(0, 300)}`);
    }
    const json: any = await res.json();
    const raw: any[] = json?.data ?? json?.results ?? json?.jobs ?? [];

    const jobs = raw.map((j: any) => {
      const companyObj = j.company_object || j.company_obj || (typeof j.company === "object" ? j.company : null);
      const companyName = companyObj?.name || (typeof j.company === "string" ? j.company : null) || j.company_name || null;
      const logo = companyObj?.logo || j.company_logo || j.logo || null;
      const salary = j.salary_string || (j.min_annual_salary || j.max_annual_salary
        ? `${j.min_annual_salary ? "$" + Math.round(j.min_annual_salary).toLocaleString() : "?"}${j.max_annual_salary ? " - $" + Math.round(j.max_annual_salary).toLocaleString() : ""}${j.salary_currency && j.salary_currency !== "USD" ? " " + j.salary_currency : ""}`
        : null);
      return {
        id: String(j.id ?? j.job_id ?? j.url ?? `${companyName}-${j.job_title}-${j.date_posted ?? ""}`),
        title: j.job_title || j.title || "Untitled role",
        company: companyName,
        companyLogo: logo,
        location: j.location || j.short_location || j.long_location || null,
        remote: Boolean(j.remote),
        salary,
        postedAt: j.date_posted || j.posted_at || j.created_at || null,
        url: j.url || j.final_url || j.source_url || null,
        description: j.description || j.description_text || j.short_description || null,
        companyDescription: companyObj?.description || null,
      };
    });

    return { jobs, total: json?.metadata?.total_results ?? json?.total ?? null };
  });

export type TheirStackJob = Awaited<ReturnType<typeof searchJobs>>["jobs"][number];
