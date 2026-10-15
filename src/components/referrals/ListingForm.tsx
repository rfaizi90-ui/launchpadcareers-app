import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CONNECTION_TYPES, type ListingRow } from "@/lib/referrals";

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "INR", "AUD"];

export function ListingForm({ listing }: { listing?: ListingRow }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    company_name: listing?.company_name ?? "",
    company_website: listing?.company_website ?? "",
    fee_amount: listing ? String(listing.fee_amount) : "10",
    currency: listing?.currency ?? "USD",
    description: listing?.description ?? "",
    eligible_roles: (listing?.eligible_roles ?? []).join(", "),
    requirements: listing?.requirements ?? "",
    connection_type: listing?.connection_type ?? "current_employee",
    is_active: listing?.is_active ?? true,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fee = parseFloat(f.fee_amount);
    if (!f.company_name.trim()) return toast.error("Company name is required");
    if (!f.description.trim()) return toast.error("Description is required");
    if (isNaN(fee) || fee < 0) return toast.error("Enter a valid referral fee");
    const session = await authStore.ready();
    if (!session?.user) return toast.error("Please sign in");
    setSaving(true);
    const payload = {
      company_name: f.company_name.trim(),
      company_website: f.company_website.trim() || null,
      fee_amount: fee,
      currency: f.currency,
      description: f.description.trim(),
      eligible_roles: f.eligible_roles.split(",").map((s) => s.trim()).filter(Boolean),
      requirements: f.requirements.trim() || null,
      connection_type: f.connection_type,
      is_active: f.is_active,
    };
    const { error } = listing
      ? await supabase.from("referral_listings").update(payload).eq("id", listing.id)
      : await supabase.from("referral_listings").insert({ ...payload, user_id: session.user.id });
    setSaving(false);
    if (error) {
      if (error.code === "23505") return toast.error(`You already have an active listing for ${payload.company_name}. Edit that one instead.`);
      return toast.error(error.message);
    }
    toast.success(listing ? "Listing updated" : "Listing created");
    qc.invalidateQueries({ queryKey: ["referrals"] });
    nav({ to: "/dashboard/referrals/manage" });
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border p-5 md:p-6" style={{ background: "var(--gradient-card)" }}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Company name *</Label>
          <Input value={f.company_name} onChange={(e) => set("company_name", e.target.value)} placeholder="Meta" maxLength={120} />
        </div>
        <div className="space-y-1.5">
          <Label>Company website</Label>
          <Input value={f.company_website} onChange={(e) => set("company_website", e.target.value)} placeholder="meta.com" maxLength={300} />
        </div>
        <div className="space-y-1.5">
          <Label>Referral fee *</Label>
          <Input type="number" min={0} step="0.01" value={f.fee_amount} onChange={(e) => set("fee_amount", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Currency</Label>
          <Select value={f.currency} onValueChange={(v) => set("currency", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Short description *</Label>
        <Textarea rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} placeholder="I currently work at Meta and can refer qualified candidates for open positions." />
      </div>
      <div className="space-y-1.5">
        <Label>Eligible roles</Label>
        <Input value={f.eligible_roles} onChange={(e) => set("eligible_roles", e.target.value)} placeholder="Product Management, Growth, Marketing" />
        <p className="text-xs text-muted-foreground">Separate with commas.</p>
      </div>
      <div className="space-y-1.5">
        <Label>Requirements or restrictions</Label>
        <Textarea rows={2} value={f.requirements} onChange={(e) => set("requirements", e.target.value)} maxLength={1000} placeholder="e.g. 3+ years experience, US-based only" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 items-end">
        <div className="space-y-1.5">
          <Label>Your connection</Label>
          <Select value={f.connection_type} onValueChange={(v) => set("connection_type", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CONNECTION_TYPES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <Switch checked={f.is_active} onCheckedChange={(v) => set("is_active", v)} /> Active (visible in search)
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Payments are arranged directly between you and the job seeker, off-platform.</p>
      <Button type="submit" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{listing ? "Save changes" : "Create listing"}</Button>
    </form>
  );
}
