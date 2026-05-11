import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery } from "@tanstack/react-query";
import { searchJobs, type TheirStackJob } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Loader2, ExternalLink, Search, Building2, X } from "lucide-react";
import { suggestLocations } from "@/lib/locations";

export const Route = createFileRoute("/_authenticated/dashboard/jobs")({ component: Jobs });

const LIMIT = 20;
const SENIORITIES = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "staff", label: "Staff" },
  { value: "lead", label: "Lead" },
  { value: "principal", label: "Principal" },
  { value: "director", label: "Director" },
  { value: "executive", label: "Executive" },
];
const EMPLOYMENT = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "temporary", label: "Temporary" },
];

type Filters = {
  query: string;
  remote: "any" | "remote" | "onsite";
  location: string;
  seniority: string[];
  employment: string[];
};

const defaults: Filters = { query: "", remote: "any", location: "", seniority: [], employment: [] };

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

function Jobs() {
  const fetchFn = useServerFn(searchJobs);
  const [filters, setFilters] = useState<Filters>(defaults);
  const [openJob, setOpenJob] = useState<TheirStackJob | null>(null);
  const debouncedFilters = useDebounced(filters, 300);

  const queryKey = useMemo(() => ["jobs", debouncedFilters], [debouncedFilters]);

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey,
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const out = await fetchFn({
        data: {
          query: debouncedFilters.query,
          remote: debouncedFilters.remote,
          location: debouncedFilters.location,
          seniority: debouncedFilters.seniority,
          employment: debouncedFilters.employment,
          offset: pageParam as number,
          limit: LIMIT,
        },
        signal,
      });
      return { ...out, offset: pageParam as number };
    },
    getNextPageParam: (last) => (last.jobs.length === LIMIT ? (last as any).offset + LIMIT : undefined),
    staleTime: 30_000,
  });

  const jobs = useMemo(() => data?.pages.flatMap((p) => p.jobs) ?? [], [data]);

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sentinel.current) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
    }, { rootMargin: "400px" });
    obs.observe(sentinel.current);
    return () => obs.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const update = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));
  const toggleArr = (k: "seniority" | "employment", v: string) =>
    setFilters((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Job dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Live results powered by TheirStack — posted in the last 15 days.</p>
      </div>

      <div className="rounded-2xl border border-border p-5 md:p-6 mb-6 space-y-4" style={{ background: "var(--gradient-card)" }}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Field label="Job title">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input className="pl-9" value={filters.query} onChange={(e) => update("query", e.target.value)} placeholder="e.g. product manager" />
            </div>
          </Field>
          <Field label="Location">
            <LocationAutocomplete value={filters.location} onChange={(v) => update("location", v)} />
          </Field>
          <Field label="Work type">
            <Select value={filters.remote} onValueChange={(v: any) => update("remote", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any</SelectItem>
                <SelectItem value="remote">Remote only</SelectItem>
                <SelectItem value="onsite">Onsite only</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="button" variant="outline" className="w-full" onClick={() => setFilters(defaults)}>
              Reset filters
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border">
          <Field label="Seniority">
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
              {SENIORITIES.map((s) => (
                <Toggle key={s.value} label={s.label} checked={filters.seniority.includes(s.value)} onChange={() => toggleArr("seniority", s.value)} />
              ))}
            </div>
          </Field>
          <Field label="Employment type">
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
              {EMPLOYMENT.map((e) => (
                <Toggle key={e.value} label={e.label} checked={filters.employment.includes(e.value)} onChange={() => toggleArr("employment", e.value)} />
              ))}
            </div>
          </Field>
        </div>
      </div>

      {error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : isLoading ? (
        <SkeletonList />
      ) : jobs.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4">
            {jobs.map((j) => <JobCard key={j.id} job={j} onView={() => setOpenJob(j)} />)}
          </div>
          <div ref={sentinel} className="h-10" />
          {isFetchingNextPage && (
            <div className="flex justify-center py-6 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
          {!hasNextPage && jobs.length > 0 && (
            <p className="text-center text-xs text-muted-foreground py-6">You've reached the end of the results.</p>
          )}
        </>
      )}

      {isFetching && !isLoading && !isFetchingNextPage && (
        <div className="fixed bottom-4 right-4 bg-background border border-border rounded-full px-3 py-1.5 text-xs flex items-center gap-2 shadow-lg">
          <Loader2 className="size-3 animate-spin" /> Updating
        </div>
      )}

      {openJob && <JobDetailDrawer job={openJob} onClose={() => setOpenJob(null)} />}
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

function formatPosted(d: string | null): string {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "";
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function JobCard({ job, onView }: { job: TheirStackJob; onView: () => void }) {
  return (
    <div className="rounded-2xl border border-border p-5 hover:border-primary/40 transition" style={{ background: "var(--gradient-card)" }}>
      <div className="flex gap-4 items-start">
        <div className="size-12 shrink-0 rounded-lg bg-muted flex items-center justify-center overflow-hidden border border-border">
          {job.companyLogo ? (
            <img src={job.companyLogo} alt="" className="size-full object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
          ) : (
            <Building2 className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-base sm:text-lg break-words leading-snug">{job.title}</h3>
          {job.company && <p className="text-sm text-muted-foreground break-words">{job.company}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
            {job.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{job.location}</span>}
            {job.remote && <Badge variant="outline" className="text-xs">Remote</Badge>}
            {job.salary && <span>{job.salary}</span>}
            {job.postedAt && <span>{formatPosted(job.postedAt)}</span>}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onView}>View details</Button>
        {job.url && (
          <Button asChild size="sm">
            <a href={job.url} target="_blank" rel="noreferrer">Apply <ExternalLink className="size-3" /></a>
          </Button>
        )}
      </div>
    </div>
  );
}

function JobDetailDrawer({ job, onClose }: { job: TheirStackJob; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <aside className="w-full max-w-xl bg-background border-l border-border shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-background border-b border-border px-6 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold truncate">{job.title}</h2>
            <p className="text-sm text-muted-foreground truncate">
              {job.company}{job.location ? ` • ${job.location}` : ""}
            </p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            {job.remote && <Badge variant="outline">Remote</Badge>}
            {job.salary && <Badge variant="outline">{job.salary}</Badge>}
            {job.postedAt && <Badge variant="outline">{formatPosted(job.postedAt)}</Badge>}
          </div>
          {job.url && (
            <Button asChild>
              <a href={job.url} target="_blank" rel="noreferrer">Apply on company site <ExternalLink className="size-3" /></a>
            </Button>
          )}
          {job.companyDescription && (
            <div>
              <h3 className="font-medium text-sm mb-1">About {job.company}</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{job.companyDescription}</p>
            </div>
          )}
          <div>
            <h3 className="font-medium text-sm mb-1">Job description</h3>
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {job.description || "No description provided."}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="grid gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border p-5 animate-pulse" style={{ background: "var(--gradient-card)" }}>
          <div className="flex gap-4">
            <div className="size-12 rounded-lg bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-muted rounded w-2/3" />
              <div className="h-3 bg-muted rounded w-1/3" />
              <div className="h-3 bg-muted rounded w-1/2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
      <img src="/brand/spot/search.svg" alt="" className="size-24 mx-auto mb-4 select-none" draggable={false} />
      <p>No jobs match these filters. Try broadening your search.</p>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-8 text-center">
      <p className="text-sm text-destructive mb-3">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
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
        placeholder="City, region, or country"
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
