import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AuthShell } from "./login";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import { sendTransactionalEmail } from "@/lib/email/send";

export const Route = createFileRoute("/signup")({
  component: Signup,
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const n = s.next;
    return { next: typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : undefined };
  },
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
      { title: "Sign up — Launchpad" },
      { name: "description", content: "Create a free Launchpad account to tailor resumes, find matching jobs, and send better applications in minutes." },
      { property: "og:title", content: "Sign up — Launchpad" },
      { property: "og:description", content: "Create a free Launchpad account and start applying smarter today." },
    ],
    links: [{ rel: "canonical", href: "/signup" }],
  }),
});

function Signup() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const emailRedirectTo = `${window.location.origin}${next ?? "/dashboard/resume"}`;
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: name }, emailRedirectTo },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Account created!");
    void sendTransactionalEmail({
      templateName: "welcome",
      recipientEmail: email,
      idempotencyKey: `welcome-${email.toLowerCase()}`,
      templateData: { name },
    });
    if (next) { window.location.href = next; return; }
    navigate({ to: "/dashboard/onboarding" });
  };

  return (
    <AuthShell title="Create your account">
      <GoogleButton label="Sign up with Google" next={next} />
      <OrDivider />
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="n">Full name</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="e">Email</Label><Input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="p">Password</Label><Input id="p" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creating…" : "Create account"}</Button>
      </form>
      <p className="text-center text-xs text-muted-foreground mt-3">
        Free plan — no credit card. Upgrade to Premium any time with a 3-day free trial.
      </p>
      <p className="text-center text-sm text-muted-foreground mt-6">Already have one? <Link to="/login" search={next ? { next } : undefined} className="text-primary hover:underline">Sign in</Link></p>
    </AuthShell>
  );
}