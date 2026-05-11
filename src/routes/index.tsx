import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Launchpad — Your career launchpad" },
      { name: "description", content: "Find roles that fit. Tailor your resume in a click. Send applications that sound like you — not a robot." },
      { property: "og:title", content: "Launchpad — Your career launchpad" },
      { property: "og:description", content: "Find roles that fit. Tailor your resume in a click. Send applications that sound like you." },
    ],
  }),
});

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-serif font-semibold text-xl tracking-tight">
      Launchpad
    </Link>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 backdrop-blur bg-cream/85 border-b-2 border-ink">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        <Logo />
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link to="/pricing" className="hover:text-[var(--sun)] transition">Pricing</Link>
          <Link to="/login" className="hover:text-[var(--sun)] transition hidden sm:inline">Sign in</Link>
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
      {/* decorative blobs */}
      <div className="pointer-events-none absolute -top-32 -left-40 w-[360px] opacity-60 animate-drift" aria-hidden>
        <img src="/brand/spot/blobs.svg" alt="" className="w-full" />
      </div>
      <div className="pointer-events-none absolute top-10 -right-20 w-64 opacity-70 animate-drift" style={{ animationDelay: "1.4s" }} aria-hidden>
        <img src="/brand/spot/stars.svg" alt="" className="w-full" />
      </div>

      <div className="container mx-auto px-6 pt-8 md:pt-10 pb-20 grid md:grid-cols-2 gap-10 items-center relative">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-butter px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            ✦ Free, unlimited resume tailoring
          </span>
          <h1 className="mt-6 font-serif text-5xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
            Land the role
            <br />
            you actually
            <span className="relative inline-block ml-3">
              <span className="relative z-10">want.</span>
              <span className="absolute inset-x-0 bottom-1 h-3 bg-[var(--bloom)] -z-0" aria-hidden />
            </span>
          </h1>
          <p className="mt-6 text-lg text-ink/75 max-w-lg leading-relaxed">
            Launchpad rewrites your resume for every role you apply to — free, unlimited, forever. Then it finds jobs that fit and helps you draft replies that sound human.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="shadow-[var(--shadow-card)] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[var(--shadow-card-lg)] transition-all">
              <Link to="/signup">Start free <ArrowRight className="size-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-cream border-2 border-ink shadow-[var(--shadow-card-sm)]">
              <Link to="/pricing">See pricing</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-ink/60">Unlimited resume tailoring on the free plan. No credit card.</p>
        </div>

        <div className="relative grid place-items-center">
          {/* Floating proof chips in the gap */}
          <div
            className="hidden md:flex absolute -left-32 lg:-left-44 top-6 z-20 items-center gap-2 brand-card bg-[var(--mint)] px-3 py-2 rotate-[-6deg] shadow-[var(--shadow-card-sm)] animate-bob"
            style={{ animationDelay: "0.4s" }}
          >
            <span className="text-xl">🎁</span>
            <div className="leading-tight">
              <div className="font-serif text-base font-semibold">$0 forever</div>
              <div className="text-[11px] text-ink/60 uppercase tracking-wider">resume tailoring</div>
            </div>
          </div>
          <div
            className="hidden md:flex absolute -left-20 lg:-left-28 bottom-8 z-20 items-center gap-2 brand-card bg-butter px-3 py-2 rotate-[4deg] shadow-[var(--shadow-card-sm)] animate-bob"
            style={{ animationDelay: "1.1s" }}
          >
            <span className="text-xl">⚡</span>
            <div className="leading-tight">
              <div className="font-serif text-base font-semibold">60 sec</div>
              <div className="text-[11px] text-ink/60 uppercase tracking-wider">per tailored resume</div>
            </div>
          </div>
          <img
            src="/brand/spot/stars.svg"
            alt=""
            aria-hidden
            className="hidden md:block absolute left-2 lg:left-6 top-1/2 -translate-y-1/2 w-20 opacity-80 animate-drift pointer-events-none"
            style={{ animationDelay: "0.7s" }}
          />
          <div className="absolute inset-0 m-auto size-[360px] rounded-full bg-[var(--sky)] border-2 border-ink" aria-hidden />
          <img
            src="/brand/mascot/astro-floating.svg"
            alt="Astro the astronaut, floating in space"
            className="relative w-[420px] max-w-full animate-bob"
          />
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  spot,
  eyebrow,
  title,
  body,
  tint,
  highlight,
  badge,
  className,
}: {
  spot: string;
  eyebrow: string;
  title: string;
  body: string;
  tint: string;
  highlight?: boolean;
  badge?: string;
  className?: string;
}) {
  return (
    <article
      className={`brand-card p-7 flex flex-col relative ${highlight ? "ring-2 ring-ink shadow-[var(--shadow-card-lg)] bg-[var(--mint)]/40" : ""} ${className || ""}`}
    >
      {badge && (
        <span className="absolute -top-3 left-6 z-10 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--sun)] text-cream border-2 border-ink shadow-[var(--shadow-card-sm)]">
          {badge}
        </span>
      )}
      <div className="rounded-xl border-2 border-ink p-4 mb-5 grid place-items-center" style={{ background: tint }}>
        <img src={spot} alt="" className="h-32" />
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--sun)]">{eyebrow}</p>
      <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-3 text-ink/70 leading-relaxed text-[0.95rem]">{body}</p>
    </article>
  );
}

