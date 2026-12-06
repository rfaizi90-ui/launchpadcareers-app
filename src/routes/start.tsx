import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Download, FileText, Sparkles } from "lucide-react";
import type React from "react";
import { Logo } from "@/components/Logo";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/**
 * Ad landing page. It repeats the ad's one promise and has one button.
 * UTM tags on the ad link are saved automatically (src/lib/analytics/attribution.ts),
 * so they follow the visitor to signup.
 */
export const Route = createFileRoute("/start")({
  component: StartPage,
  head: () => ({
    meta: [
      { title: "Tailor your resume to any job in 60 seconds — Launchpad" },
      {
        name: "description",
        content:
          "Paste a job post, get a resume written for it in about a minute. Free forever, no card needed.",
      },
      { property: "og:title", content: "Tailor your resume to any job in 60 seconds" },
      {
        property: "og:description",
        content: "Paste a job post, get a resume written for it in about a minute. Free to start.",
      },
      // Paid traffic only: keep it out of search results so it doesn't compete with the homepage.
      { name: "robots", content: "noindex" },
    ],
  }),
});

/**
 * To use real screenshots, save them in public/brand/start/ and set `image`
 * (for example "/brand/start/step-1.png", 1200x900 works well).
 * Until then each step shows a drawn preview of that screen.
 */
const STEPS: { title: string; body: string; image?: string; preview: () => React.ReactElement }[] =
  [
    {
      title: "Paste the job post",
      body: "Copy any listing from LinkedIn, Indeed or a company site and drop it in.",
      preview: PastePreview,
    },
    {
      title: "Get a resume written for it",
      body: "Your real experience, reworded in the job's language. Read it, tweak it, done.",
      preview: TailoredPreview,
    },
    {
      title: "Download and apply",
      body: "Pick a template and download a clean PDF, ready to send.",
      preview: DownloadPreview,
    },
  ];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Is it really free?",
    a: "Yes. The free plan is free forever and never asks for a card. It includes 3 tailored resumes every month, job search and saved jobs.",
  },
  {
    q: "What does Premium add, and how does the trial work?",
    a: "Premium is $19 a month for unlimited tailored resumes, application answers in your voice and the salary estimator. It starts with a 3-day free trial. Cancel before the trial ends and you won't be charged.",
  },
  {
    q: "Will it make things up on my resume?",
    a: "It works from the experience you give it and rewords it to match the job. Always give it a quick read before you send it. It's your resume, and you have the final say.",
  },
  {
    q: "Can application tracking systems read the PDF?",
    a: "Yes. Your PDF is real text, not an image, so the software employers use to screen resumes can read every word.",
  },
];

const sunButton =
  "pop-btn inline-flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-[var(--sun)] px-7 py-4 text-lg font-semibold text-ink shadow-[var(--shadow-card)]";

const STEP_STYLES = [
  { pill: "bg-[var(--butter)]", artBg: "bg-[var(--sky)]" },
  { pill: "bg-[var(--mint)]", artBg: "bg-[var(--butter)]" },
  { pill: "bg-[var(--sky)]", artBg: "bg-[var(--bloom)]" },
];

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

function StartPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 h-16 flex items-center">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
        </div>
      </header>

      <main>
        <section className="bg-stars relative overflow-hidden bg-[var(--deep-space)] text-cream border-b-2 border-ink">
          <div className="container mx-auto px-6 pt-12 pb-20 md:pt-16 md:pb-24 grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-[var(--butter)] px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
                <span
                  className="size-2 rounded-full bg-[var(--mint)] animate-twinkle"
                  aria-hidden
                />
                Free resume tailor
              </p>
              <h1 className="mt-5 font-serif text-5xl sm:text-6xl lg:text-7xl font-medium tracking-tight leading-[1.02]">
                Tailor your resume to any job in <em className="text-[var(--sun)]">60 seconds</em>
              </h1>
              <p className="mt-6 text-lg text-cream/85 max-w-lg leading-relaxed">
                Paste a job post and get a resume that speaks its language. No rewriting, no
                guesswork.
              </p>
              <Link to="/resume-builder" className={`${sunButton} mt-8`}>
                Start free <ArrowRight className="size-5" />
              </Link>
              <p className="mt-4 text-sm text-cream/70">Free forever, no card needed.</p>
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
                src="/brand/mascot/astro-resume.svg"
                alt="Astro holding a freshly tailored resume"
                width="320"
                height="320"
                fetchPriority="high"
                className="relative w-[240px] sm:w-[320px] max-w-[90%] animate-bob"
              />
            </div>
          </div>
        </section>

        <section>
          <div className="container mx-auto px-6 pt-20 md:pt-24 pb-6 text-center max-w-3xl">
            <SectionLabel>How it works</SectionLabel>
            <h2 className="mt-3 font-serif text-4xl md:text-6xl font-medium tracking-tight leading-[1.05]">
              Three steps, <em className="text-[var(--sun)]">one minute</em>
            </h2>
          </div>
          <ol className="container mx-auto max-w-5xl px-6 pt-6 pb-20 flex flex-col gap-12 md:gap-14 dashed-path">
            {STEPS.map((step, i) => {
              const style = STEP_STYLES[i % STEP_STYLES.length];
              return (
                <li
                  key={step.title}
                  className={`flex flex-col items-center gap-6 md:gap-12 ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}
                >
                  <div
                    className={`lift w-full md:flex-1 min-w-0 min-h-[300px] py-6 md:py-0 md:min-h-0 md:aspect-[4/3] grid place-items-center overflow-hidden rounded-3xl border-[2.5px] border-ink shadow-[5px_5px_0_0_var(--ink)] ${style.artBg}`}
                  >
                    {step.image ? (
                      <img
                        src={step.image}
                        alt={step.title}
                        className="w-full h-full object-cover object-top"
                        loading="lazy"
                      />
                    ) : (
                      <step.preview />
                    )}
                  </div>
                  <div className="w-full md:flex-1 min-w-0 bg-cream py-2">
                    <p
                      className={`inline-block rounded-full border-2 border-ink px-3 py-0.5 text-[13px] font-bold ${style.pill}`}
                    >
                      Step {i + 1}
                    </p>
                    <h3 className="mt-3 font-serif text-3xl md:text-[38px] font-medium leading-[1.1] tracking-tight">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[17px] leading-relaxed text-ink/75">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="bg-[var(--butter)] border-y-2 border-ink">
          <div className="container mx-auto px-6 py-20 max-w-2xl">
            <SectionLabel className="text-center text-ink/60">Questions</SectionLabel>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl font-medium tracking-tight text-center">
              Before you <em className="text-[#c4321a]">launch</em>
            </h2>
            <Accordion
              type="single"
              collapsible
              className="mt-10 rounded-[var(--radius)] border-2 border-ink bg-cream px-6 shadow-[var(--shadow-card)]"
            >
              {FAQ.map((item, i) => (
                <AccordionItem
                  key={item.q}
                  value={item.q}
                  className={i === FAQ.length - 1 ? "border-b-0" : "border-ink/15"}
                >
                  <AccordionTrigger className="text-left font-serif text-xl font-medium">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[15px] text-ink/75 leading-relaxed">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-ink bg-cream">
        <div className="container mx-auto px-6 py-10 flex flex-wrap items-center justify-between gap-4 text-sm text-ink/60">
          <span>
            <Logo size={22} className="text-ink align-middle" /> · © {new Date().getFullYear()}
          </span>
          <Link to="/pricing" className="transition-colors hover:text-[var(--sun)]">
            Pricing
          </Link>
        </div>
      </footer>
    </div>
  );
}

/* Drawn previews of each screen, used until real screenshots are added. */

function PreviewFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-[88%] md:w-[84%] md:h-[80%] rounded-xl border-2 border-ink bg-white p-5 text-left text-[11px] sm:text-[13px] leading-snug flex flex-col gap-2 shadow-[var(--shadow-card-sm)]">
      {children}
    </div>
  );
}

function PastePreview() {
  return (
    <PreviewFrame>
      <p className="font-semibold text-xs">Paste the job post</p>
      <div className="flex-1 rounded-md border border-ink/20 bg-cream/60 p-2 text-ink/70 space-y-1 overflow-hidden">
        <p className="font-medium text-ink">Marketing Coordinator · Brightline</p>
        <p>
          We're looking for someone who can run social campaigns, write clear copy and track results
          in GA4…
        </p>
        <p>• 1+ years in marketing or communications</p>
        <p>• Comfortable with Canva and scheduling tools</p>
      </div>
      <div className="self-end inline-flex items-center gap-1 rounded-md bg-[var(--sun)] text-cream border-2 border-ink px-2 py-1 text-[10px] font-semibold">
        <Sparkles className="size-3" aria-hidden /> Tailor my resume
      </div>
    </PreviewFrame>
  );
}

function TailoredPreview() {
  return (
    <PreviewFrame>
      <div className="flex items-center justify-between">
        <p className="font-semibold text-xs">Tailored for Brightline</p>
        <span className="font-mono text-ink/60">58s</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {["Social campaigns", "Copywriting", "GA4"].map((k) => (
          <span
            key={k}
            className="inline-flex items-center gap-1 rounded border border-ink/15 bg-cream px-1.5 py-0.5"
          >
            <Check className="size-2.5 text-ink/60" aria-hidden /> {k}
          </span>
        ))}
      </div>
      <ul className="space-y-1.5 text-ink/80">
        <li>
          Planned and ran{" "}
          <span className="rounded-sm bg-[var(--butter)] px-0.5 text-ink">social campaigns</span>{" "}
          for a student org of 2,000 members
        </li>
        <li>
          Wrote weekly newsletter{" "}
          <span className="rounded-sm bg-[var(--butter)] px-0.5 text-ink">copy</span> with a 48%
          open rate
        </li>
        <li>
          Tracked sign-ups in{" "}
          <span className="rounded-sm bg-[var(--butter)] px-0.5 text-ink">GA4</span> and reported
          results monthly
        </li>
      </ul>
    </PreviewFrame>
  );
}

function DownloadPreview() {
  return (
    <PreviewFrame>
      <p className="font-semibold text-xs">Pick a template</p>
      <div className="grid grid-cols-3 gap-2 flex-1">
        {["bg-[var(--sky)]", "bg-[var(--butter)]", "bg-[var(--sun)]"].map((c, i) => (
          <div
            key={c}
            className={`rounded border-2 ${i === 0 ? "border-ink" : "border-ink/20"} bg-white p-1 flex flex-col gap-1`}
          >
            <div className={`h-3 rounded-sm ${c}`} />
            <div className="h-1 rounded bg-ink/15" />
            <div className="h-1 w-3/4 rounded bg-ink/15" />
            <div className="h-1 rounded bg-ink/10" />
            <FileText className="size-3 text-ink/30 mt-auto self-end" aria-hidden />
          </div>
        ))}
      </div>
      <div className="self-end inline-flex items-center gap-1 rounded-md bg-ink text-cream px-2 py-1 text-[10px] font-semibold">
        <Download className="size-3" aria-hidden /> Download PDF
      </div>
    </PreviewFrame>
  );
}
