import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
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
      { name: "description", content: "Free for the basics. $19/month for the full Launchpad toolkit." },
      { property: "og:title", content: "Pricing — Launchpad" },
      { property: "og:description", content: "Free to start. $19/month unlocks unlimited resume tailoring, AI replies, and more." },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Launchpad",
          description: "Career platform for job search, resume tailoring, and AI-assisted applications.",
          brand: { "@type": "Brand", name: "Launchpad" },
          offers: [
            {
              "@type": "Offer",
              name: "Free",
              price: "0",
              priceCurrency: "USD",
              url: "https://launchpadcareers.app/pricing",
            },
            {
              "@type": "Offer",
              name: "Premium",
              price: "19",
              priceCurrency: "USD",
              url: "https://launchpadcareers.app/pricing",
            },
          ],
        }),
      },
    ],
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
          <Link to="/" className="flex items-center gap-2 font-serif text-xl font-semibold">
            Launchpad
          </Link>
          <Button asChild size="sm"><Link to="/signup">Get started</Link></Button>
        </div>
      </header>
      <main className="container mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="font-serif text-5xl font-semibold tracking-tight">Simple, honest pricing</h1>
          <p className="mt-3 text-ink/70">Start free. Upgrade when you're ready to apply at scale.</p>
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
            <Tier name="Free" price="$0" cadence="forever" features={["Job search with AI scoring", "Daily, weekly or monthly digest", "3 resume tailors per month", "Save unlimited jobs"]} cta="Start free" />
            <Tier
              highlighted
              name="Premium"
              price="$19"
              cadence="per month"
              features={["3-day free trial", "Everything in Free", "Unlimited resume tailoring", "AI application responses", "Career memory bank", "Priority job refresh"]}
              cta={isPremium ? "You're subscribed" : "Start 3-day free trial"}
              onCta={isPremium ? undefined : handleSubscribe}
              disabled={!!isPremium}
            />
          </div>
        )}
      </main>
    </div>
  );
}

function Tier({ name, price, cadence, features, cta, highlighted, onCta, disabled }: { name: string; price: string; cadence: string; features: string[]; cta: string; highlighted?: boolean; onCta?: () => void; disabled?: boolean }) {
  return (
    <div
      className={`brand-card p-8 ${highlighted ? "bg-[var(--butter)]" : ""}`}
    >
      {highlighted && <span className="text-xs px-3 py-1 rounded-full bg-[var(--sun)] text-cream border-2 border-ink font-semibold">Most popular</span>}
      <p className="text-sm font-semibold mt-3">{name}</p>
      <p className="font-serif text-4xl font-semibold mt-1">{price}<span className="text-base font-sans text-ink/60 font-normal"> {cadence}</span></p>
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