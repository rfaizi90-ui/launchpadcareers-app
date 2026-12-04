import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Download, FileText, Sparkles } from "lucide-react";
import type React from "react";
import { Button } from "@/components/ui/button";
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

function StartPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b-2 border-ink bg-cream">
        <div className="container mx-auto px-6 h-16 flex items-center">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
        </div>
      </header>

      <main>
        <section className="container mx-auto px-6 pt-14 pb-16 md:pt-20 text-center">
          <h1 className="font-serif text-5xl md:text-6xl font-medium tracking-tight leading-[1.05] max-w-3xl mx-auto">
            Tailor your resume to any job in <span className="mark-hl">60 seconds</span>
          </h1>
          <p className="mt-6 text-lg text-ink/75 max-w-xl mx-auto leading-relaxed">
            Paste a job post and get a resume that speaks its language. No rewriting, no guesswork.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 shadow-[var(--shadow-card)] transition-[transform,background-color] active:translate-y-px"
          >
            <Link to="/signup">
              Start free <ArrowRight className="size-4" />
            </Link>
          </Button>
          <p className="mt-4 text-sm text-ink/60">Free forever, no card needed.</p>
        </section>

        <section className="bg-[var(--butter)] border-y-2 border-ink">
          <div className="container mx-auto px-6 py-16 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <figure key={step.title} className="flex flex-col">
                <div className="brand-card overflow-hidden aspect-[4/3] grid place-items-center bg-cream">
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
                <figcaption className="mt-5">
                  <p className="text-sm font-mono tabular-nums text-ink/60">Step {i + 1}</p>
                  <h2 className="mt-1 font-serif text-2xl font-medium tracking-tight">
                    {step.title}
                  </h2>
                  <p className="mt-2 text-ink/75 leading-relaxed">{step.body}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="container mx-auto px-6 py-16 max-w-2xl">
          <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-center">
            Questions
          </h2>
          <Accordion type="single" collapsible className="mt-8">
            {FAQ.map((item) => (
              <AccordionItem key={item.q} value={item.q} className="border-ink/15">
                <AccordionTrigger className="text-left text-base font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-ink/75 leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      <footer className="border-t-2 border-ink">
        <div className="container mx-auto px-6 py-8 text-sm text-ink/60 flex flex-wrap gap-6 justify-between">
          <span>Launchpad · © {new Date().getFullYear()}</span>
          <Link to="/pricing" className="hover:text-[var(--sun)]">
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
    <div className="w-[86%] h-[82%] rounded-lg border-2 border-ink bg-white p-4 text-left text-[11px] leading-snug flex flex-col gap-2 shadow-[var(--shadow-card-sm)]">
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
