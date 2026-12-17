import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ArrowRight, Check } from "lucide-react";
import type React from "react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Launchpad — Your career launchpad" },
      {
        name: "description",
        content:
          "Find roles that fit, tailor your resume to each listing, and answer application questions in your own voice, not a robot's.",
      },
      { property: "og:title", content: "Launchpad — Your career launchpad" },
      {
        property: "og:description",
        content:
          "Find roles that fit, tailor your resume to each listing, and answer application questions in your own voice.",
      },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

const sunButton =
  "pop-btn inline-flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-[var(--sun)] px-6 py-3.5 text-base font-semibold text-ink shadow-[var(--shadow-card)]";

function SectionLabel({
  children,
  className = "text-ink/60",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={`font-mono text-xs font-semibold uppercase tracking-[0.12em] ${className}`}>
      {children}
    </p>
  );
}

function Hero() {
  return (
    <section className="bg-stars relative overflow-hidden bg-[var(--deep-space)] text-cream border-b-2 border-ink">
      <div className="container mx-auto px-6 pt-12 pb-20 md:pt-16 md:pb-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <p className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-[var(--butter)] px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
            <span className="size-2 rounded-full bg-[var(--mint)] animate-twinkle" aria-hidden />
            All systems go
          </p>
          <h1 className="mt-5 font-serif text-5xl sm:text-6xl lg:text-7xl font-medium tracking-tight leading-[1.02]">
            Your career, cleared for <em className="text-[var(--sun)]">liftoff</em>
          </h1>
          <p className="mt-6 text-lg text-cream/85 max-w-lg leading-relaxed">
            Find roles that fit, tailor your resume to each listing, and answer application
            questions in your own voice, not a robot's.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup" className={sunButton}>
              Start free <ArrowRight className="size-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center rounded-xl border-2 border-cream px-6 py-3.5 text-base font-semibold text-cream transition-colors hover:bg-cream/10"
            >
              See how it works
            </a>
          </div>
          <p className="mt-4 text-sm text-cream/70">
            Free forever, no card needed. Want more? Try Premium free for 3 days.
          </p>
        </div>

        <div className="relative grid place-items-center min-h-[340px] sm:min-h-[440px]">
          <div
            className="absolute size-[320px] sm:size-[420px] rounded-full border-2 border-dashed border-cream/45 animate-orbit"
            aria-hidden
          >
            <span className="absolute -top-3.5 left-1/2 size-[26px] rounded-full border-[2.5px] border-ink bg-[var(--butter)]" />
            <span className="absolute bottom-10 right-2.5 size-4 rounded-full border-[2.5px] border-ink bg-[var(--sky)]" />
          </div>
          <div
            className="absolute size-[230px] sm:size-[300px] rounded-full border-[3px] border-ink bg-[var(--sun)]"
            aria-hidden
          />
          <img
            src="/brand/mascot/astro-floating.svg"
            alt="Astro the astronaut, floating in space"
            width="340"
            height="340"
            fetchPriority="high"
            className="relative w-[260px] sm:w-[340px] max-w-[90%] animate-bob"
          />
        </div>
      </div>
    </section>
  );
}

type Step = {
  label: string;
  pill: string;
  artBg: string;
  img: string;
  alt: string;
  imgClass: string;
  title: React.ReactNode;
  body: string;
};

