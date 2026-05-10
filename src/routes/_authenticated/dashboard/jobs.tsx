import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { fetchJobs } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Briefcase, MapPin, Loader2, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/jobs")({ component: Jobs });

type Job = { id: string; title: string | null; company: string | null; location: string | null; url: string | null; is_remote: boolean | null; score?: number; reason?: string };

function Jobs() {
  const fetchFn = useServerFn(fetchJobs);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);

  const loadCached = async () => {
    const { data: scores } = await supabase.from("job_scores").select("score, reason, job_id, jobs(*)").order("score", { ascending: false }).limit(50);
    if (scores) {
      setJobs(scores.map((s: any) => ({ ...s.jobs, score: s.score, reason: s.reason })));
    }
  };
  useEffect(() => { loadCached(); }, []);

  const refresh = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const out = await fetchFn({ data: { accessToken: session.access_token, country: "us" } });
      setJobs(out.jobs as Job[]);
      toast.success(`Found ${out.jobs.length} jobs`);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Job dashboard</h1>
          <p className="text-muted-foreground mt-1">Roles scored against your profile.</p>
        </div>
        <Button onClick={refresh} disabled={loading}>{loading ? <><Loader2 className="size-4 animate-spin" /> Fetching…</> : "Refresh jobs"}</Button>
      </div>
      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-16 text-center text-muted-foreground">
          <Briefcase className="size-10 mx-auto mb-4 opacity-50" />
          <p>No jobs yet. Click <strong>Refresh jobs</strong> to pull listings matched to your profile.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((j) => <JobCard key={j.id} job={j} />)}
        </div>
      )}
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  const score = job.score ?? 0;
  const tone = score >= 70 ? "bg-success/20 text-success border-success/30" : score >= 40 ? "bg-warning/20 text-warning border-warning/30" : "bg-muted text-muted-foreground border-border";
  const label = score >= 70 ? "High" : score >= 40 ? "Medium" : "Low";
  return (
    <div className="rounded-2xl border border-border p-6 hover:border-primary/40 transition" style={{ background: "var(--gradient-card)" }}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold text-lg truncate">{job.title}</h3>
          <p className="text-sm text-muted-foreground">{job.company}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            {job.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{job.location}</span>}
            {job.is_remote && <Badge variant="outline" className="text-xs">Remote</Badge>}
          </div>
          {job.reason && <p className="text-sm text-muted-foreground mt-3 italic">"{job.reason}"</p>}
        </div>
        <Badge className={`shrink-0 ${tone}`} variant="outline">{label} · {score}</Badge>
      </div>
      <div className="mt-4 flex gap-2">
        {job.url && <Button asChild size="sm" variant="outline"><a href={job.url} target="_blank" rel="noreferrer">View <ExternalLink className="size-3" /></a></Button>}
      </div>
    </div>
  );
}