function Features() {
  return (
    <section className="relative bg-[var(--butter)] border-y-2 border-ink">
      {/* Marquee strip — bridges the hero to the features visually */}
      <div className="bg-[var(--deep-space)] text-cream border-b-2 border-ink overflow-hidden">
        <div className="flex gap-10 whitespace-nowrap py-3 animate-marquee text-sm font-semibold uppercase tracking-wider">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex gap-10 shrink-0">
              <span className="flex items-center gap-2">✦ Free unlimited resume tailoring</span>
              <span className="flex items-center gap-2 text-[var(--butter)]">✦ AI job matching</span>
              <span className="flex items-center gap-2">✦ Human-sounding replies</span>
              <span className="flex items-center gap-2 text-[var(--bloom)]">✦ Salary estimator</span>
              <span className="flex items-center gap-2">✦ 1:1 coaching marketplace</span>
              <span className="flex items-center gap-2 text-[var(--mint)]">✦ No credit card</span>
            </div>
          ))}
        </div>
      </div>
      <div className="container mx-auto px-6 py-20 relative">
        <img
          src="/brand/spot/stars.svg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute -top-6 right-6 w-24 opacity-70 animate-drift"
        />
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--sun)]">How it works</p>
          <h2 className="mt-2 font-serif text-4xl md:text-5xl font-semibold tracking-tight">Five tools. One smoother search.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
        <FeatureCard
          spot="/brand/spot/resume.svg"
          eyebrow="Tailor — always free"
          title="A fresh resume for every job"
          body="Paste a listing, get a sharper resume in under a minute — reordered bullets, integrated keywords, a tighter summary. Others charge $20+/mo for this. We never will."
          tint="var(--mint)"
          highlight
          badge="Free forever"
          className="md:col-span-2 md:row-span-1"
        />
        <FeatureCard
          spot="/brand/spot/search.svg"
          eyebrow="Find"
          title="Jobs that actually fit"
          body="Tell us what you're after. We pull fresh listings, score every one for fit, and send a digest of the best matches."
          tint="var(--butter)"
        />
        <FeatureCard
          spot="/brand/spot/chat-bubble.svg"
          eyebrow="Reply"
          title="Replies that sound like you"
          body="Build a memory bank of real wins. Launchpad uses it to draft 150–250 word answers that read like a thoughtful human."
          tint="var(--bloom)"
        />
        <FeatureCard
          spot="/brand/spot/stars.svg"
          eyebrow="Benchmark"
          title="Know your number"
          body="Estimate realistic salary ranges by role, location, and experience — so you walk into negotiations with data, not guesses."
          tint="var(--sky)"
        />
        <FeatureCard
          spot="/brand/spot/rocket.svg"
          eyebrow="Coach"
          title="1:1 help when you need it"
          body="Browse vetted coaches for interview prep, resume reviews, and career guidance. Book a session in minutes."
          tint="var(--bloom)"
        />
        </div>
      </div>
    </section>
  );
}

