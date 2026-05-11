import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Loader2, Sparkles, CreditCard, Check } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/become-coach")({ component: BecomeCoach });

type Form = {
  full_name: string; username: string; avatar_url: string; bio: string;
  current_position: string; company: string; linkedin_url: string;
  headline: string; years_experience: string; expertise: string;
};

const empty: Form = { full_name: "", username: "", avatar_url: "", bio: "", current_position: "", company: "", linkedin_url: "", headline: "", years_experience: "", expertise: "" };

function BecomeCoach() {
  const nav = useNavigate();
  const [form, setForm] = useState<Form>(empty);
  const [saving, setSaving] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: p }, { data: pr }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("providers").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      setForm({
        full_name: p?.full_name ?? "", username: p?.username ?? "", avatar_url: p?.avatar_url ?? "",
        bio: p?.bio ?? "", current_position: p?.current_position ?? "", company: p?.company ?? "",
        linkedin_url: p?.linkedin_url ?? "", headline: pr?.headline ?? "",
        years_experience: pr?.years_experience != null ? String(pr.years_experience) : "",
        expertise: (pr?.expertise ?? []).join(", "),
      });
      setStripeConnected(Boolean(pr?.stripe_account_id));
      setLoaded(true);
    })();
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.headline.trim()) { toast.error("Name and headline are required"); return; }
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in required");
      const { error: pErr } = await supabase.from("profiles").update({
        full_name: form.full_name.trim(),
        username: form.username.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
        bio: form.bio.trim() || null,
        current_position: form.current_position.trim() || null,
        company: form.company.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null,
      }).eq("id", user.id);
      if (pErr) throw pErr;

      const expertise = form.expertise.split(",").map((s) => s.trim()).filter(Boolean);
      const yrs = form.years_experience ? parseInt(form.years_experience, 10) : null;
      const { error: prErr } = await supabase.from("providers").upsert({
        user_id: user.id,
        headline: form.headline.trim(),
        years_experience: yrs,
        expertise,
        onboarding_complete: stripeConnected,
      }, { onConflict: "user_id" });
      if (prErr) throw prErr;

      toast.success("Coach profile saved");
      nav({ to: "/dashboard/marketplace/coach" });
    } catch (e: any) {
      toast.error(e.message);
    } finally { setSaving(false); }
  };

  const connectStripe = async () => {
    // STUBBED: would call a server function that creates a Stripe Connect Express
    // account and returns an onboarding URL. Here we simulate success.
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("providers").upsert(
      { user_id: user.id, stripe_account_id: `acct_stub_${Date.now()}`, onboarding_complete: true },
      { onConflict: "user_id" }
    );
    setStripeConnected(true);
    toast.success("Stripe account connected (stub)");
  };

  if (!loaded) return <div className="p-8 text-center text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>;

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace"><ArrowLeft className="size-4" /> Marketplace</Link>
      </Button>
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-primary mb-2">
          <Sparkles className="size-3.5" /> Become a coach
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Set up your coach profile</h1>
        <p className="text-sm text-muted-foreground mt-1.5">Tell people who you are. You can refine this anytime.</p>
      </div>

      <form onSubmit={save} className="rounded-2xl border border-border p-6 space-y-5" style={{ background: "var(--gradient-card)" }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *"><Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required /></Field>
          <Field label="Username"><Input value={form.username} onChange={(e) => set("username", e.target.value.toLowerCase().replace(/\s+/g, ""))} placeholder="alexcoach" /></Field>
        </div>
        <Field label="Profile photo URL"><Input value={form.avatar_url} onChange={(e) => set("avatar_url", e.target.value)} placeholder="https://…" /></Field>
        <Field label="Headline *"><Input value={form.headline} onChange={(e) => set("headline", e.target.value)} placeholder="Helping new grads land their first PM role" required /></Field>
        <Field label="Bio"><Textarea rows={4} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Tell people about your background and how you help…" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current role"><Input value={form.current_position} onChange={(e) => set("current_position", e.target.value)} placeholder="Senior PM" /></Field>
          <Field label="Company"><Input value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Acme Inc" /></Field>
        </div>
        <Field label="LinkedIn URL"><Input value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/…" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Years of experience"><Input type="number" min={0} max={60} value={form.years_experience} onChange={(e) => set("years_experience", e.target.value)} /></Field>
          <Field label="Areas of expertise (comma separated)"><Input value={form.expertise} onChange={(e) => set("expertise", e.target.value)} placeholder="product, b2b saas, interviewing" /></Field>
        </div>

        <div className="rounded-xl border border-border p-4 bg-background/40">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-sm flex items-center gap-2"><CreditCard className="size-4" /> Payouts via Stripe</p>
              <p className="text-xs text-muted-foreground mt-1">Connect a Stripe account to receive payouts. You can do this later — your profile will save as a draft.</p>
            </div>
            {stripeConnected ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Check className="size-3.5" /> Connected</span>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={connectStripe}>Connect</Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <Button type="submit" disabled={saving}>{saving ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : "Save & continue"}</Button>
          <Button type="button" variant="ghost" asChild><Link to="/dashboard/marketplace">Cancel</Link></Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>;
}