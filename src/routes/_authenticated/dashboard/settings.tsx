import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { User, LogOut, Check, Loader2, CreditCard } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { StripeEmbeddedCheckout } from "@/components/StripeEmbeddedCheckout";
import { usePremiumInfo } from "@/hooks/use-premium";
import { createPortalSession } from "@/lib/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({ component: ProfilePage });

type Tier = "free" | "premium";

function ProfilePage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ full_name: "", digest_frequency: "weekly" as "daily" | "weekly" | "monthly" });
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(authStore.user?.id);
  useEffect(() => authStore.subscribe((s) => setUserId(s?.user?.id)), []);

  const { data: profile, isLoading: loading } = useQuery({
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
    if (profile) {
      setForm({
        full_name: profile.full_name || "",
        digest_frequency: ((profile as any).digest_frequency as any) || "weekly",
      });
    }
  }, [profile]);

  const save = async () => {
    setSaving(true);
    const session = await authStore.ready();
    const user = session?.user;
    if (!user) return setSaving(false);
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name,
      digest_frequency: form.digest_frequency,
      digest_enabled: true,
    } as any).eq("id", user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["profile", "me"] });
    toast.success("Profile saved");
  };

  const signOut = async () => { await supabase.auth.signOut(); };

  // Plan comes from the Stripe-backed `subscriptions` table (same check the
  // server uses), not the legacy profiles.subscription_tier column.
  const premiumInfo = usePremiumInfo();

  if (loading || premiumInfo === null) return <div className="p-8 text-muted-foreground">Loading...</div>;

  const tier: Tier = premiumInfo.premium ? "premium" : "free";

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <User className="size-7 text-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
      </div>

      <section className="rounded-2xl border border-border p-6 mb-6 space-y-4" style={{ background: "var(--gradient-card)" }}>
        <h2 className="font-semibold">Account</h2>
        <div>
          <Label>Full name</Label>
          <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </div>
        <div>
          <Label>Job email digest</Label>
          <Select value={form.digest_frequency} onValueChange={(v: any) => setForm({ ...form, digest_frequency: v })}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily — every morning</SelectItem>
              <SelectItem value="weekly">Weekly — every Monday</SelectItem>
              <SelectItem value="monthly">Monthly — first of the month</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">Top job matches delivered to your inbox at 8am UTC.</p>
        </div>
        <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
      </section>

      <SubscriptionSection tier={tier} viaAdmin={premiumInfo.viaAdmin} />

      <Button variant="outline" onClick={signOut} className="mt-6"><LogOut className="size-4" /> Sign out</Button>
    </div>
  );
}

function SubscriptionSection({ tier, viaAdmin }: { tier: Tier; viaAdmin: boolean }) {
  const isPremium = tier === "premium";
  return (
    <section className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
      <h2 className="font-semibold mb-1 flex items-center gap-2"><CreditCard className="size-4 text-muted-foreground" /> Subscription</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Current plan: <span className="font-medium text-foreground">{isPremium ? "Premium" : "Free"}</span>
        {viaAdmin && <span> — included with your admin account, no charge.</span>}
      </p>

      <div className="grid sm:grid-cols-2 gap-4">
        <PlanCard
          name="Free" price="$0" current={!isPremium}
          features={["Job search & scoring", "Basic resume builder", "3 tailored resumes / month"]}
        />
        <PlanCard
          name="Premium" price="$19/mo" highlight current={isPremium}
          features={["3-day free trial", "Everything in Free", "Unlimited tailored resumes", "Career memory bank", "Daily/weekly job alerts", "Priority AI"]}
        />
      </div>

      <div className="mt-5 flex gap-2 justify-end">
        {viaAdmin ? null : !isPremium ? (
          <UpgradeDialog />
        ) : (
          <ManageBillingButton />
        )}
      </div>
    </section>
  );
}

function PlanCard({ name, price, features, current, highlight }: {
  name: string; price: string; features: string[]; current?: boolean; highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-5 ${highlight ? "border-primary/40 bg-primary/5" : "border-border"}`}>
      <div className="flex items-baseline justify-between mb-3">
        <div className="font-semibold">{name}</div>
        <div className="text-sm">{price}</div>
      </div>
      <ul className="space-y-1.5 text-sm text-muted-foreground">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2"><Check className="size-4 text-primary mt-0.5 shrink-0" /> {f}</li>
        ))}
      </ul>
      {current && (
        <div className="mt-4 text-sm font-medium text-ink/70">Current plan</div>
      )}
    </div>
  );
}

function UpgradeDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Start 3-day free trial</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Start your 3-day free trial</DialogTitle>
            <DialogDescription>
              Premium is $19/month after your trial. Cancel any time.
            </DialogDescription>
          </DialogHeader>
          {open && (
            <StripeEmbeddedCheckout
              priceId="premium_monthly"
              returnUrl={`${window.location.origin}/dashboard/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Cancelling or changing a plan must happen in Stripe — otherwise the customer
 * keeps being charged. Stripe's customer portal handles cancel (end of period),
 * payment method updates, and invoices; the webhook then syncs our database.
 */
function ManageBillingButton() {
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    try {
      const res = await createPortalSession({
        data: { returnUrl: `${window.location.origin}/dashboard/settings`, environment: getStripeEnvironment() },
      });
      if ("error" in res) throw new Error(res.error);
      window.location.assign(res.url);
    } catch (e: any) {
      toast.error(e?.message || "Couldn't open billing. Please try again.");
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" onClick={open} disabled={busy}>
      {busy && <Loader2 className="size-4 animate-spin" />} Manage or cancel subscription
    </Button>
  );
}
