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

    const params = new URLSearchParams();
    params.set("app_id", appId);
    params.set("app_key", appKey);
    params.set("title", data.title);
    params.set("description", data.description);
    if (data.location0) params.set("location0", data.location0);
    if (data.location1) params.set("location1", data.location1);
    params.set("content-type", "application/json");

    const url = `https://api.adzuna.com/v1/api/jobs/${data.country}/jobsworth?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) {
      const t = await r.text();
      throw new Error(`Adzuna jobsworth error ${r.status}: ${t.slice(0, 200)}`);
    }
    const json = await r.json();
    // Adzuna jobsworth returns a number (predicted salary) or { value }
    const predicted: number = typeof json === "number" ? json : (json?.value ?? json?.salary ?? 0);
    return { predicted, raw: json };
  });
