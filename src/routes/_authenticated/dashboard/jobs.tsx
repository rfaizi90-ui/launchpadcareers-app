import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { fetchJobs } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Briefcase, MapPin, Loader2, ExternalLink, Search, SlidersHorizontal, BellPlus, X } from "lucide-react";
import { inferCountry, suggestLocations } from "@/lib/locations";

export const Route = createFileRoute("/_authenticated/dashboard/jobs")({ component: Jobs });

type Job = { id: string; title: string | null; company: string | null; location: string | null; url: string | null; is_remote: boolean | null; description?: string | null; score?: number; reason?: string };

type Filters = {
  what: string;
  where: string;
  skills: string;
  exclude: string;
  experience: string;
  distance_km: string;
  salary_min: string;
  salary_max: string;
  max_days_old: string;
  sort_by: "relevance" | "date" | "salary";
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
  const [openJob, setOpenJob] = useState<Job | null>(null);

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
      const country = inferCountry(filters.where, "us");
      const out = await fetchFn({
        data: {
          accessToken: session.access_token,
          country,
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
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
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
            <LocationAutocomplete value={filters.where} onChange={(v) => update("where", v)} />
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

        <div className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-2 w-fit">
          <Switch checked={filters.remote_only} onCheckedChange={(v) => update("remote_only", v)} id="remote-toggle" />
          <Label htmlFor="remote-toggle" className="cursor-pointer">Remote only</Label>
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
            <div className="lg:col-span-4 flex flex-wrap gap-5 pt-1">
              <Toggle label="Full-time" checked={filters.full_time} onChange={(v) => update("full_time", v)} />
              <Toggle label="Part-time" checked={filters.part_time} onChange={(v) => update("part_time", v)} />
              <Toggle label="Contract" checked={filters.contract} onChange={(v) => update("contract", v)} />
              <Toggle label="Permanent" checked={filters.permanent} onChange={(v) => update("permanent", v)} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowAdvanced((s) => !s)}>
            <SlidersHorizontal className="size-4" /> {showAdvanced ? "Hide" : "More"} filters
          </Button>
          <div className="flex flex-wrap gap-2">
            <SaveAlertDialog filters={filters} />
            <Button type="button" variant="outline" onClick={() => setFilters(defaultFilters)} disabled={loading}>Reset</Button>
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="size-4 animate-spin" /> Searching…</> : <><Search className="size-4" /> Search jobs</>}
            </Button>
          </div>
        </div>
      </form>

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          <img src="/brand/spot/search.svg" alt="" className="size-24 mx-auto mb-4 select-none" draggable={false} />
          <p>No jobs yet. Tweak the filters above and hit <strong className="text-foreground">Search jobs</strong>.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((j) => <JobCard key={j.id} job={j} onView={() => setOpenJob(j)} />)}
        </div>
      )}

      {openJob && (
        <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true">
          <div className="flex-1 bg-ink/40" onClick={() => setOpenJob(null)} />
          <aside className="w-full max-w-xl bg-background border-l-2 border-ink shadow-2xl overflow-y-auto">
            <div className="sticky top-0 bg-background border-b-2 border-ink px-6 py-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-serif text-xl font-semibold truncate">{openJob.title}</h2>
                <p className="text-sm text-muted-foreground truncate">{openJob.company}{openJob.location ? ` • ${openJob.location}` : ""}</p>
              </div>
              <button onClick={() => setOpenJob(null)} className="p-1 hover:bg-muted rounded" aria-label="Close"><X className="size-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              {openJob.url && (
                <Button asChild size="sm"><a href={openJob.url} target="_blank" rel="noreferrer">Open original posting <ExternalLink className="size-3" /></a></Button>
              )}
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {openJob.description || "No description available for this role."}
              </div>
            </div>
          </aside>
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

function LocationAutocomplete({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const suggestions = useMemo(() => suggestLocations(value, 8), [value]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const pick = (label: string) => { onChange(label); setOpen(false); };

  return (
    <div className="relative" ref={wrapperRef}>
      <Input
        value={value}
        placeholder="Start typing a city or country…"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHighlight(0); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || suggestions.length === 0) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, suggestions.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(suggestions[highlight].label); }
          else if (e.key === "Escape") setOpen(false);
        }}
        autoComplete="off"
      />
      {open && suggestions.length > 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-popover shadow-lg max-h-72 overflow-auto">
          {suggestions.map((s, i) => (
            <button
              type="button"
              key={s.label}
              onMouseDown={(e) => { e.preventDefault(); pick(s.label); }}
              onMouseEnter={() => setHighlight(i)}
              className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 ${i === highlight ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"}`}
            >
              <MapPin className="size-3 text-muted-foreground" /> {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SaveAlertDialog({ filters }: { filters: Filters }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const auto = [filters.what, filters.where].filter(Boolean).join(" — ") || "My job alert";
      setName(auto);
    }
  }, [open, filters.what, filters.where]);

  const save = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in required");
      const { error } = await supabase.from("job_alerts").insert({
        user_id: user.id, name: name.trim() || "My job alert",
        filters: filters as any, frequency,
      } as any);
      if (error) throw error;
      toast.success("Job alert saved");
      setOpen(false);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline"><BellPlus className="size-4" /> Save as alert</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create job alert</DialogTitle>
          <DialogDescription>
            We'll email you new matches for this exact search at the frequency you choose. You can manage alerts anytime in your Profile.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Alert name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Frequency</Label>
            <Select value={frequency} onValueChange={(v: any) => setFrequency(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Create alert"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function JobCard({ job, onView }: { job: Job; onView: () => void }) {
  return (
    <div className="rounded-2xl border border-border p-5 sm:p-6 hover:border-primary/40 transition overflow-hidden min-w-0" style={{ background: "var(--gradient-card)" }}>
      <div className="min-w-0">
        <h3 className="font-semibold text-lg break-words">{job.title}</h3>
        <p className="text-sm text-muted-foreground break-words">{job.company}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
          {job.location && <span className="inline-flex items-center gap-1 min-w-0 break-words"><MapPin className="size-3 shrink-0" />{job.location}</span>}
          {job.is_remote && <Badge variant="outline" className="text-xs">Remote</Badge>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onView}>View</Button>
        {job.url && <Button asChild size="sm" variant="ghost"><a href={job.url} target="_blank" rel="noreferrer">Original <ExternalLink className="size-3" /></a></Button>}
      </div>
    </div>
  );
}