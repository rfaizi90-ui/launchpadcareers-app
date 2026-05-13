import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useRef, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { estimateSalary } from "@/lib/salary.functions";
import { suggestLocations } from "@/lib/locations";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, DollarSign, Sparkles, MapPin } from "lucide-react";
import { toast } from "sonner";
import { usePremium } from "@/hooks/use-premium";

export const Route = createFileRoute("/_authenticated/dashboard/salary")({ component: SalaryEstimator });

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
        required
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

function SalaryEstimator() {
  const fn = useServerFn(estimateSalary);
  const premium = usePremium();
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [years, setYears] = useState("3");
  const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ currency: string; low: number; median: number; high: number; rationale: string } | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in required");
      const out = await fn({
        data: {
          accessToken: session.access_token,
          title,
          location,
          yearsExperience: Number(years) || 0,
          skills: skills || undefined,
        },
      });
      if (out.error) {
        toast.error(out.error);
        return;
      }
      setResult({ currency: out.currency, low: out.low, median: out.median, high: out.high, rationale: out.rationale });
    } catch (e: any) {
      toast.error(e.message || "Could not estimate salary");
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number, currency: string) => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
    } catch {
      return `${currency} ${n.toLocaleString()}`;
    }
  };

  if (premium === null) return null;
  if (!premium) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto text-center">
        <img src="/brand/spot/rocket.svg" alt="" className="size-28 mx-auto mb-5 select-none" draggable={false} />
        <h1 className="text-3xl font-semibold">Salary Estimator</h1>
        <p className="text-muted-foreground mt-2 mb-6">Predict market salary for any role using live data. Premium feature.</p>
        <Link to="/dashboard/settings"><Button>Upgrade to premium</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-3xl font-semibold tracking-tight font-serif">Salary Estimator</h1>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border-2 border-ink bg-butter">Premium</span>
      </div>
      <p className="text-muted-foreground mb-8">
        Tell us the role, where you'd be working, and your experience — we'll estimate a realistic salary range.
      </p>

      <form onSubmit={run} className="brand-card p-6 space-y-4">
        <div>
          <Label className="text-xs">Job title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Product Designer" required />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Location</Label>
            <LocationAutocomplete value={location} onChange={setLocation} />
          </div>
          <div>
            <Label className="text-xs">Years of experience</Label>
            <Input type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} required />
          </div>
        </div>
        <div>
          <Label className="text-xs">Specific skills <span className="text-ink/50 font-normal">(optional)</span></Label>
          <Textarea value={skills} onChange={(e) => setSkills(e.target.value)} rows={4} placeholder="e.g. Figma, design systems, prototyping, user research" />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={loading || !title || !location}>
            {loading ? <><Loader2 className="size-4 animate-spin" /> Estimating…</> : <><Sparkles className="size-4" /> Estimate salary</>}
          </Button>
        </div>
      </form>

      {result && (
        <div className="brand-card p-8 mt-6 bg-[var(--mint)] relative overflow-hidden">
          <img src="/brand/spot/rocket.svg" alt="" aria-hidden="true" className="absolute -top-3 -right-3 size-24 opacity-90 rotate-12 pointer-events-none hidden sm:block" />
          <img src="/brand/spot/stars.svg" alt="" aria-hidden="true" className="absolute -bottom-4 -left-4 size-20 opacity-70 pointer-events-none hidden sm:block" />
          <div className="relative text-center">
            <p className="text-xs font-bold uppercase tracking-wider mb-2">Estimated annual base salary</p>
            <div className="flex items-center justify-center gap-2">
              <DollarSign className="size-8" />
              <span className="font-serif text-5xl font-semibold">{fmt(result.median, result.currency)}</span>
            </div>
            <p className="text-sm mt-3 text-ink/70">
              Range: <strong>{fmt(result.low, result.currency)}</strong> – <strong>{fmt(result.high, result.currency)}</strong>
            </p>
            {result.rationale && <p className="text-xs text-ink/60 mt-4 max-w-lg mx-auto">{result.rationale}</p>}
            <p className="text-[10px] text-ink/50 mt-3 uppercase tracking-wider">AI estimate. Actual offers vary.</p>
          </div>
        </div>
      )}
    </div>
  );
}
