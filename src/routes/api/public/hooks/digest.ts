import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const Route = createFileRoute("/api/public/hooks/digest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.DIGEST_SECRET;
        if (!expected) {
          console.error("[digest] DIGEST_SECRET not configured");
          return Response.json({ ok: false, error: "server_misconfigured" }, { status: 500 });
        }
        const authHeader = request.headers.get("authorization") ?? "";
        const presented = authHeader.startsWith("Bearer ")
          ? authHeader.slice("Bearer ".length).trim()
          : "";
        if (!presented || !timingSafeEqualStr(presented, expected)) {
          return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
        }

        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          { auth: { autoRefreshToken: false, persistSession: false } }
        );

        const { data: users, error } = await supabase
          .from("profiles")
          .select("id, full_name, target_titles")
          .eq("digest_enabled", true)
          .eq("onboarded", true);

        if (error) {
          return Response.json({ ok: false, error: error.message }, { status: 500 });
        }

        let processed = 0;
        for (const user of users || []) {
          const { data: scores } = await supabase
            .from("job_scores")
            .select("job_id, score, reason, jobs(title, company, location, url)")
            .eq("user_id", user.id)
            .order("score", { ascending: false })
            .limit(5);

          if (!scores || scores.length === 0) continue;

          const jobIds = scores.map((s) => s.job_id);
          await supabase.from("digest_log").insert({ user_id: user.id, job_ids: jobIds });
          // TODO: send email via Lovable Email once sender domain is configured.
          processed++;
        }

        return Response.json({ ok: true, processed, total: users?.length || 0 });
      },
    },
  },
});