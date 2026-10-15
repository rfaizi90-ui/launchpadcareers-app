import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";

function sanitizeNext(next: unknown): string | undefined {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) return undefined;
  return next;
}

export const Route = createFileRoute("/login")({
  component: Login,
  validateSearch: (s: Record<string, unknown>): { next?: string } => ({ next: sanitizeNext(s.next) || undefined }),
  beforeLoad: async ({ search }) => {
    if (typeof window === "undefined") return;
    const _sess = await authStore.ready(); const data = { session: _sess };
    if (data.session) {
      if (search.next) { window.location.href = search.next; throw new Error("redirecting"); }
      throw redirect({ to: "/dashboard/resume" });
    }
  },
  head: () => ({
    meta: [
      { title: "Sign in — Launchpad" },
      { name: "description", content: "Sign in to Launchpad to tailor your resume, track applications, and manage your job search in one place." },
      { property: "og:title", content: "Sign in — Launchpad" },
      { property: "og:description", content: "Sign in to Launchpad to tailor your resume, track applications, and manage your job search." },
    ],
    links: [{ rel: "canonical", href: "/login" }],
  }),
});

function Login() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back!");
    if (next) { window.location.href = next; return; }
    // Route admins to the admin portal
    let isAdmin = false;
    if (data.user) {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();
      isAdmin = !!roleRow;
    }
    navigate({ to: isAdmin ? "/admin" : "/dashboard/resume" });
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Launchpad account">
      <GoogleButton label="Sign in with Google" next={next} />
      <OrDivider />
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="pw">Password</Label><Input id="pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
      </form>
      <p className="text-center text-sm text-muted-foreground mt-6">No account? <Link to="/signup" search={next ? { next } : undefined} className="text-primary hover:underline">Create one</Link></p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between p-12 bg-[var(--deep-space)] text-cream relative overflow-hidden border-r-2 border-ink">
        <Link to="/" className="flex items-center gap-2 font-serif text-xl font-semibold relative z-10">
          Launchpad
        </Link>
        <img src="/brand/mascot/astro-floating.svg" alt="" className="absolute right-0 top-8 w-[360px] opacity-95 animate-bob" aria-hidden />
        <div className="relative z-10 mt-auto">
          <p className="font-serif text-3xl font-medium leading-snug max-w-sm">"Stopped sending generic resumes. Started getting interviews."</p>
          <p className="mt-3 text-sm opacity-75">— John C.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground mt-1 mb-8">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}