import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo as BrandLogo } from "@/components/Logo";
import { ArrowRight, Check } from "lucide-react";
import type React from "react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Launchpad — Your career launchpad" },
      { name: "description", content: "Find roles that fit. Tailor your resume in a click. Send applications that sound like you — not a robot." },
      { property: "og:title", content: "Launchpad — Your career launchpad" },
      { property: "og:description", content: "Find roles that fit. Tailor your resume in a click. Send applications that sound like you." },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

function Logo() {
  return (
    <Link to="/" aria-label="Launchpad home" className="text-xl">
      <BrandLogo size={34} />
    </Link>
  );
}

const navLink = "transition-colors hover:text-[var(--sun)] focus-visible:outline-none focus-visible:underline underline-offset-4";

function Nav() {
  return (
    <header className="sticky top-0 z-30 backdrop-blur bg-cream/85 border-b-2 border-ink">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        <Logo />
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link to="/resume-builder" className={`${navLink} hidden sm:inline`}>Resume Builder</Link>
          <Link to="/pricing" className={navLink}>Pricing</Link>
          <Link to="/login" className={`${navLink} hidden sm:inline`}>Sign in</Link>
          <Button asChild size="sm">
            <Link to="/signup">Get started</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

/* The hero's one moment: a listing's keywords landing in tailored bullets. */
function TailoredResumePreview() {
  const keywords = ["Design systems", "User research", "Figma"];
  return (
    <div className="brand-card w-full max-w-[360px] p-5 text-left" aria-label="Example of a resume tailored to a job listing">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-ink/10">
        <div>
          <p className="text-xs text-ink/60">Tailored for</p>
          <p className="mt-1 text-sm font-medium">Product Designer · Northwind</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-ink/60">3 keywords added</span>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {keywords.map((k) => (
          <li key={k} className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-cream px-2 py-1 text-xs">
            <Check className="size-3 text-ink/60" aria-hidden /> {k}
          </li>
        ))}
      </ul>
      <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/80">
        <li>Led the <span className="mark-hl text-ink">design system</span> rebuild across 4 product teams, cutting UI review time by a third</li>
        <li>Ran 30+ <span className="mark-hl text-ink">user research</span> sessions that reshaped the onboarding flow</li>
      </ul>
      <p className="mt-4 pt-4 border-t border-ink/10 text-xs font-mono tabular-nums text-ink/60">Tailored in about 60 seconds</p>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="container mx-auto px-6 py-12 md:py-16 grid md:grid-cols-2 gap-12 items-center md:min-h-[calc(100svh-4rem)]">
        <div>
          <h1 className="font-serif text-5xl md:text-6xl font-medium tracking-tight leading-[1.04]">
            <span className="mark-hl">Land</span> the role
            <br />
            you actually want
          </h1>
          <p className="mt-6 text-lg text-ink/75 max-w-lg leading-relaxed">
            Find roles that fit, tailor your resume to each listing, and send applications that sound like you, not a robot.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="shadow-[var(--shadow-card)] transition-[transform,background-color] active:translate-y-px">
              <Link to="/signup">Start free <ArrowRight className="size-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-cream border-2 border-ink shadow-[var(--shadow-card-sm)]">
              <Link to="/pricing">See pricing</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-ink/60">Free forever, no card needed. Want more? Try Premium free for 3 days.</p>
        </div>

        <div className="relative grid place-items-center">
          <div className="relative grid place-items-center size-[320px] sm:size-[400px]">
            <div className="absolute inset-0 rounded-full bg-[var(--sky)] border-2 border-ink" aria-hidden />
            <img
              src="/brand/mascot/astro-floating.svg"
              alt="Astro the astronaut, floating in space"
              width="420"
              height="420"
              fetchPriority="high"
              className="relative w-[300px] sm:w-[380px] max-w-full -translate-y-6 animate-bob"
            />
          </div>
          <div className="relative -mt-24 sm:-mt-28 md:mr-[-8%] md:self-end md:justify-self-end w-full flex justify-center md:justify-end">
            <TailoredResumePreview />
          </div>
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
  highlight,
  className,
}: {
  spot: string;
  eyebrow: string;
  title: string;
  body: string;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <article className={`brand-card p-6 flex flex-col ${highlight ? "bg-[var(--mint)]" : ""} ${className || ""}`}>
      <div className={`rounded-lg border-2 border-ink p-4 mb-6 grid place-items-center ${highlight ? "bg-cream" : "bg-[var(--cream)]"}`}>
        <img src={spot} alt="" width="128" height="128" className="h-28 w-auto" />
      </div>
      <p className="text-sm text-ink/60">{eyebrow}</p>
      <h3 className="mt-1 font-serif text-2xl font-medium tracking-tight">{title}</h3>
      <p className="mt-3 text-ink/75 leading-relaxed text-[0.95rem]">{body}</p>
    </article>
  );
}

