import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/onboarding")({ component: Onboarding });

function Onboarding() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ full_name: "", target_titles: "", seniority: "mid", location_preference: "", remote_preference: "any", salary_min: 80000, salary_max: 150000, industries: "", skills: "" });
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(authStore.user?.id);
  useEffect(() => authStore.subscribe((s) => setUserId(s?.user?.id)), []);

  const { data: profile } = useQuery({
    queryKey: ["profile", "me", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      return data;
    },
  });

  useEffect(() => {
    if (profile?.full_name) setForm((f) => (f.full_name ? f : { ...f, full_name: profile.full_name || "" }));
  }, [profile]);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const finish = async () => {
    setSaving(true);
    await authStore.ready(); const user = authStore.user;
    if (!user) { setSaving(false); toast.error("Your session expired — please sign in again."); return; }
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name,
      target_titles: form.target_titles.split(",").map((s) => s.trim()).filter(Boolean),
      seniority: form.seniority as any,
      location_preference: form.location_preference,
      remote_preference: form.remote_preference as any,
      salary_min: Number(form.salary_min), salary_max: Number(form.salary_max),
      industries: form.industries.split(",").map((s) => s.trim()).filter(Boolean),
      skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      onboarded: true,
    }).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["profile", "me"] });
    toast.success("Profile saved");
    nav({ to: "/dashboard/resume" });
  };

  const skip = async () => {
    setSaving(true);
    await authStore.ready(); const user = authStore.user;
    if (!user) { setSaving(false); return; }
    await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
    setSaving(false);
    qc.invalidateQueries({ queryKey: ["profile", "me"] });
    nav({ to: "/dashboard/resume" });
  };

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary transition-[color,background-color,border-color,box-shadow,transform,opacity]" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
        <p className="text-xs text-muted-foreground mt-2">Step {step} of 3</p>
      </div>
      <div className="rounded-2xl border border-border p-8" style={{ background: "var(--gradient-card)" }}>
        {step === 1 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">About you</h1>
            <div><Label>Full name</Label><Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
            <div><Label>Target job titles (comma separated)</Label><Input placeholder="Product Manager, Senior PM" value={form.target_titles} onChange={(e) => set("target_titles", e.target.value)} /></div>
            <div><Label>Seniority</Label>
              <select className="w-full h-10 rounded-md border border-border bg-card text-foreground px-3" value={form.seniority} onChange={(e) => set("seniority", e.target.value)}>
                {["junior","mid","senior","lead","executive"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Location & comp</h1>
            <div><Label>Preferred location</Label><Input placeholder="San Francisco" value={form.location_preference} onChange={(e) => set("location_preference", e.target.value)} /></div>
            <div><Label>Remote preference</Label>
              <select className="w-full h-10 rounded-md border border-border bg-card text-foreground px-3" value={form.remote_preference} onChange={(e) => set("remote_preference", e.target.value)}>
                {["remote","hybrid","onsite","any"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Salary min (USD)</Label><Input type="number" value={form.salary_min} onChange={(e) => set("salary_min", e.target.value)} /></div>
              <div><Label>Salary max (USD)</Label><Input type="number" value={form.salary_max} onChange={(e) => set("salary_max", e.target.value)} /></div>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Industry & skills</h1>
            <div><Label>Industries (comma separated)</Label><Input placeholder="SaaS, Fintech" value={form.industries} onChange={(e) => set("industries", e.target.value)} /></div>
            <div><Label>Skills (comma separated)</Label><Input placeholder="React, SQL, product strategy" value={form.skills} onChange={(e) => set("skills", e.target.value)} /></div>
          </div>
        )}
        <div className="flex justify-between mt-8">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>Back</Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={skip} disabled={saving}>Skip for now</Button>
            {step < 3 ? <Button onClick={() => setStep((s) => s + 1)}>Continue</Button> : <Button onClick={finish} disabled={saving}>{saving ? "Saving…" : "Finish setup"}</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}