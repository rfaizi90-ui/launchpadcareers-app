import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CATEGORIES, DELIVERY_FORMATS, SERVICE_STATUSES, PLATFORM_FEE_PERCENTAGE, formatPrice, type ServiceRow } from "@/lib/marketplace";

type Form = {
  title: string; category: string; short_description: string; description: string;
  price: string; duration_minutes: string; delivery_format: string; status: string; tags: string;
};

const empty: Form = { title: "", category: CATEGORIES[0].value, short_description: "", description: "", price: "50", duration_minutes: "30", delivery_format: "zoom", status: "draft", tags: "" };

export function ServiceForm({ providerId, service }: { providerId: string; service?: ServiceRow }) {
  const nav = useNavigate();
  const [form, setForm] = useState<Form>(() => service ? {
    title: service.title, category: service.category,
    short_description: service.short_description ?? "", description: service.description ?? "",
    price: String(Math.round(service.price_cents / 100)),
    duration_minutes: String(service.duration_minutes),
    delivery_format: service.delivery_format, status: service.status,
    tags: (service.tags ?? []).join(", "),
  } : empty);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const priceCents = Math.max(0, Math.round(parseFloat(form.price || "0") * 100));
  const earnings = Math.round(priceCents * (1 - PLATFORM_FEE_PERCENTAGE / 100));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error("Title required");
    if (priceCents <= 0) return toast.error("Set a price above $0");
    setSaving(true);
    try {
      const payload = {
        provider_id: providerId,
        title: form.title.trim(),
        category: form.category,
        short_description: form.short_description.trim() || null,
        description: form.description.trim() || null,
        price_cents: priceCents,
        duration_minutes: parseInt(form.duration_minutes, 10) || 30,
        delivery_format: form.delivery_format,
        status: form.status,
        tags: form.tags.split(",").map((s) => s.trim()).filter(Boolean),
      };
      if (service) {
        const { error } = await supabase.from("services").update(payload).eq("id", service.id);
        if (error) throw error;
        toast.success("Service updated");
      } else {
        const { error } = await supabase.from("services").insert(payload);
        if (error) throw error;
        toast.success("Service created");
      }
      nav({ to: "/dashboard/marketplace/coach" });
    } catch (e: any) {
      toast.error(e.message);
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border p-6 space-y-5" style={{ background: "var(--gradient-card)" }}>
      <Field label="Title *">
        <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="30-min mock interview for product roles" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category *">
          <Select value={form.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.emoji} {c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Delivery format">
          <Select value={form.delivery_format} onValueChange={(v) => set("delivery_format", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {DELIVERY_FORMATS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Short description">
        <Input value={form.short_description} onChange={(e) => set("short_description", e.target.value)} placeholder="One-liner shown in the marketplace card" maxLength={140} />
      </Field>
      <Field label="Full description">
        <Textarea rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What's included, who it's for, what they'll walk away with…" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price (USD) *">
          <Input type="number" min={1} step={1} value={form.price} onChange={(e) => set("price", e.target.value)} required />
        </Field>
        <Field label="Duration (min)">
          <Input type="number" min={5} step={5} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={form.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {SERVICE_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Tags (comma separated)">
        <Input value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="product, faang, behavioral" />
      </Field>

      <div className="rounded-xl bg-background/40 border border-border p-3 text-xs text-muted-foreground">
        You earn <span className="font-semibold text-foreground">{formatPrice(earnings)}</span> per booking. Platform fee: {PLATFORM_FEE_PERCENTAGE}%.
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" disabled={saving}>{saving ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : service ? "Save changes" : "Create service"}</Button>
        <Button type="button" variant="ghost" onClick={() => nav({ to: "/dashboard/marketplace/coach" })}>Cancel</Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>;
}

export function useProviderId() {
  const [providerId, setProviderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { nav({ to: "/login" }); return; }
      const { data } = await supabase.from("providers").select("id").eq("user_id", user.id).maybeSingle();
      if (!data) { nav({ to: "/dashboard/marketplace/become-coach" }); return; }
      setProviderId(data.id);
      setLoading(false);
    })();
  }, [nav]);
  return { providerId, loading };
}