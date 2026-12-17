import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, Check, Copy, Loader2, Search, Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FREE_TOOLS, sunButton, ToolsLayout } from "@/components/tools/ToolsLayout";
import { matchResumeToJob, type MatchReport, type KeywordResult } from "@/lib/keyword-match";
import { writeToolHandoff } from "@/lib/tool-handoff";
import { registerOnce, track } from "@/lib/analytics/client";
import { cn } from "@/lib/utils";

const TOOL = "resume-keyword-checker" as const;
const PAGE_URL = "https://launchpadcareers.app/tools/resume-keyword-checker";
const TITLE = "Free Resume Keyword Checker: Compare Your Resume to a Job Post | Launchpad";
const DESCRIPTION =
  "Paste your resume and a job description to see which keywords you have and which you're missing. Free, instant, no sign-up.";

const FAQ: { q: string; a: string }[] = [
  {
    q: "Is the keyword checker really free?",
    a: "Yes. It's free, has no daily limit and doesn't ask you to sign up. The check runs in your browser, so your resume isn't sent to us or saved anywhere.",
  },
  {
    q: "How does it pick the keywords?",
    a: "It looks for skills, tools and certifications in the job post using a list of a few hundred common ones, plus tool names written with capitals (like HubSpot) and words or phrases the post repeats. Then it checks whether your resume uses each one, counting different word forms (managed, managing) and common spellings (MS Excel, Excel) as the same.",
  },
  {
    q: "What's a good match score?",
    a: "There's no magic number. The score is the share of the job's keywords your resume uses, with skills counting double. A higher score means your resume speaks the job's language, but only add a keyword if it's true for you. The score doesn't predict whether you'll get an interview.",
  },
  {
    q: "Is this the same as an ATS score?",
    a: "No. Every applicant tracking system works differently and employers set them up their own way, so no outside tool can show you exactly what an ATS will do. This checker shows the keywords a recruiter or ATS search is likely to look for, so you can make sure the true ones are on your resume.",
  },
  {
    q: 'What does "Tailor my resume to this job" do?',
    a: "It opens Tailor Resume with your resume and this job post already filled in. There, AI rewrites your resume in the job's language using only your real experience. You get 1 free tailored resume a day; downloading the PDF needs a free account.",
  },
];

export const Route = createFileRoute("/tools/resume-keyword-checker")({
  component: KeywordCheckerPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free Resume Keyword Checker" },
      {
        property: "og:description",
        content: "See which keywords from the job post your resume is missing. Free, no sign-up.",
      },
      { property: "og:url", content: PAGE_URL },
      {
        property: "og:image",
        content: "https://launchpadcareers.app/og/resume-keyword-checker.png",
      },
      {
        name: "twitter:image",
        content: "https://launchpadcareers.app/og/resume-keyword-checker.png",
      },
      { name: "twitter:title", content: "Free Resume Keyword Checker" },
      {
        name: "twitter:description",
        content: "See which keywords from the job post your resume is missing. Free, no sign-up.",
      },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: "Resume Keyword Checker",
              url: PAGE_URL,
              description: DESCRIPTION,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Any",
              browserRequirements: "Requires JavaScript",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              publisher: { "@id": "https://launchpadcareers.app/#organization" },
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Free tools",
                  item: "https://launchpadcareers.app/tools",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Resume keyword checker",
                  item: PAGE_URL,
                },
              ],
            },
          ],
        }),
      },
    ],
  }),
});

function KeywordCheckerPage() {
  return (
    <ToolsLayout>
      <section className="bg-stars bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 pt-10 pb-12 md:pt-14 md:pb-16 max-w-4xl">
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]"
          >
            <Link to="/tools" className="hover:underline underline-offset-4">
              Free tools
            </Link>{" "}
            / Resume keyword checker
          </nav>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05]">
            Free resume <em className="text-[var(--sun)]">keyword checker</em>
          </h1>
          <p className="mt-4 text-lg text-cream/85 max-w-2xl leading-relaxed">
            Paste your resume and the job post. See which of the job's keywords your resume already
            uses and which ones it's missing. Free, instant, and no sign-up.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-6 max-w-5xl -mt-6 md:-mt-8 relative">
        <Checker />
      </div>

      <HowItWorks />
      <Guide />
      <Faq />
      <MoreTools />
    </ToolsLayout>
  );
}

