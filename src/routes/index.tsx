import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Briefcase, FileText, MessageSquareQuote, Sparkles, Check } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "JobMatch — AI copilot for job seekers" },
      { name: "description", content: "Find roles that actually fit, tailor your resume to each job, and draft application responses that sound like you. Powered by AI." },
    ],
  }),
});

function Nav() {
  return (
    <header className="sticky top-0 z-30 backdrop-blur bg-background/70 border-b border-border">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="size-7 rounded-lg grid place-items-center" style={{ background: "var(--gradient-hero)" }}>
            <Sparkles className="size-4 text-primary-foreground" />
          </span>
          JobMatch
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link to="/pricing" className="text-muted-foreground hover:text-foreground transition">Pricing</Link>
          <Link to="/login" className="text-muted-foreground hover:text-foreground transition">Sign in</Link>
          <Button asChild size="sm">
            <Link to="/signup">Get started</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 opacity-30" style={{ background: "radial-gradient(60% 50% at 50% 0%, oklch(0.65 0.19 255 / 0.4), transparent 70%)" }} />
      <div className="container mx-auto px-6 pt-24 pb-20 text-center max-w-4xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="size-3 text-primary" />
          AI-powered job seeker platform
        </span>
        <h1 className="mt-6 text-5xl md:text-6xl font-semibold tracking-tight leading-[1.05]">
          Land the right role.
          <br />
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--gradient-hero)" }}>
            Without the busywork.
          </span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          JobMatch finds jobs that actually fit, rewrites your resume for each one, and helps you draft application responses that sound like you — not a robot.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="shadow-[var(--shadow-glow)]">
            <Link to="/signup">Start free <ArrowRight className="size-4" /></Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/pricing">See pricing</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Feature({ icon: Icon, eyebrow, title, body }: { icon: typeof Briefcase; eyebrow: string; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border p-8" style={{ background: "var(--gradient-card)", boxShadow: "var(--shadow-card)" }}>
      <div className="size-10 rounded-xl grid place-items-center mb-5" style={{ background: "var(--gradient-hero)" }}>
        <Icon className="size-5 text-primary-foreground" />
      </div>
      <p className="text-xs uppercase tracking-wider text-primary mb-2">{eyebrow}</p>
      <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-3 text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

function Features() {
  return (
    <section className="container mx-auto px-6 py-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Three layers, one workflow</h2>
        <p className="mt-3 text-muted-foreground">Each feature builds on the last — from finding roles to landing them.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <Feature icon={Briefcase} eyebrow="Layer 1" title="Job dashboard" body="Set your profile once. We pull fresh listings, score every one for fit, and send a daily digest of the best matches." />
        <Feature icon={FileText} eyebrow="Layer 2" title="Resume tailoring" body="Paste your base resume and pick a job. Get a tailored version with reordered bullets, integrated keywords, and a sharper summary — without fabrication." />
        <Feature icon={MessageSquareQuote} eyebrow="Layer 3 · Premium" title="Application responses" body="Build a memory bank of your real achievements. We draw from it to write 150-250 word responses that sound like a sharp, self-aware professional — not AI." />
      </div>
    </section>
  );
}

function PricingTeaser() {
  return (
    <section className="container mx-auto px-6 py-20">
      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <div className="rounded-2xl border border-border p-8 bg-card">
          <p className="text-sm text-muted-foreground">Free</p>
          <p className="text-3xl font-semibold mt-1">$0<span className="text-base text-muted-foreground font-normal">/forever</span></p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Job dashboard with AI scoring", "Daily email digest", "3 resume tailors per month"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-success mt-0.5" />{f}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-primary/40 p-8 relative" style={{ background: "var(--gradient-card)", boxShadow: "var(--shadow-glow)" }}>
          <span className="absolute -top-3 left-8 text-xs px-3 py-1 rounded-full bg-primary text-primary-foreground">Premium</span>
          <p className="text-sm text-muted-foreground">Premium</p>
          <p className="text-3xl font-semibold mt-1">$19<span className="text-base text-muted-foreground font-normal">/month</span></p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Everything in Free", "Unlimited resume tailoring", "AI application responses", "Career memory bank", "Priority job refresh"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-success mt-0.5" />{f}</li>
            ))}
          </ul>
          <Button asChild className="mt-6 w-full" size="lg"><Link to="/signup">Start free trial</Link></Button>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border mt-10">
      <div className="container mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} JobMatch</p>
        <div className="flex gap-6">
          <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link to="/login" className="hover:text-foreground">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <main>
        <Hero />
        <Features />
        <PricingTeaser />
      </main>
      <Footer />
    </div>
  );
}