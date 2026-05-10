import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Check, Sparkles } from "lucide-react";

export const Route = createFileRoute("/pricing")({
  component: Pricing,
  head: () => ({
    meta: [
      { title: "Pricing — JobMatch" },
      { name: "description", content: "Simple pricing. Free for the basics, $19/month for the full AI toolkit." },
    ],
  }),
});

function Pricing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="size-7 rounded-lg grid place-items-center" style={{ background: "var(--gradient-hero)" }}>
              <Sparkles className="size-4 text-primary-foreground" />
            </span>
            JobMatch
          </Link>
          <Button asChild size="sm"><Link to="/signup">Get started</Link></Button>
        </div>
      </header>
      <main className="container mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">Simple, honest pricing</h1>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade when you're ready to apply at scale.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Tier name="Free" price="$0" cadence="forever" features={["Job dashboard with AI scoring", "Daily email digest", "3 resume tailors per month", "Save unlimited jobs"]} cta="Start free" />
          <Tier highlighted name="Premium" price="$19" cadence="per month" features={["Everything in Free", "Unlimited resume tailoring", "AI application responses", "Career memory bank", "Priority job refresh"]} cta="Start free trial" />
        </div>
      </main>
    </div>
  );
}

function Tier({ name, price, cadence, features, cta, highlighted }: { name: string; price: string; cadence: string; features: string[]; cta: string; highlighted?: boolean }) {
  return (
    <div
      className={`rounded-2xl p-8 border ${highlighted ? "border-primary/40" : "border-border bg-card"}`}
      style={highlighted ? { background: "var(--gradient-card)", boxShadow: "var(--shadow-glow)" } : undefined}
    >
      {highlighted && <span className="text-xs px-3 py-1 rounded-full bg-primary text-primary-foreground">Most popular</span>}
      <p className="text-sm text-muted-foreground mt-3">{name}</p>
      <p className="text-4xl font-semibold mt-1">{price}<span className="text-base text-muted-foreground font-normal"> {cadence}</span></p>
      <ul className="mt-6 space-y-3 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2"><Check className="size-4 text-success mt-0.5" />{f}</li>
        ))}
      </ul>
      <Button asChild className="mt-8 w-full" size="lg" variant={highlighted ? "default" : "outline"}>
        <Link to="/signup">{cta}</Link>
      </Button>
    </div>
  );
}