const steps: Step[] = [
  {
    label: "Step 1 · Find",
    pill: "bg-[var(--butter)]",
    artBg: "bg-[var(--sky)]",
    img: "/brand/spot/search.svg",
    alt: "",
    imgClass: "w-[180px]",
    title: "Jobs that fit, all in one place",
    body: "Tell us the roles, cities and remote options you want. Fresh listings that match show up in one spot, not forty open tabs.",
  },
  {
    label: "Step 2 · Tailor · 1 free every day",
    pill: "bg-[var(--mint)]",
    artBg: "bg-[var(--butter)]",
    img: "/brand/mascot/astro-resume.svg",
    alt: "Astro holding a resume",
    imgClass: "w-[220px]",
    title: "Paste a job, get a tailored resume",
    body: "Copy the job description into the resume tailor and get a version built for that role in about a minute. Your best bullets move up, the right keywords get worked in, and it still sounds like you.",
  },
  {
    label: "Step 3 · Apply",
    pill: "bg-[var(--sky)]",
    artBg: "bg-[var(--bloom)]",
    img: "/brand/mascot/astro-laptop.svg",
    alt: "Astro typing on a laptop",
    imgClass: "w-[220px]",
    title: "Application questions, responses generated for you",
    body: "Save your accomplishments to your memory bank once. Launchpad turns them into answers for “Why this role?” and “Tell us about a time when…”",
  },
  {
    label: "Step 4 · Interview",
    pill: "bg-[var(--bloom)]",
    artBg: "bg-[var(--mint)]",
    img: "/brand/spot/chat-bubble.svg",
    alt: "",
    imgClass: "w-[180px]",
    title: "More callbacks, fewer crickets",
    body: "Applications that fit the role and sound like a real person stand out, so more of them turn into interviews.",
  },
  {
    label: "Step 5 · Land it",
    pill: "bg-[var(--butter)]",
    artBg: "bg-[var(--sun)]",
    img: "/brand/mascot/astro-floating.svg",
    alt: "Astro celebrating",
    imgClass: "w-[240px]",
    title: (
      <>
        Land the job you <em className="text-[var(--sun)]">actually</em> want
      </>
    ),
    body: "Offer in hand, liftoff. Your next chapter starts here.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16">
      <div className="container mx-auto px-6 pt-20 md:pt-24 pb-6 text-center max-w-3xl">
        <SectionLabel>How it works</SectionLabel>
        <h2 className="mt-3 font-serif text-4xl md:text-6xl font-medium tracking-tight leading-[1.05]">
          Five steps from search to <em className="text-[var(--sun)]">hired</em>
        </h2>
        <p className="mt-4 text-lg text-ink/75 leading-relaxed max-w-xl mx-auto">
          Here's where Launchpad does the heavy lifting at every stage of your job hunt.
        </p>
      </div>
      <ol className="container mx-auto max-w-5xl px-6 pt-6 pb-16 flex flex-col gap-12 md:gap-14 dashed-path">
        {steps.map((step, i) => (
          <li
            key={step.label}
            className={`flex flex-col items-center gap-6 md:gap-12 ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}
          >
            <div
              className={`lift w-full md:flex-1 min-w-0 grid place-items-center rounded-3xl border-[2.5px] border-ink p-7 shadow-[5px_5px_0_0_var(--ink)] hover:rotate-[-2deg] ${step.artBg}`}
            >
              <img
                src={step.img}
                alt={step.alt}
                width="240"
                height="240"
                loading="lazy"
                className={`max-w-full h-auto animate-bob ${step.imgClass}`}
                style={{ animationDelay: `${i * 0.4}s` }}
              />
            </div>
            <div className="w-full md:flex-1 min-w-0 bg-cream py-2">
              <p
                className={`inline-block rounded-full border-2 border-ink px-3 py-0.5 text-[13px] font-bold ${step.pill}`}
              >
                {step.label}
              </p>
              <h3 className="mt-3 font-serif text-3xl md:text-[38px] font-medium leading-[1.1] tracking-tight">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[17px] leading-relaxed text-ink/75">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const moreTools = [
  {
    title: "Resume builder",
    body: "Start from a clean template and download a polished PDF.",
    img: "/brand/spot/resume.svg",
    bg: "bg-[#cfe9ef]",
    w: "w-[52px]",
    premium: false,
  },
  {
    title: "Memory bank",
    body: "Save your real wins once. Reuse them in every answer.",
    img: "/brand/spot/chat-bubble.svg",
    bg: "bg-[#f9dde3]",
    w: "w-[60px]",
    premium: true,
  },
  {
    title: "Salary estimator",
    body: "Realistic ranges by role, city and experience.",
    img: "/brand/spot/stars.svg",
    bg: "bg-[#fff0c2]",
    w: "w-[60px]",
    premium: true,
  },
  {
    title: "Career coaches",
    body: "Book 1:1 help for interview prep and resume reviews.",
    img: "/brand/spot/rocket.svg",
    bg: "bg-[#d8f5ea]",
    w: "w-[48px]",
    premium: false,
  },
];

function OnePlace() {
  return (
    <section className="border-t-2 border-ink bg-[linear-gradient(115deg,var(--cream)_0%,#fde9cf_30%,#f3e6e4_55%,#cfe9ef_100%)]">
      <div className="container mx-auto px-6 py-20 md:py-24">
        <SectionLabel className="text-center text-ink/60">And there's more</SectionLabel>
        <h2 className="mt-3 text-center font-serif text-4xl md:text-5xl font-medium tracking-tight">
          Everything for the hunt, <em className="text-[#c4321a]">in one place</em>
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {moreTools.map((t) => (
            <article
              key={t.title}
              className="lift relative rounded-[28px] border-2 border-ink bg-white p-7 text-center hover:shadow-[0_8px_0_-2px_var(--ink)]"
            >
              {t.premium && (
                <span className="absolute right-4 top-4 rounded-full border-[1.5px] border-ink bg-[var(--butter)] px-2 py-0.5 text-[11px] font-bold">
                  Premium
                </span>
              )}
              <div
                className={`mx-auto grid size-[92px] place-items-center rounded-full border-2 border-ink ${t.bg}`}
              >
                <img
                  src={t.img}
                  alt=""
                  width="60"
                  height="60"
                  loading="lazy"
                  className={`h-auto ${t.w}`}
                />
              </div>
              <h3 className="mt-5 font-serif text-2xl font-medium">{t.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink/75">{t.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const freeTools: {
  to: "/resume-builder" | "/tools/resume-keyword-checker" | "/tailor-resume";
  img: string;
  bg: string;
  title: string;
  body: string;
  tag: string;
}[] = [
  {
    to: "/resume-builder",
    img: "/brand/spot/resume.svg",
    bg: "bg-[var(--sky)]/30",
    title: "Resume builder",
    body: "Fill in your details, pick from 6 templates and download a PDF.",
    tag: "No sign-up",
  },
  {
    to: "/tools/resume-keyword-checker",
    img: "/brand/spot/search.svg",
    bg: "bg-[var(--mint)]/40",
    title: "Keyword checker",
    body: "See which keywords from a job post your resume is missing.",
    tag: "No sign-up",
  },
  {
    to: "/tailor-resume",
    img: "/brand/spot/stars.svg",
    bg: "bg-[var(--butter)]/60",
    title: "Tailor your resume",
    body: "Paste a job post and get your resume rewritten for it with AI.",
    tag: "1 free a day",
  },
];

function FreeTools() {
  return (
    <section className="border-t-2 border-ink bg-white">
      <div className="container mx-auto px-6 py-20 md:py-24">
        <SectionLabel className="text-center text-ink/60">Free tools</SectionLabel>
        <h2 className="mt-3 text-center font-serif text-4xl md:text-5xl font-medium tracking-tight">
          Start with a <em className="text-[#c4321a]">free tool</em>
        </h2>
        <p className="mt-4 text-center text-ink/70 max-w-xl mx-auto">
          No account needed to try them. Your work carries over if you sign up later.
        </p>
        <ul className="mt-12 grid gap-5 md:grid-cols-3 max-w-5xl mx-auto">
          {freeTools.map((t) => (
            <li key={t.to}>
              <Link
                to={t.to}
                className="lift group flex h-full flex-col rounded-[28px] border-2 border-ink bg-cream p-7 hover:shadow-[0_8px_0_-2px_var(--ink)]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`grid size-16 place-items-center rounded-full border-2 border-ink ${t.bg}`}
                  >
                    <img
                      src={t.img}
                      alt=""
                      width="40"
                      height="40"
                      loading="lazy"
                      className="h-auto w-10"
                    />
                  </span>
                  <span className="rounded-full border-[1.5px] border-ink bg-white px-2.5 py-0.5 text-[11px] font-bold">
                    {t.tag}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-2xl font-medium">{t.title}</h3>
                <p className="mt-1.5 flex-1 text-[15px] leading-relaxed text-ink/75">{t.body}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 font-semibold group-hover:text-[var(--sun)]">
                  Try it free <ArrowRight className="size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PricingTeaser() {
  return (
    <section className="bg-[var(--butter)] border-y-2 border-ink">
      <div className="container mx-auto px-6 py-20 md:py-24">
        <div className="text-center max-w-xl mx-auto mb-12">
          <SectionLabel>Pricing</SectionLabel>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-medium tracking-tight">
            Pick your <em className="text-[#c4321a]">fuel</em>
          </h2>
          <p className="mt-4 text-ink/75">
            The free plan never expires and never asks for a card. Premium comes with a 3-day free
            trial.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="lift rounded-[var(--radius)] border-2 border-ink bg-cream p-8 shadow-[var(--shadow-card)]">
            <p className="text-sm font-semibold">Free</p>
            <p className="font-serif text-5xl font-medium mt-1 tabular-nums">
              $0<span className="ml-1 text-base font-sans text-ink/60 font-normal">forever</span>
            </p>
            <p className="mt-1 text-sm text-ink/60">No card needed, ever</p>
            <ul className="mt-6 space-y-2 text-[15px]">
              {[
                "1 tailored resume every day",
                "Search fresh job listings",
                "Save every job you like",
                "Browse the coach marketplace",
              ].map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 text-ink/60 mt-1 shrink-0" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to="/signup"
              className="pop-btn mt-6 flex w-full justify-center rounded-xl border-2 border-ink bg-white px-6 py-3 font-semibold shadow-[var(--shadow-card-sm)]"
            >
              Start free
            </Link>
          </div>
          <div className="lift rounded-[var(--radius)] border-2 border-ink bg-[var(--deep-space)] p-8 text-cream shadow-[var(--shadow-card)]">
            <p className="text-sm font-semibold text-[var(--butter)]">Premium</p>
            <p className="font-serif text-5xl font-medium mt-1 tabular-nums">
              $19<span className="ml-1 text-base font-sans text-cream/75 font-normal">a month</span>
            </p>
            <p className="mt-1 text-sm text-cream/75">
              Free for your first 3 days. Cancel before then and you pay nothing.
            </p>
            <ul className="mt-6 space-y-2 text-[15px]">
              {[
                "Everything in Free",
                "Unlimited tailored resumes",
                "Application answers in your voice",
                "Career memory bank",
                "Salary estimator",
                "Priority job refresh",
              ].map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 text-[var(--mint)] mt-1 shrink-0" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/signup" className={`${sunButton} mt-6 w-full`}>
              Start 3-day free trial
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="bg-stars bg-[var(--deep-space)] text-cream text-center px-6 py-20 md:py-24">
      <img
        src="/brand/spot/rocket.svg"
        alt=""
        width="110"
        height="146"
        loading="lazy"
        className="mx-auto w-[110px] h-auto animate-bob"
      />
      <h2 className="mt-5 font-serif text-4xl md:text-6xl font-medium tracking-tight">
        T-minus <em className="text-[var(--butter)]">two minutes</em>
      </h2>
      <p className="mt-3 text-lg text-cream/85 max-w-md mx-auto">
        That's how long setup takes. Astro will be waiting.
      </p>
      <Link to="/signup" className={`${sunButton} mt-8`}>
        Create your account <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <OnePlace />
        <FreeTools />
        <PricingTeaser />
        <CTA />
      </main>
      <SiteFooter />
    </div>
  );
}
