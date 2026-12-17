import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { Check } from "lucide-react";
import { useState } from "react";
import { authStore } from "@/lib/auth-store";
import { StripeEmbeddedCheckout } from "@/components/StripeEmbeddedCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { usePremium } from "@/hooks/use-premium";

export const Route = createFileRoute("/pricing")({
  component: Pricing,
  head: () => ({
    meta: [
      { title: "Pricing — Launchpad" },
      { name: "description", content: "Free forever, no card needed. Premium is $19 a month with a 3-day free trial." },
      { property: "og:title", content: "Pricing — Launchpad" },
      { property: "og:description", content: "Free forever, no card needed. Premium adds unlimited tailored resumes and application answers in your voice." },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
  }),
});

function Pricing() {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const navigate = useNavigate();
  const isPremium = usePremium();

  const handleSubscribe = () => {
    if (!authStore.session?.user) {
      navigate({ to: "/signup" });
      return;
    }
    setCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <PaymentTestModeBanner />
      <header className="border-b-2 border-ink bg-cream">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
          <Button asChild size="sm"><Link to="/signup">Get started</Link></Button>
        </div>
      </header>
      <main className="container mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="font-serif text-5xl font-semibold tracking-tight">Simple, honest pricing</h1>
          <p className="mt-3 text-ink/70">The free plan is free forever, no card needed. Premium starts with a 3-day free trial.</p>
        </div>
        {checkoutOpen ? (
          <div className="max-w-3xl mx-auto">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">Start your 3-day free trial</h2>
              <button className="text-sm underline" onClick={() => setCheckoutOpen(false)}>Back to plans</button>
            </div>
            <StripeEmbeddedCheckout
              priceId="premium_monthly"
              returnUrl={`${window.location.origin}/pricing?checkout=success&session_id={CHECKOUT_SESSION_ID}`}
            />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Tier name="Free" price="$0" cadence="forever" note="No card needed, ever." features={["3 tailored resumes every month", "Search fresh job listings", "Save every job you like", "Browse the coach marketplace"]} cta="Start free" />
            <Tier
              highlighted
              name="Premium"
              price="$19"
              cadence="per month"
              note="Free for your first 3 days. Cancel before the trial ends and you won't be charged."
              features={["Everything in Free", "Unlimited tailored resumes", "Application answers in your voice", "Career memory bank", "Salary estimator", "Priority job refresh"]}
              cta={isPremium ? "You're subscribed" : "Start 3-day free trial"}
              onCta={isPremium ? undefined : handleSubscribe}
              disabled={!!isPremium}
            />
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Tier({ name, price, cadence, note, features, cta, highlighted, onCta, disabled }: { name: string; price: string; cadence: string; note?: string; features: string[]; cta: string; highlighted?: boolean; onCta?: () => void; disabled?: boolean }) {
  return (
    <div
      className={`brand-card p-8 ${highlighted ? "bg-[var(--butter)]" : ""}`}
    >
      {highlighted && <span className="text-xs px-3 py-1 rounded-full bg-[var(--sun)] text-cream border-2 border-ink font-semibold">Most popular</span>}
      <p className="text-sm font-semibold mt-3">{name}</p>
      <p className="font-serif text-4xl font-semibold mt-1">{price}<span className="text-base font-sans text-ink/60 font-normal"> {cadence}</span></p>
      {note && <p className="mt-2 text-sm text-ink/70">{note}</p>}
      <ul className="mt-6 space-y-3 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2"><Check className="size-4 text-[var(--sun)] mt-0.5" />{f}</li>
        ))}
      </ul>
      {onCta ? (
        <Button className="mt-8 w-full" size="lg" variant={highlighted ? "default" : "outline"} onClick={onCta} disabled={disabled}>
          {cta}
        </Button>
      ) : (
        <Button asChild className="mt-8 w-full" size="lg" variant={highlighted ? "default" : "outline"}>
          <Link to="/signup">{cta}</Link>
        </Button>
      )}
    </div>
  );
}