function SectionLabel({ children, className = "text-ink/60" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-sm font-medium ${className}`}>{children}</p>;
}

function Features() {
  return (
    <section className="bg-[var(--butter)] border-y-2 border-ink">
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-2xl mb-12">
          <SectionLabel>How it works</SectionLabel>
          <h2 className="mt-2 font-serif text-4xl md:text-5xl font-medium tracking-tight">Job hunting, minus the busywork</h2>
          <p className="mt-4 text-lg text-ink/75 leading-relaxed">You bring the ambition. We handle the copy-paste, the rewording and the second-guessing.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <FeatureCard
            spot="/brand/spot/resume.svg"
            eyebrow="Tailor · 3 free every month"
            title="A resume made for every job"
            body="Paste a job post. About a minute later, you have a resume that speaks its language, without rewriting a thing yourself."
            highlight
            className="md:col-span-2"
          />
          <FeatureCard
            spot="/brand/spot/search.svg"
            eyebrow="Find"
            title="Jobs worth your time"
            body="Tell us what you're after and where. We'll pull in fresh listings that fit."
          />
          <FeatureCard
            spot="/brand/spot/chat-bubble.svg"
            eyebrow="Reply"
            title="Answers that sound like you"
            body="Save your real wins once. We'll turn them into application answers in your own voice."
          />
          <FeatureCard
            spot="/brand/spot/stars.svg"
            eyebrow="Benchmark"
            title="Know what to ask for"
            body="See what your role pays in your city before the salary question comes up."
          />
          <FeatureCard
            spot="/brand/spot/rocket.svg"
            eyebrow="Coach"
            title="A real person in your corner"
            body="Book a coach for interview prep or a second pair of eyes on your resume."
          />
        </div>
      </div>
    </section>
  );
}

function Showcase() {
  return (
    <section className="bg-[var(--deep-space)] text-cream border-y-2 border-ink">
      <div className="container mx-auto px-6 py-20 grid md:grid-cols-2 gap-12 items-center">
        <div className="relative grid place-items-center order-2 md:order-1">
          <div className="absolute inset-0 m-auto size-[300px] rounded-full bg-[var(--butter)]" aria-hidden />
          <img src="/brand/mascot/astro-laptop.svg" alt="Astro typing on a laptop" width="340" height="340" className="relative w-[340px] h-auto animate-bob" />
        </div>
        <div className="order-1 md:order-2">
          <SectionLabel className="text-cream/70">Why Launchpad</SectionLabel>
          <h2 className="mt-2 font-serif text-4xl md:text-5xl font-medium tracking-tight">Built for the messy middle of the job hunt</h2>
          <ul className="mt-6 space-y-3 text-cream/85 text-[1.05rem]">
            {[
              "Stop tweaking the same resume at midnight",
              "Stop ghosting promising listings because you're tired",
              "Stop sending applications that sound like everyone else",
            ].map((t) => (
              <li key={t} className="flex gap-3"><Check className="size-5 text-[var(--mint)] mt-0.5 shrink-0" aria-hidden />{t}</li>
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
      <div className="text-center max-w-xl mx-auto mb-12">
        <SectionLabel>Pricing</SectionLabel>
        <h2 className="mt-2 font-serif text-4xl md:text-5xl font-medium tracking-tight">Free forever. Premium when you're ready.</h2>
        <p className="mt-4 text-ink/75">The free plan never expires and never asks for a card. Premium comes with a 3-day free trial.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <div className="brand-card p-8">
          <p className="text-sm font-medium">Free</p>
          <p className="font-serif text-4xl font-medium mt-1 tabular-nums">$0<span className="text-base font-sans text-ink/60 font-normal">/forever</span></p>
          <p className="mt-1 text-sm text-ink/60">No card needed, ever</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["3 tailored resumes every month", "Search fresh job listings", "Save every job you like", "Browse the coach marketplace"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-ink/60 mt-0.5 shrink-0" aria-hidden />{f}</li>
            ))}
          </ul>
        </div>
        <div className="brand-card p-8 bg-[var(--butter)]">
          <p className="text-sm font-medium">Premium</p>
          <p className="font-serif text-4xl font-medium mt-1 tabular-nums">$19<span className="text-base font-sans text-ink/70 font-normal">/month</span></p>
          <p className="mt-1 text-sm text-ink/70">Free for your first 3 days. Cancel before then and you pay nothing.</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Everything in Free", "Unlimited tailored resumes", "Application answers in your voice", "Career memory bank", "Salary estimator", "Priority job refresh"].map((f) => (
              <li key={f} className="flex gap-2"><Check className="size-4 text-ink mt-0.5 shrink-0" aria-hidden />{f}</li>
            ))}
          </ul>
          <Button asChild className="mt-6 w-full" size="lg"><Link to="/signup">Start 3-day free trial</Link></Button>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="container mx-auto px-6 pb-24">
      <div className="brand-card p-12 text-center bg-[var(--bloom)]">
        <h2 className="font-serif text-4xl md:text-5xl font-medium tracking-tight max-w-xl mx-auto">Ready when you are</h2>
        <p className="mt-3 text-ink/75 max-w-md mx-auto">Setup takes about two minutes. Astro will be waiting.</p>
        <Button asChild size="lg" className="mt-8 shadow-[var(--shadow-card)]">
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
        <p className="text-ink/60">
          <BrandLogo size={22} className="text-ink align-middle" /> · © {new Date().getFullYear()}
        </p>
        <div className="flex gap-6">
          <Link to="/pricing" className={navLink}>Pricing</Link>
          <Link to="/login" className={navLink}>Sign in</Link>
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