function Checker() {
  const navigate = useNavigate();
  const [resume, setResume] = useState("");
  const [job, setJob] = useState("");
  const [report, setReport] = useState<MatchReport | null>(null);
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setReading(true);
    try {
      const { extractTextFromFile } = await import("@/lib/extract-resume-file");
      const text = await extractTextFromFile(f);
      if (!text || text.length < 20)
        throw new Error("Couldn't read text from this file. Try pasting it instead.");
      setResume(text);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't read this file");
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const check = () => {
    if (resume.trim().length < 50) return toast.error("Paste your resume first (or upload it).");
    if (job.trim().length < 50)
      return toast.error("Paste the full job post so there's enough to check.");
    const r = matchResumeToJob(resume, job);
    if (!r.keywords.length) {
      return toast.error(
        "We couldn't find keywords in that job post. Try pasting the full description.",
      );
    }
    setReport(r);
    registerOnce({ entry_tool: TOOL });
    track("tool_used", {
      tool: TOOL,
      score: r.score,
      keywords: r.keywords.length,
      missing: r.missing.length,
    });
    requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const tailor = () => {
    writeToolHandoff({ tool: TOOL, resumeText: resume, jobDescription: job });
    track("tool_cta_clicked", { tool: TOOL, score: report?.score });
    void navigate({ to: "/tailor-resume" });
  };

  const copyMissing = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.missing.map((k) => k.keyword).join(", "));
      toast.success("Missing keywords copied");
    } catch {
      toast.error("Couldn't copy. Select the keywords and copy them instead.");
    }
  };

  return (
    <>
      <section
        aria-label="Keyword checker"
        className="rounded-3xl border-[2.5px] border-ink bg-white p-5 md:p-7 shadow-[5px_5px_0_0_var(--ink)]"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="kc-resume" className="text-base font-semibold">
                1. Your resume
              </Label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={onFile}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={reading}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink px-3 py-1.5 text-xs font-semibold hover:bg-[var(--butter)] transition-colors disabled:opacity-60"
              >
                {reading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                {reading ? "Reading…" : "Upload PDF or DOCX"}
              </button>
            </div>
            <Textarea
              id="kc-resume"
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Paste your resume text here"
              className="min-h-[220px] md:min-h-[280px] bg-cream/40 border-2 border-ink/20 focus-visible:border-ink"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center min-h-[34px]">
              <Label htmlFor="kc-job" className="text-base font-semibold">
                2. The job post
              </Label>
            </div>
            <Textarea
              id="kc-job"
              value={job}
              onChange={(e) => setJob(e.target.value)}
              placeholder="Paste the full job description from LinkedIn, Indeed or the company site"
              className="min-h-[220px] md:min-h-[280px] bg-cream/40 border-2 border-ink/20 focus-visible:border-ink"
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={check} className={sunButton}>
            <Search className="size-4" aria-hidden /> Check my keywords
          </button>
          <span className="text-xs text-ink/60">
            Runs in your browser. Your resume stays on your device.
          </span>
        </div>
      </section>

      {report && (
        <div ref={resultsRef} className="scroll-mt-24 mt-8">
          <Results report={report} onTailor={tailor} onCopyMissing={copyMissing} />
        </div>
      )}
    </>
  );
}

function scoreLabel(score: number): string {
  if (score >= 75) return "Your resume already uses most of this job's keywords.";
  if (score >= 45) return "A good start. A few true keywords could still go in.";
  return "Your resume and this job post use quite different words.";
}

