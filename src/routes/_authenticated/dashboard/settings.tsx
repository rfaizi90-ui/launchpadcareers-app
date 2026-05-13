import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { User, Sparkles, LogOut, Check, AlertTriangle } from "lucide-react";
import { sendTransactionalEmail } from "@/lib/email/send";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({ component: ProfilePage });

type Tier = "free" | "premium";

function ProfilePage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ full_name: "", digest_frequency: "weekly" as "daily" | "weekly" | "monthly" });
  const [saving, setSaving] = useState(false);

  const { data: profile, isLoading: loading } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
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
    const { data: { session } } = await supabase.auth.getSession();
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

  const changeTier = async (tier: Tier): Promise<void> => {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ subscription_tier: tier } as any).eq("id", user.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["profile", "me"] });
    qc.invalidateQueries({ queryKey: ["auth", "premium"] });
    toast.success(tier === "premium" ? "Welcome to Premium!" : "Downgraded to Free");
    if (user.email) {
      void sendTransactionalEmail({
        templateName: tier === "premium" ? "plan-upgrade" : "plan-downgrade",
        recipientEmail: user.email,
        idempotencyKey: `plan-${tier}-${user.id}-${Date.now()}`,
        templateData: { name: profile?.full_name ?? undefined },
      });
    }
  };

  const signOut = async () => { await supabase.auth.signOut(); };

  if (loading) return <div className="p-8 text-muted-foreground">Loading...</div>;

  const tier: Tier = (profile?.subscription_tier as Tier) || "free";
  const isPremium = tier === "premium";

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

      <SubscriptionSection tier={tier} onChange={changeTier} />

      <Button variant="outline" onClick={signOut} className="mt-6"><LogOut className="size-4" /> Sign out</Button>
    </div>
  );
}

function SubscriptionSection({ tier, onChange }: { tier: Tier; onChange: (t: Tier) => Promise<void> | void }) {
  const isPremium = tier === "premium";
  return (
    <section className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
      <h2 className="font-semibold mb-1 flex items-center gap-2"><Sparkles className="size-4 text-primary" /> Subscription</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Current plan: <span className="font-medium text-foreground">{isPremium ? "Premium" : "Free"}</span>
      </p>

      <div className="grid sm:grid-cols-2 gap-4">
        <PlanCard
          name="Free" price="$0" current={!isPremium}
          features={["Job search & scoring", "Basic resume builder", "5 tailored resumes / month"]}
        />
        <PlanCard
          name="Premium" price="$19/mo" highlight current={isPremium}
          features={["Everything in Free", "Unlimited tailored resumes", "Career memory bank", "Daily/weekly job alerts", "Priority AI"]}
        />
      </div>

      <div className="mt-5 flex gap-2 justify-end">
        {!isPremium ? (
          <UpgradeDialog onConfirm={() => onChange("premium")} />
        ) : (
          <DowngradeDialog onConfirm={() => onChange("free")} />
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
        <div className="mt-4 text-xs uppercase tracking-wider font-semibold text-primary">Current plan</div>
      )}
    </div>
  );
}

function UpgradeDialog({ onConfirm }: { onConfirm: () => Promise<void> | void }) {
  const [step, setStep] = useState<"review" | "checkout">("review");
  return (
    <AlertDialog onOpenChange={(o) => { if (!o) setStep("review"); }}>
      <AlertDialogTrigger asChild>
        <Button><Sparkles className="size-4" /> Upgrade to Premium</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        {step === "review" ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Upgrade to Premium — $19/mo</AlertDialogTitle>
              <AlertDialogDescription>
                Unlock unlimited tailored resumes, the career memory bank, daily job alerts, and priority AI.
                You can cancel any time.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button onClick={() => setStep("checkout")}>Continue to checkout</Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm payment</AlertDialogTitle>
              <AlertDialogDescription>
                Stripe checkout will be wired up shortly. For now we'll activate Premium on your account so you can preview the experience.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => onConfirm()}>Activate Premium</AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DowngradeDialog({ onConfirm }: { onConfirm: () => Promise<void> | void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">Downgrade to Free</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="size-5 text-warning" /> Downgrade to Free?</AlertDialogTitle>
          <AlertDialogDescription>
            You'll lose access to unlimited tailored resumes, the career memory bank, and daily job alerts at the end of your current billing period. Your saved data stays put — you can re-upgrade any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep Premium</AlertDialogCancel>
          <AlertDialogAction onClick={() => onConfirm()}>Confirm downgrade</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
