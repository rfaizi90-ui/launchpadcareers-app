import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, Loader2, Pencil, Pause, Play, Trash2, ExternalLink, Calendar, DollarSign, Users, Star } from "lucide-react";
import { toast } from "sonner";
import { CATEGORIES, categoryEmoji, formatPrice, PLATFORM_FEE_PERCENTAGE, type ServiceRow, type BookingRow } from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/coach")({ component: CoachDashboard });

function CoachDashboard() {
  const nav = useNavigate();
  const [providerId, setProviderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) { nav({ to: "/login" }); return; }
      const { data: p } = await supabase.from("providers").select("id").eq("user_id", user.id).maybeSingle();
      if (!p) { nav({ to: "/dashboard/marketplace/become-coach" }); return; }
      setProviderId(p.id);
      setLoading(false);
    })();
  }, [nav]);

  const { data: services, refetch } = useQuery({
    queryKey: ["coach", "services", providerId],
    enabled: !!providerId,
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").eq("provider_id", providerId!).order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRow[];
    },
  });

  const { data: bookings } = useQuery({
    queryKey: ["coach", "bookings", providerId],
    enabled: !!providerId,
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("*, services(title, category)").eq("provider_id", providerId!).order("created_at", { ascending: false });
      if (error) throw error;
      return data as (BookingRow & { services: { title: string; category: string } | null })[];
    },
  });

  const totalEarnings = (bookings ?? []).reduce((s, b) => s + Math.round(b.amount_cents * (1 - PLATFORM_FEE_PERCENTAGE / 100)), 0);
  const sessionsCount = bookings?.length ?? 0;

  const togglePause = async (s: ServiceRow) => {
    const next = s.status === "published" ? "paused" : "published";
    const { error } = await supabase.from("services").update({ status: next }).eq("id", s.id);
    if (error) return toast.error(error.message);
    toast.success(next === "published" ? "Service published" : "Service paused");
    refetch();
  };

  const removeService = async (s: ServiceRow) => {
    if (!confirm(`Delete "${s.title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("services").delete().eq("id", s.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    refetch();
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace"><ArrowLeft className="size-4" /> Marketplace</Link>
      </Button>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 mb-6 text-sm text-amber-800 dark:text-amber-200">
        <p className="font-medium mb-1">Payments are handled off-platform</p>
        <p className="text-xs opacity-90">
          Launchpad is in Beta, so you collect payment directly from clients yourself for now.
          We do not process marketplace transactions yet — use your own invoicing, Stripe, Venmo, or whatever works for you.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Coach dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1.5">Manage your services and track sessions.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link to="/dashboard/marketplace/become-coach">Edit profile</Link></Button>
          <Button asChild><Link to="/dashboard/marketplace/coach-new"><Plus className="size-4" /> New service</Link></Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 mb-8">
        <Stat icon={<Users className="size-4" />} label="Sessions booked" value={String(sessionsCount)} />
        <Stat icon={<DollarSign className="size-4" />} label="Net earnings" value={formatPrice(totalEarnings)} hint={`After ${PLATFORM_FEE_PERCENTAGE}% fee`} />
        <Stat icon={<Calendar className="size-4" />} label="Active services" value={String((services ?? []).filter((s) => s.status === "published").length)} />
      </div>

      <section className="mb-10">
        <h2 className="font-serif text-xl mb-3">Your services</h2>
        {!services?.length ? (
          <EmptyState
            title="No services yet"
            description="Create your first service to start getting booked."
            action={<Button asChild><Link to="/dashboard/marketplace/coach-new"><Plus className="size-4" /> Create service</Link></Button>}
          />
        ) : (
          <div className="space-y-3">
            {services.map((s) => (
              <div key={s.id} className="rounded-2xl border border-border p-4 md:p-5 flex flex-wrap items-start gap-4" style={{ background: "var(--gradient-card)" }}>
                <div className="text-3xl">{categoryEmoji(s.category)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-medium truncate">{s.title}</h3>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{s.short_description || s.description}</p>
                  <div className="text-xs text-muted-foreground mt-2 flex flex-wrap gap-3">
                    <span>{formatPrice(s.price_cents)}</span>
                    <span>{s.duration_minutes} min</span>
                    <span className="capitalize">{s.delivery_format}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.status === "published" && (
                    <Button size="sm" variant="ghost" asChild><Link to="/dashboard/marketplace/$serviceId" params={{ serviceId: s.id }}><ExternalLink className="size-4" /></Link></Button>
                  )}
                  <Button size="sm" variant="outline" asChild><Link to="/dashboard/marketplace/coach-edit/$serviceId" params={{ serviceId: s.id }}><Pencil className="size-4" /></Link></Button>
                  <Button size="sm" variant="outline" onClick={() => togglePause(s)}>
                    {s.status === "published" ? <Pause className="size-4" /> : <Play className="size-4" />}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeService(s)} className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-serif text-xl mb-3">Recent bookings</h2>
        {!bookings?.length ? (
          <EmptyState title="No bookings yet" description="They'll appear here when someone books a session." />
        ) : (
          <div className="rounded-2xl border border-border overflow-hidden">
            {bookings.slice(0, 12).map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-border last:border-0">
                <div className="text-xl">{categoryEmoji(b.services?.category ?? "")}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{b.services?.title ?? "Service"}</p>
                  <p className="text-xs text-muted-foreground">{new Date(b.created_at!).toLocaleDateString()}</p>
                </div>
                <Badge variant="secondary" className="capitalize">{b.booking_status}</Badge>
                <div className="text-sm font-medium">{formatPrice(Math.round(b.amount_cents * (1 - PLATFORM_FEE_PERCENTAGE / 100)))}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border p-4" style={{ background: "var(--gradient-card)" }}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">{icon}{label}</div>
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="text-[11px] text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    draft: "bg-muted text-muted-foreground",
    paused: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  };
  return <span className={`text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${map[status] ?? "bg-muted"}`}>{status}</span>;
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-8 text-center">
      <Star className="size-5 inline text-muted-foreground mb-2" />
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}