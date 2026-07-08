import { createFileRoute, redirect, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Loader2, Users, Crown, Briefcase, Calendar, DollarSign, FileText, Trophy, LogOut } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";

export const Route = createFileRoute("/admin")({
  component: AdminPortal,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const _sess = await authStore.ready(); const data = { session: _sess };
    if (!data.session) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Admin — Launchpad" }] }),
});

const COLORS = ["hsl(var(--primary))", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4"];

function AdminPortal() {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    (async () => {
      await authStore.ready(); const user = authStore.user;
      if (!user) { navigate({ to: "/login" }); return; }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      if (!data) { navigate({ to: "/dashboard/jobs" }); return; }
      setAllowed(true);
      setChecked(true);
    })();
  }, [navigate]);

  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin", "stats"],
    enabled: allowed,
    queryFn: async () => {
      const [profiles, services, bookings, milestones, resumes, subscriptions] = await Promise.all([
        supabase.from("profiles").select("id, onboarded, created_at, digest_enabled, location_preference, remote_preference"),
        supabase.from("services").select("id, status, price_cents, category, created_at"),
        supabase.from("bookings").select("id, amount_cents, booking_status, created_at"),
        supabase.from("milestones").select("id"),
        supabase.from("resumes").select("id"),
        supabase.from("subscriptions").select("user_id, status, current_period_end, created_at"),
      ]);
      return {
        profiles: profiles.data ?? [],
        services: services.data ?? [],
        bookings: bookings.data ?? [],
        milestones: milestones.data ?? [],
        resumes: resumes.data ?? [],
        subscriptions: subscriptions.data ?? [],
      };
    },
  });

  if (!checked) return <div className="p-12 text-center"><Loader2 className="size-6 animate-spin inline" /></div>;

  const totalUsers = stats?.profiles.length ?? 0;
  // Premium is derived from the subscriptions table (single source of truth),
  // mirroring the isActive logic in usePremium / has_active_subscription:
  // keep the most recent row per user and count active/trialing/past_due with
  // a future (or null) period end, plus canceled with a future period end.
  const premiumUserIds = new Set<string>();
  const latestByUser = new Map<string, { status: string | null; current_period_end: string | null; created_at: string | null }>();
  for (const s of stats?.subscriptions ?? []) {
    const prev = latestByUser.get(s.user_id);
    if (!prev || (s.created_at ?? "") > (prev.created_at ?? "")) {
      latestByUser.set(s.user_id, s);
    }
  }
  const now = new Date();
  latestByUser.forEach((sub, userId) => {
    const notExpired = !sub.current_period_end || new Date(sub.current_period_end) > now;
    const active =
      ((sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") && notExpired) ||
      (sub.status === "canceled" && sub.current_period_end && new Date(sub.current_period_end) > now);
    if (active) premiumUserIds.add(userId);
  });
  const premiumUsers = premiumUserIds.size;
  const premiumPct = totalUsers ? Math.round((premiumUsers / totalUsers) * 100) : 0;
  const onboardedUsers = stats?.profiles.filter((p) => p.onboarded).length ?? 0;
  const totalBookings = stats?.bookings.length ?? 0;
  const grossRevenueCents = (stats?.bookings ?? []).reduce((s, b) => s + (b.amount_cents ?? 0), 0);
  const platformRevenueCents = Math.round(grossRevenueCents * 0.1);
  const publishedServices = stats?.services.filter((s) => s.status === "published").length ?? 0;

  // signups over last 30 days
  const signupSeries = buildSignupSeries(stats?.profiles ?? []);
  const tierData = [
    { name: "Free", value: totalUsers - premiumUsers },
    { name: "Premium", value: premiumUsers },
  ];
  const categoryData = aggregateBy(stats?.services ?? [], (s) => s.category || "other");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center size-9 rounded-lg bg-primary text-primary-foreground font-bold">A</span>
            <div>
              <h1 className="font-semibold">Launchpad Admin</h1>
              <p className="text-xs text-muted-foreground">Internal dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild><Link to="/dashboard/jobs">Open user app</Link></Button>
            <Button variant="outline" size="sm" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/login" }); }}>
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground"><Loader2 className="size-6 animate-spin inline" /></div>
        ) : (
          <>
            <section className="grid gap-3 grid-cols-2 md:grid-cols-4">
              <Stat icon={Users} label="Total users" value={totalUsers.toLocaleString()} sub={`${onboardedUsers} onboarded`} />
              <Stat icon={Crown} label="Premium users" value={premiumUsers.toLocaleString()} sub={`${premiumPct}% conversion`} accent />
              <Stat icon={Briefcase} label="Published services" value={publishedServices.toLocaleString()} sub={`${stats?.services.length ?? 0} total`} />
              <Stat icon={Calendar} label="Bookings" value={totalBookings.toLocaleString()} sub={`${formatCents(grossRevenueCents)} gross`} />
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              <Stat icon={DollarSign} label="Platform revenue (10%)" value={formatCents(platformRevenueCents)} />
              <Stat icon={Trophy} label="Milestones logged" value={(stats?.milestones.length ?? 0).toLocaleString()} />
              <Stat icon={FileText} label="Resumes created" value={(stats?.resumes.length ?? 0).toLocaleString()} />
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <Card title="Signups (last 30 days)">
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={signupSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" fontSize={11} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              <Card title="Free vs Premium">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={tierData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {tierData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Card>

              <Card title="Services by category" className="lg:col-span-2">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, accent }: { icon: any; label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-5 ${accent ? "border-primary/40" : "border-border"}`} style={{ background: "var(--gradient-card)" }}>
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className={`size-4 ${accent ? "text-primary" : "text-muted-foreground"}`} />
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

function Card({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl border border-border p-5 ${className ?? ""}`} style={{ background: "var(--gradient-card)" }}>
      <h3 className="font-semibold mb-4">{title}</h3>
      {children}
    </div>
  );
}

function formatCents(c: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(c / 100);
}

function buildSignupSeries(profiles: { created_at: string | null }[]) {
  const days: { date: string; count: number }[] = [];
  const now = new Date();
  const map = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map.set(key, 0);
    days.push({ date: key.slice(5), count: 0 });
  }
  profiles.forEach((p) => {
    if (!p.created_at) return;
    const k = p.created_at.slice(0, 10);
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
  });
  return days.map((d) => {
    const fullKey = new Date(now.getFullYear(), parseInt(d.date.slice(0, 2), 10) - 1, parseInt(d.date.slice(3), 10)).toISOString().slice(0, 10);
    return { date: d.date, count: map.get(fullKey) ?? 0 };
  });
}

function aggregateBy<T>(items: T[], keyFn: (x: T) => string) {
  const m = new Map<string, number>();
  items.forEach((i) => { const k = keyFn(i); m.set(k, (m.get(k) ?? 0) + 1); });
  return Array.from(m.entries()).map(([name, value]) => ({ name, value }));
}