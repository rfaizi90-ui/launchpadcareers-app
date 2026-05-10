import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { estimateSalary } from "@/lib/salary.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, DollarSign, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { inferCountry } from "@/lib/locations";

export const Route = createFileRoute("/_authenticated/dashboard/salary")({ component: SalaryEstimator });

function SalaryEstimator() {
  const fn = useServerFn(estimateSalary);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in required");
      const country = inferCountry(location, "us");
      const parts = location.split(",").map((s) => s.trim()).filter(Boolean);
      // location1 should be a state/region — usually the second token (e.g. "San Francisco, CA, United States" → "CA").
      const location1 = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
      const out = await fn({
        data: {
          accessToken: session.access_token,
          country,
          title,
          description,
          location1: location1 || undefined,
        },
      });
      if (out.error) {
        toast.error(out.error);
        return;
      }
      setResult(out.predicted || 0);
    } catch (e: any) {
      toast.error(e.message || "Could not estimate salary");
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-3xl font-semibold tracking-tight font-serif">Salary Estimator</h1>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-[var(--sun)] text-cream">Beta</span>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border-2 border-ink bg-butter">Premium</span>
      </div>
      <p className="text-muted-foreground mb-8">
        Paste a job title and description — we'll predict the market salary using live data.
      </p>

      <form onSubmit={run} className="brand-card p-6 space-y-4">
        <div>
          <Label className="text-xs">Job title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Product Designer" required />
        </div>
        <div>
          <Label className="text-xs">Location</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="San Francisco, CA, United States" />
        </div>
        <div>
          <Label className="text-xs">Job description</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={8} placeholder="Paste the full job description here…" required />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={loading || !title || !description}>
            {loading ? <><Loader2 className="size-4 animate-spin" /> Estimating…</> : <><Sparkles className="size-4" /> Estimate salary</>}
          </Button>
        </div>
      </form>

      {result !== null && (
        <div className="brand-card p-8 mt-6 text-center bg-[var(--mint)]">
          <p className="text-xs font-bold uppercase tracking-wider mb-2">Predicted annual salary</p>
          <div className="flex items-center justify-center gap-2">
            <DollarSign className="size-8" />
            <span className="font-serif text-5xl font-semibold">{result > 0 ? fmt(result).replace("$", "") : "—"}</span>
          </div>
          <p className="text-xs text-ink/60 mt-3">Estimate based on Adzuna market data. Actual offers may vary.</p>
        </div>
      )}
    </div>
  );
}
