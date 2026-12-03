import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { generateResponse, type ResponseOutput } from "@/lib/application.functions";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Copy, RefreshCw, Briefcase, PenLine } from "lucide-react";
import { usePremium } from "@/hooks/use-premium";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/apply")({ component: Apply });

function Apply() {
  const fn = useServerFn(generateResponse);
  const premium = usePremium();
  const [form, setForm] = useState({ question: "", jobTitle: "", company: "", jobDescription: "" });
  const [out, setOut] = useState<ResponseOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentJobs, setRecentJobs] = useState<Array<{ company: string; jobTitle: string; jd: string; addedAt: number }>>([]);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem("recentJobs") || "[]");
      if (Array.isArray(list)) setRecentJobs(list.slice(0, 3));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem("apply:newJob")) {
        localStorage.removeItem("apply:newJob");
        window.dispatchEvent(new Event("apply:newJob"));
      }
    } catch {}
  }, []);

  const pickJob = (j: { company: string; jobTitle: string; jd: string }) => {
    setForm((f) => ({ ...f, company: j.company, jobTitle: j.jobTitle, jobDescription: j.jd }));
    toast.success(`Loaded ${j.jobTitle} @ ${j.company}`);
  };

  const run = async (regenerate = false) => {
    if (!form.question || !form.jobTitle || !form.company) {
      toast.error("Question, job title, and company are required");
      return;
    }
    setLoading(true);
    try {
      const session = await authStore.ready();
      if (!session) throw new Error("Sign in required");
      const result = await fn({ data: { ...form, accessToken: session.access_token, regenerate } });
      setOut(result);
      toast.success(regenerate ? "New angle generated" : "Response drafted");
    } catch (e: any) {
      toast.error(e.message || "Failed to generate");
    } finally {
      setLoading(false);
    }
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  if (premium === null) {
    // Still checking the plan — show a spinner instead of a blank page.
    return (
      <div className="flex items-center justify-center py-24" aria-label="Loading">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
      </div>
    );
  }
  if (!premium) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto text-center">
        <img src="/brand/spot/chat-bubble.svg" alt="" className="size-28 mx-auto mb-5 select-none" draggable={false} />
        <h1 className="text-3xl font-semibold">Response generator</h1>
        <p className="text-muted-foreground mt-2 mb-6">Draft honest grounded answers to application questions, powered by your Milestones</p>
        <Link to="/dashboard/settings"><Button>Upgrade to premium</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Response generator</h1>
        <span className="text-xs font-medium px-2 py-1 rounded-md border-2 border-ink bg-butter">Premium</span>
      </div>
      <p className="text-muted-foreground mb-6">Draft honest grounded answers to application questions, powered by your Milestones</p>

      {recentJobs.length > 0 && (
        <div className="rounded-2xl border border-border p-5 mb-4" style={{ background: "var(--gradient-card)" }}>
          <div className="flex items-center gap-2 mb-3">
            <Briefcase className="size-4 text-primary" />
            <h2 className="text-sm font-semibold">Recently added jobs</h2>
            <span className="text-xs text-muted-foreground">— pick one to skip pasting the JD</span>
          </div>
          <div className="grid sm:grid-cols-3 gap-2">
            {recentJobs.map((j, i) => {
              const active = form.company === j.company && form.jobTitle === j.jobTitle;
              return (
                <button
                  key={i}
                  onClick={() => pickJob(j)}
                  className={`text-left rounded-lg border p-3 transition hover:border-primary/60 ${active ? "border-primary bg-primary/5" : "border-border bg-card"}`}
                >
                  <div className="text-sm font-semibold truncate">{j.jobTitle}</div>
                  <div className="text-xs text-muted-foreground truncate">{j.company}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border p-6 space-y-4" style={{ background: "var(--gradient-card)" }}>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label>Job title</Label><Input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} placeholder="Senior Product Designer" /></div>
          <div><Label>Company</Label><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Acme Inc" /></div>
        </div>
        <div><Label>Application question</Label><Textarea rows={3} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} placeholder="Tell us about a time you..." /></div>
        <div><Label>Job description (optional)</Label><Textarea rows={4} value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} /></div>
        <Button onClick={() => run(false)} disabled={loading}>
          <PenLine className="size-4" /> {loading ? "Drafting…" : "Generate response"}
        </Button>
      </div>

      {out && (
        <div className="mt-6 rounded-2xl border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Angle:</span> {out.angle} · <span className="font-medium text-foreground">Milestone:</span> {out.milestone_used}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => copy(out.response)}><Copy className="size-4" /> Copy</Button>
              <Button size="sm" variant="outline" onClick={() => run(true)} disabled={loading}><RefreshCw className="size-4" /> Different angle</Button>
            </div>
          </div>
          <div className="rounded-xl bg-muted/40 p-4 whitespace-pre-wrap text-sm leading-relaxed">{out.response}</div>
          {out.alternative && (
            <div className="text-sm text-muted-foreground border-t border-border pt-3">
              <span className="font-medium text-foreground">Alternative opener:</span> {out.alternative}
            </div>
          )}
        </div>
      )}
    </div>
  );
}