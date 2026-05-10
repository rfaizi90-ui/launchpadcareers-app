import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getUserFromToken } from "./auth.server";

const Input = z.object({
  accessToken: z.string().min(10),
  country: z.string().length(2).default("us"),
  title: z.string().min(2),
  description: z.string().min(10),
  location0: z.string().optional(),
  location1: z.string().optional(),
});

export const estimateSalary = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    await getUserFromToken(data.accessToken);
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    if (!appId || !appKey) throw new Error("Adzuna keys not configured");

    // Adzuna jobsworth wants location0 = country name (e.g. "US"), location1 = state/region.
    const COUNTRY_NAMES: Record<string, string> = {
      us: "US", gb: "UK", ca: "Canada", au: "Australia", de: "Germany",
      fr: "France", nl: "Netherlands", in: "India", sg: "Singapore",
      za: "South Africa", nz: "New Zealand", at: "Austria", be: "Belgium",
      br: "Brazil", ch: "Switzerland", es: "Spain", it: "Italy",
      mx: "Mexico", pl: "Poland",
    };

    const params = new URLSearchParams();
    params.set("app_id", appId);
    params.set("app_key", appKey);
    params.set("title", data.title.slice(0, 200));
    params.set("description", data.description.slice(0, 4000));
    params.set("location0", COUNTRY_NAMES[data.country] ?? "US");
    if (data.location1) params.set("location1", data.location1);
    params.set("content-type", "application/json");

    const url = `https://api.adzuna.com/v1/api/jobs/${data.country}/jobsworth?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) {
      const text = await r.text();
      console.error("Adzuna jobsworth error", r.status, text.slice(0, 300));
      return { predicted: 0, error: `We couldn't estimate this role right now (status ${r.status}). Try a shorter description or a different location.` as string };
    }
    const json = await r.json();
    const predicted: number = typeof json === "number" ? json : (json?.value ?? json?.salary ?? 0);
    return { predicted, error: null as string | null };
  });
