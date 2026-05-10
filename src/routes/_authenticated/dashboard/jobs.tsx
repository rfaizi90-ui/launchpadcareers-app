import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { fetchJobs } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Briefcase, MapPin, Loader2, ExternalLink, Search, SlidersHorizontal } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/jobs")({ component: Jobs });

type Job = { id: string; title: string | null; company: string | null; location: string | null; url: string | null; is_remote: boolean | null; score?: number; reason?: string };

type Filters = {
  what: string;
  where: string;
  skills: string;
  exclude: string;
  experience: string; // junior | mid | senior | "" -> appended to what
  distance_km: string;
  salary_min: string;
  salary_max: string;
  max_days_old: string;
  sort_by: "relevance" | "date" | "salary";
  country: string;
  full_time: boolean;
  part_time: boolean;
  contract: boolean;
  permanent: boolean;
  remote_only: boolean;
};

const defaultFilters: Filters = {
  what: "",
  where: "",
  skills: "",
  exclude: "",
  experience: "",
  distance_km: "",
  salary_min: "",
  salary_max: "",
  max_days_old: "30",
  sort_by: "relevance",
  country: "us",
  full_time: false,
  part_time: false,
  contract: false,
  permanent: false,
  remote_only: false,
};

function Jobs() {
  const fetchFn = useServerFn(fetchJobs);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const loadCached = async () => {
    const { data: scores } = await supabase.from("job_scores").select("score, reason, job_id, jobs(*)").order("score", { ascending: false }).limit(50);
    if (scores) {
      setJobs(scores.map((s: any) => ({ ...s.jobs, score: s.score, reason: s.reason })));
    }
  };
  useEffect(() => { loadCached(); }, []);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const whatWithExp = [filters.experience, filters.what].filter(Boolean).join(" ").trim();
      const out = await fetchFn({
        data: {
          accessToken: session.access_token,
          country: filters.country || "us",
          what: whatWithExp || undefined,
          where: filters.where || undefined,
          skills: filters.skills || undefined,
          exclude: filters.exclude || undefined,
          distance_km: filters.distance_km ? Number(filters.distance_km) : undefined,
          salary_min: filters.salary_min ? Number(filters.salary_min) : undefined,
          salary_max: filters.salary_max ? Number(filters.salary_max) : undefined,
          max_days_old: filters.max_days_old ? Number(filters.max_days_old) : undefined,
          sort_by: filters.sort_by,
          full_time: filters.full_time || undefined,
          part_time: filters.part_time || undefined,
          contract: filters.contract || undefined,
          permanent: filters.permanent || undefined,
          remote_only: filters.remote_only || undefined,
          results_per_page: 30,
        },
      });
      setJobs(out.jobs as Job[]);
      toast.success(`Found ${out.jobs.length} jobs`);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  };

  const update = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Job dashboard</h1>
          <p className="text-muted-foreground mt-1">Search Adzuna and score roles against your profile.</p>
        </div>
      </div>

      <form onSubmit={search} className="rounded-2xl border border-border p-6 mb-8 space-y-4" style={{ background: "var(--gradient-card)" }}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Field label="Job title / keywords">
            <Input value={filters.what} onChange={(e) => update("what", e.target.value)} placeholder="e.g. product designer" />
          </Field>
          <Field label="Location">
            <Input value={filters.where} onChange={(e) => update("where", e.target.value)} placeholder="City, state, or country" />
          </Field>
          <Field label="Experience">
            <Select value={filters.experience || "any"} onValueChange={(v) => update("experience", v === "any" ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any</SelectItem>
                <SelectItem value="intern">Intern</SelectItem>
                <SelectItem value="junior">Junior</SelectItem>
                <SelectItem value="mid">Mid-level</SelectItem>
                <SelectItem value="senior">Senior</SelectItem>
                <SelectItem value="lead">Lead / Principal</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Skills (comma separated)">
            <Input value={filters.skills} onChange={(e) => update("skills", e.target.value)} placeholder="figma, react, sql" />
          </Field>
        </div>

        {showAdvanced && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-border">
            <Field label="Exclude keywords">
              <Input value={filters.exclude} onChange={(e) => update("exclude", e.target.value)} placeholder="e.g. crypto, sales" />
            </Field>
            <Field label="Min salary">
              <Input type="number" value={filters.salary_min} onChange={(e) => update("salary_min", e.target.value)} placeholder="80000" />
            </Field>
            <Field label="Max salary">
              <Input type="number" value={filters.salary_max} onChange={(e) => update("salary_max", e.target.value)} placeholder="200000" />
            </Field>
            <Field label="Distance (km)">
              <Input type="number" value={filters.distance_km} onChange={(e) => update("distance_km", e.target.value)} placeholder="25" />
            </Field>
            <Field label="Posted within (days)">
              <Input type="number" value={filters.max_days_old} onChange={(e) => update("max_days_old", e.target.value)} placeholder="30" />
            </Field>
            <Field label="Sort by">
              <Select value={filters.sort_by} onValueChange={(v: any) => update("sort_by", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevance</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="salary">Salary</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Country">
              <Select value={filters.country} onValueChange={(v) => update("country", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="us">United States</SelectItem>
                  <SelectItem value="gb">United Kingdom</SelectItem>
                  <SelectItem value="ca">Canada</SelectItem>
                  <SelectItem value="au">Australia</SelectItem>
                  <SelectItem value="de">Germany</SelectItem>
                  <SelectItem value="fr">France</SelectItem>
                  <SelectItem value="nl">Netherlands</SelectItem>
                  <SelectItem value="in">India</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="lg:col-span-4 flex flex-wrap gap-5 pt-1">
              <Toggle label="Remote only" checked={filters.remote_only} onChange={(v) => update("remote_only", v)} />
              <Toggle label="Full-time" checked={filters.full_time} onChange={(v) => update("full_time", v)} />
              <Toggle label="Part-time" checked={filters.part_time} onChange={(v) => update("part_time", v)} />
              <Toggle label="Contract" checked={filters.contract} onChange={(v) => update("contract", v)} />
              <Toggle label="Permanent" checked={filters.permanent} onChange={(v) => update("permanent", v)} />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowAdvanced((s) => !s)}>
            <SlidersHorizontal className="size-4" /> {showAdvanced ? "Hide" : "More"} filters
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setFilters(defaultFilters)} disabled={loading}>Reset</Button>
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="size-4 animate-spin" /> Searching…</> : <><Search className="size-4" /> Search jobs</>}
            </Button>
          </div>
        </div>
      </form>

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-16 text-center text-muted-foreground">
          <Briefcase className="size-10 mx-auto mb-4 opacity-50" />
          <p>No jobs yet. Use the filters above and click <strong>Search jobs</strong>.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((j) => <JobCard key={j.id} job={j} />)}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm cursor-pointer">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(Boolean(v))} />
      {label}
    </label>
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