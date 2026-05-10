import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Settings as SettingsIcon, Sparkles, LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({ component: Settings });

function Settings() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ full_name: "", target_title: "", location_preference: "", salary_min: "", remote_preference: "any", digest_enabled: true });

  useEffect(() => { (async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    if (data) {
      setProfile(data);
      setForm({
        full_name: data.full_name || "",
        target_title: (data.target_titles || [])[0] || "",
        location_preference: data.location_preference || "",
        salary_min: data.salary_min?.toString() || "",
        remote_preference: data.remote_preference || "any",
        digest_enabled: data.digest_enabled !== false,
      });
    }
    setLoading(false);
  })(); }, []);

  const save = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name,
      target_titles: form.target_title ? [form.target_title] : [],
      location_preference: form.location_preference,
      salary_min: form.salary_min ? parseInt(form.salary_min) : null,
      remote_preference: form.remote_preference,
      digest_enabled: form.digest_enabled,
    }).eq("id", user.id);
    if (error) return toast.error(error.message);
    toast.success("Settings saved");
  };

  const signOut = async () => { await supabase.auth.signOut(); nav({ to: "/" }); };

  if (loading) return <div className="p-8 text-muted-foreground">Loading...</div>;

  const isPremium = profile?.subscription_tier === "premium";

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <SettingsIcon className="size-7 text-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      </div>

      <section className="rounded-2xl border border-border p-6 mb-6 space-y-4" style={{ background: "var(--gradient-card)" }}>
        <h2 className="font-semibold">Profile</h2>
        <div><Label>Full name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label>Target job title</Label><Input value={form.target_title} onChange={(e) => setForm({ ...form, target_title: e.target.value })} /></div>
          <div><Label>Location</Label><Input value={form.location_preference} onChange={(e) => setForm({ ...form, location_preference: e.target.value })} /></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label>Minimum salary</Label><Input type="number" value={form.salary_min} onChange={(e) => setForm({ ...form, salary_min: e.target.value })} /></div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 mt-6 sm:mt-0">
            <Label>Remote only</Label>
            <Switch checked={form.remote_preference === "remote"} onCheckedChange={(v) => setForm({ ...form, remote_preference: v ? "remote" : "any" })} />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
          <div>
            <Label>Daily email digest</Label>
            <p className="text-xs text-muted-foreground">Top job matches in your inbox at 8am UTC.</p>
          </div>
          <Switch checked={form.digest_enabled} onCheckedChange={(v) => setForm({ ...form, digest_enabled: v })} />
        </div>
        <Button onClick={save}>Save changes</Button>
      </section>

      <section className="rounded-2xl border border-border p-6 mb-6" style={{ background: "var(--gradient-card)" }}>
        <h2 className="font-semibold mb-2 flex items-center gap-2"><Sparkles className="size-4 text-primary" /> Subscription</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Current plan: <span className="font-medium text-foreground">{isPremium ? "Premium" : "Free"}</span>
        </p>
        {!isPremium && (
          <Button onClick={() => toast.info("Stripe checkout coming soon")}>
            Upgrade to Premium — $19/mo
          </Button>
        )}
        {/* TODO: Stripe checkout integration */}
      </section>

      <Button variant="outline" onClick={signOut}><LogOut className="size-4" /> Sign out</Button>
    </div>
  );
}