function Results({
  report,
  onTailor,
  onCopyMissing,
}: {
  report: MatchReport;
  onTailor: () => void;
  onCopyMissing: () => void;
}) {
  const missingSkills = report.missing.filter((k) => k.kind === "skill");
  const missingTerms = report.missing.filter((k) => k.kind === "term");
  return (
    <section aria-live="polite" className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <div className="rounded-3xl border-[2.5px] border-ink bg-[var(--butter)] p-6 shadow-[var(--shadow-card)] text-center lg:text-left lg:self-start lg:sticky lg:top-24">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">
          Keyword match
        </p>
        <p className="mt-2 font-serif text-7xl font-medium tracking-tight">
          {report.score}
          <span className="text-3xl">%</span>
        </p>
        <p className="mt-1 text-sm text-ink/70">
          {report.matched.length} of {report.keywords.length} keywords found
        </p>
        <p className="mt-4 text-sm font-medium">{scoreLabel(report.score)}</p>
        <div
          className="mt-4 h-3 rounded-full border-2 border-ink bg-white overflow-hidden"
          role="img"
          aria-label={`${report.score}% keyword match`}
        >
          <div className="h-full bg-[var(--sun)]" style={{ width: `${report.score}%` }} />
        </div>
      </div>

      <div className="rounded-3xl border-[2.5px] border-ink bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-medium">Missing from your resume</h2>
          {report.missing.length > 0 && (
            <button
              type="button"
              onClick={onCopyMissing}
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 hover:text-[var(--sun)]"
            >
              <Copy className="size-3.5" aria-hidden /> Copy list
            </button>
          )}
        </div>
        {report.missing.length === 0 ? (
          <p className="mt-2 text-sm text-ink/70">
            Nothing. Your resume uses every keyword we found.
          </p>
        ) : (
          <>
            {missingSkills.length > 0 && (
              <KeywordGroup title="Skills and tools" items={missingSkills} tone="missing" />
            )}
            {missingTerms.length > 0 && (
              <KeywordGroup
                title="Other words the job repeats"
                items={missingTerms}
                tone="missing"
              />
            )}
            <p className="mt-4 text-xs text-ink/60">
              Only add a keyword if it's true for you. Put skills where they show: in your bullets,
              not just a skills list.
            </p>
          </>
        )}

        {report.matched.length > 0 && (
          <>
            <h2 className="mt-6 font-serif text-2xl font-medium">Already on your resume</h2>
            <KeywordGroup items={report.matched} tone="found" />
          </>
        )}

        <div className="mt-6 rounded-2xl border-2 border-ink bg-[var(--mint)]/40 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="font-semibold flex items-center gap-2">
              <Sparkles className="size-4" aria-hidden /> Want the rewrite done for you?
            </p>
            <p className="text-sm text-ink/70 mt-1">
              Open your resume and this job post in Tailor Resume. AI rewrites your resume in the
              job's language using only your real experience. Free, no account needed to try.
            </p>
          </div>
          <button
            type="button"
            onClick={onTailor}
            className={cn(sunButton, "shrink-0 px-5 py-3 text-sm")}
          >
            Tailor my resume to this job <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}

function KeywordGroup({
  title,
  items,
  tone,
}: {
  title?: string;
  items: KeywordResult[];
  tone: "found" | "missing";
}) {
  return (
    <div className="mt-3">
      {title && (
        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 mb-2">{title}</p>
      )}
      <ul className="flex flex-wrap gap-2">
        {items.map((k) => (
          <li
            key={k.keyword}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-sm",
              tone === "found" ? "bg-[var(--mint)]/50" : "bg-[var(--bloom)]/50",
            )}
          >
            {tone === "found" ? (
              <Check className="size-3.5" aria-label="Found" />
            ) : (
              <X className="size-3.5" aria-label="Missing" />
            )}
            {k.keyword}
            {k.jobCount > 1 && <span className="text-xs text-ink/60">×{k.jobCount}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { title: "Paste both", body: "Your resume (or upload the PDF) and the full job post." },
    {
      title: "See the gaps",
      body: "Skills, tools and repeated phrases from the job, marked found or missing.",
    },
    {
      title: "Fix what's true",
      body: "Work the missing keywords you really have into your bullets, or let AI tailor it.",
    },
  ];
  return (
    <section className="container mx-auto px-6 max-w-5xl py-16">
      <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">How it works</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <li
            key={s.title}
            className="rounded-2xl border-2 border-ink bg-white p-5 shadow-[var(--shadow-card-sm)]"
          >
            <span className="grid size-9 place-items-center rounded-full border-2 border-ink bg-[var(--sky)] font-semibold">
              {i + 1}
            </span>
            <h3 className="mt-3 font-semibold text-lg">{s.title}</h3>
            <p className="mt-1 text-sm text-ink/70">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Guide() {
  return (
    <section className="border-y-2 border-ink bg-white">
      <article className="container mx-auto px-6 max-w-3xl py-16 space-y-5 text-ink/85 leading-relaxed">
        <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-ink">
          Resume keywords: a quick guide for your first jobs
        </h2>
        <p>
          Most companies collect applications in an applicant tracking system (ATS). Recruiters
          search and filter those applications by keywords, and then a person skims what's left,
          often for less than a minute. If your resume describes the same work in different words
          than the job post, it can get passed over even when you're a good fit.
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">What counts as a keyword</h3>
        <p>
          Keywords are the specific skills, tools, certifications and duties a job post asks for:
          "Google Analytics", "customer service", "SQL", "event planning". The words a post repeats,
          or lists under requirements, usually matter most. Soft skills like "communication" count
          too, but they carry more weight when your bullets show them instead of just naming them.
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">
          How to add missing keywords the right way
        </h3>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Only add what's true.</strong> If you used Canva for a class project, it counts.
            If you've never opened HubSpot, leave it out. You'll be asked about it in the interview.
          </li>
          <li>
            <strong>Use the job's exact wording.</strong> If the post says "social media marketing"
            and your resume says "ran the club's Instagram", say both: "Ran social media marketing
            for the club's Instagram".
          </li>
          <li>
            <strong>Put keywords in your bullets.</strong> "Built weekly KPI reports in Excel for a
            5-person team" beats a skills list that just says "Excel, KPIs".
          </li>
          <li>
            <strong>Write out acronyms once.</strong> "Search engine optimization (SEO)" matches
            people and software searching for either.
          </li>
          <li>
            <strong>Don't stuff.</strong> Repeating a keyword ten times or hiding white text doesn't
            fool recruiters. It just makes the resume harder to read.
          </li>
        </ul>

        <h3 className="font-semibold text-xl text-ink pt-2">
          If you're changing careers or applying for your first job
        </h3>
        <p>
          You probably have more matching keywords than you think. Class projects, internships,
          part-time jobs, volunteering and side projects all count. A barista has "customer service"
          and "cash handling". A teacher moving into training has "curriculum development" and
          "presentation". Name those skills in the new field's language, and back each one with
          something you did.
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">Tailor for every application</h3>
        <p>
          Each job post uses its own words, so the resume that matches one may miss the next. Keep
          one full base resume, then make a tailored copy for each job you really want. That's what{" "}
          <Link
            to="/tailor-resume"
            className="underline underline-offset-4 hover:text-[var(--sun)]"
          >
            Tailor Resume
          </Link>{" "}
          does: paste a job post and it rewrites your resume for it in about a minute, using only
          your real experience.
        </p>
      </article>
    </section>
  );
}

function Faq() {
  return (
    <section className="container mx-auto px-6 max-w-3xl py-16">
      <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">Questions</h2>
      <Accordion type="single" collapsible className="mt-6">
        {FAQ.map((f) => (
          <AccordionItem key={f.q} value={f.q} className="border-b-2 border-ink/15">
            <AccordionTrigger className="text-left text-base font-semibold">{f.q}</AccordionTrigger>
            <AccordionContent className="text-ink/75 leading-relaxed">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

function MoreTools() {
  const others = FREE_TOOLS.filter((t) => t.to !== "/tools/resume-keyword-checker");
  return (
    <section className="bg-stars bg-[var(--deep-space)] text-cream border-t-2 border-ink">
      <div className="container mx-auto px-6 max-w-5xl py-16 text-center">
        <h2 className="font-serif text-3xl md:text-5xl font-medium tracking-tight">
          Ready to <em className="text-[var(--butter)]">tailor it</em>?
        </h2>
        <p className="mt-3 text-cream/85 max-w-xl mx-auto">
          Get your resume rewritten for any job post with AI. 1 free a day, no account needed until
          you download.
        </p>
        <Link to="/tailor-resume" className={cn(sunButton, "mt-7")}>
          Tailor my resume <ArrowRight className="size-4" aria-hidden />
        </Link>
        {others.length > 0 && (
          <ul className="mt-10 flex flex-wrap justify-center gap-4 text-sm">
            {others.map((t) => (
              <li key={t.to}>
                <Link to={t.to} className="underline underline-offset-4 hover:text-[var(--sun)]">
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-sm">
          <Link to="/tools" className="underline underline-offset-4 hover:text-[var(--sun)]">
            See all free tools
          </Link>
        </p>
      </div>
    </section>
  );
}