function Showcase() {
  return (
    <section className="bg-[var(--deep-space)] text-cream border-y-2 border-ink relative overflow-hidden">
      <div className="container mx-auto px-6 py-20 grid md:grid-cols-2 gap-10 items-center">
        <div className="relative grid place-items-center order-2 md:order-1">
          <div className="absolute inset-0 m-auto size-[300px] rounded-full bg-[var(--butter)]" aria-hidden />
          <img src="/brand/mascot/astro-laptop.svg" alt="Astro typing on a laptop" className="relative w-[340px] animate-bob" />
        </div>
        <div className="order-1 md:order-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--butter)]">Your unfair advantage</p>
          <h2 className="mt-2 font-serif text-4xl md:text-5xl font-semibold tracking-tight">Built for the messy middle of the job hunt.</h2>
          <ul className="mt-6 space-y-3 text-cream/85 text-[1.05rem]">
            {[
              "Stop tweaking the same resume at midnight.",
              "Stop ghosting promising listings because you're tired.",
              "Stop sending applications that sound like everyone else.",
            ].map((t) => (
              <li key={t} className="flex gap-3"><Check className="size-5 text-[var(--mint)] mt-1 shrink-0" />{t}</li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-8 bg-[var(--sun)] text-cream border-2 border-ink shadow-[var(--shadow-card)]">
            <Link to="/signup">Try it free <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function PricingTeaser() {
  return (
    <section className="container mx-auto px-6 py-20">
      <div className="text-center max-w-xl mx-auto mb-10">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--sun)]">Pricing</p>
        <h2 className="mt-2 font-serif text-4xl md:text-5xl font-semibold tracking-tight">Free to start. Worth it to stay.</h2>
      </div>
      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <div className="brand-card p-8">
          <p className="text-sm font-semibold">Free</p>
          <p className="font-serif text-4xl font-semibold mt-1">$0<span className="text-base font-sans text-ink/60 font-normal">/forever</span></p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Job search with AI scoring", "Daily, weekly or monthly digest", "3 resume tailors per month", "Browse the coach marketplace"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-[var(--sun)] mt-0.5" />{f}</li>
            ))}
          </ul>
        </div>
        <div className="brand-card p-8 relative bg-[var(--butter)]">
          <span className="absolute -top-3 left-8 text-xs px-3 py-1 rounded-full bg-[var(--sun)] text-cream border-2 border-ink font-semibold">Premium</span>
          <p className="text-sm font-semibold">Premium</p>
          <p className="font-serif text-4xl font-semibold mt-1">$19<span className="text-base font-sans text-ink/70 font-normal">/month</span></p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Everything in Free", "Unlimited resume tailoring", "AI application replies", "Career memory bank", "Salary estimator", "Priority job refresh"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-ink mt-0.5" />{f}</li>
            ))}
          </ul>
          <Button asChild className="mt-6 w-full" size="lg"><Link to="/signup">Start free trial</Link></Button>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="container mx-auto px-6 pb-24">
      <div className="brand-card p-12 text-center bg-[var(--bloom)] relative overflow-hidden">
        <img src="/brand/spot/rocket.svg" alt="" className="absolute -right-6 -bottom-6 w-40 opacity-90 hidden md:block" aria-hidden />
        <h2 className="font-serif text-4xl md:text-5xl font-semibold tracking-tight max-w-xl mx-auto">Ready when you are.</h2>
        <p className="mt-3 text-ink/75 max-w-md mx-auto">Set up takes about two minutes. Astro will be waiting.</p>
        <Button asChild size="lg" className="mt-7 shadow-[var(--shadow-card)]">
          <Link to="/signup">Create your account <ArrowRight className="size-4" /></Link>
        </Button>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t-2 border-ink bg-cream">
      <div className="container mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-2 text-ink/70">
          <span className="size-6 rounded-full bg-[var(--sun)] border-2 border-ink" />
          © {new Date().getFullYear()} Launchpad
        </div>
        <div className="flex gap-6">
          <Link to="/pricing" className="hover:text-[var(--sun)]">Pricing</Link>
          <Link to="/login" className="hover:text-[var(--sun)]">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <Nav />
      <main>
        <Hero />
        <Features />
        <Showcase />
        <PricingTeaser />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
