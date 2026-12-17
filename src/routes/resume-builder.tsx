import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Download, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FREE_TOOLS, sunButton, ToolsLayout } from "@/components/tools/ToolsLayout";
import { ResumeForm } from "@/components/resume/ResumeForm";
import { ResumeTemplate, TEMPLATES } from "@/components/resume-templates";
import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { emptyResume } from "@/lib/resume-types";
import {
  type GuestTailored,
  hasResumeContent,
  readGuestDraft,
  writeGuestDraft,
} from "@/lib/guest-resume";
import { registerOnce, track } from "@/lib/analytics/client";
import { cn } from "@/lib/utils";

const TOOL = "resume-builder" as const;
const PAGE_URL = "https://launchpadcareers.app/resume-builder";
const TITLE = "Free Resume Builder: Make a Resume and Download a PDF, No Sign-Up | Launchpad";
const DESCRIPTION =
  "Fill in your details, pick from 6 clean templates and download your resume as a PDF. Free, no account needed.";

const FAQ: { q: string; a: string }[] = [
  {
    q: "Is the resume builder really free?",
    a: "Yes. You can fill in your resume, switch between all 6 templates and download the PDF as many times as you like. There's no sign-up and no watermark.",
  },
  {
    q: "Do I need an account?",
    a: "No. Your resume is saved in this browser as you type, so you can close the page and come back on the same device. If you create a free account later, your resume moves into it.",
  },
  {
    q: "Can applicant tracking systems read the PDF?",
    a: "Yes. The PDF is made of real text, not an image, so the software employers use to screen resumes can read every word. Simpler templates like Minimal Centered and Banner Sections are the safest choice for very large companies.",
  },
  {
    q: "Does it use AI?",
    a: "No. This builder only formats what you type. If you want your resume rewritten for a specific job post, use Tailor Resume: it uses AI on your real experience and gives you 1 free tailored resume a day.",
  },
  {
    q: "Should I add a photo?",
    a: "In the US, most employers prefer resumes without a photo, so leave it out unless the job asks for one. Every template works without it.",
  },
];

export const Route = createFileRoute("/resume-builder")({
  component: ResumeBuilderPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free Resume Builder — Launchpad" },
      {
        property: "og:description",
        content: "Make a resume, pick a template and download a PDF. Free, no sign-up.",
      },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: "https://launchpadcareers.app/og/resume-builder.png" },
      { name: "twitter:image", content: "https://launchpadcareers.app/og/resume-builder.png" },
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
              name: "Free Resume Builder",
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
          ],
        }),
      },
    ],
  }),
});

function ResumeBuilderPage() {
  return (
    <ToolsLayout>
      <section className="bg-stars bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 pt-10 pb-14 md:pt-14 md:pb-16 max-w-7xl">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
            Free tool
          </p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05]">
            Free <em className="text-[var(--sun)]">resume builder</em>
          </h1>
          <p className="mt-4 text-lg text-cream/85 max-w-2xl leading-relaxed">
            Fill in your details, pick a template and download a clean PDF. No sign-up, no
            watermark.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-6 max-w-7xl -mt-6 relative">
        <Builder />
      </div>

      <HowItWorks />
      <Guide />
      <Faq />
      <TailorCta />
    </ToolsLayout>
  );
}

function Builder() {
  const [data, setData] = useState<ResumeData>(emptyResume);
  const [template, setTemplate] = useState<TemplateId>("banner-sections");
  /** A tailored version made on /tailor-resume, kept so saving here doesn't erase it. */
  const [tailored, setTailored] = useState<GuestTailored | null>(null);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [hydrated, setHydrated] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const draft = readGuestDraft();
    if (draft) {
      setData(draft.data);
      if (draft.template) setTemplate(draft.template);
      setTailored(draft.tailored ?? null);
    }
    setHydrated(true);
  }, []);

  // Saved in this browser (the same draft /tailor-resume uses), debounced.
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => writeGuestDraft({ data, template, tailored }), 500);
    return () => clearTimeout(t);
  }, [data, template, tailored, hydrated]);

  const onChange = (next: ResumeData) => {
    setData(next);
    if (!started) {
      setStarted(true);
      registerOnce({ entry_tool: TOOL });
      track("tool_used", { tool: TOOL });
    }
  };

  const onDownload = async () => {
    if (!hasResumeContent(data)) {
      return toast.error("Add your name and some experience first.");
    }
    setDownloading(true);
    try {
      const { downloadResumePdf } = await import("@/components/ResumePDF");
      const name = (data.name || "resume").trim().replace(/\s+/g, "_");
      await downloadResumePdf(data, template, `${name}_resume.pdf`);
      track("builder_pdf_downloaded", { template });
      toast.success("Download started");
    } catch (e) {
      toast.error(
        e instanceof Error && e.message ? e.message : "Download failed. Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section
      aria-label="Resume builder"
      className="rounded-3xl border-[2.5px] border-ink bg-white p-4 md:p-6 shadow-[5px_5px_0_0_var(--ink)]"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0 w-full sm:w-auto overflow-x-auto sm:flex-wrap pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-ink/60 mr-1 shrink-0">Template:</span>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplate(t.id)}
              aria-pressed={template === t.id}
              title={t.description}
              className={cn(
                "shrink-0 rounded-lg border-2 px-3 py-1.5 text-xs font-medium transition",
                template === t.id
                  ? "border-ink bg-[var(--butter)]"
                  : "border-ink/20 text-ink/70 hover:border-ink/60",
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onDownload}
          disabled={downloading}
          className={cn(sunButton, "w-full sm:w-auto px-5 py-2.5 text-sm")}
        >
          {downloading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Download className="size-4" aria-hidden />
          )}
          {downloading ? "Preparing PDF…" : "Download PDF"}
        </button>
      </div>

      <div className="mt-4 inline-flex rounded-lg border-2 border-ink bg-white p-1 xl:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setTab(v)}
            className={cn(
              "px-4 py-1.5 text-sm rounded-md transition capitalize",
              tab === v ? "bg-ink text-cream" : "text-ink/60 hover:text-ink",
            )}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 xl:grid-cols-[1fr_520px] gap-6">
        <div
          className={cn(
            "rounded-2xl border-2 border-ink/15 p-4 md:p-5",
            tab !== "edit" && "hidden xl:block",
          )}
        >
          <ResumeForm data={data} onChange={onChange} />
        </div>
        <div
          className={cn(
            "rounded-2xl border-2 border-ink/15 p-3 overflow-auto bg-cream/40",
            tab !== "preview" && "hidden xl:block",
          )}
        >
          <div className="xl:sticky xl:top-20">
            <PreviewScaled data={data} template={template} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Fits the 816px-wide template into whatever width the column has. */
function PreviewScaled({ data, template }: { data: ResumeData; template: TemplateId }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.6);
  useEffect(() => {
    if (!box) return;
    const ro = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / 816)),
    );
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);
  return (
    <div ref={setBox} className="w-full">
      <div style={{ height: 1056 * scale }} className="overflow-hidden">
        <div
          className="origin-top-left shadow-xl"
          style={{ transform: `scale(${scale})`, width: 816 }}
        >
          <ResumeTemplate template={template} data={data} />
        </div>
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      title: "Fill in your details",
      body: "Contact info, experience, education and skills. It saves as you type.",
    },
    {
      title: "Pick a template",
      body: "Switch between 6 clean, readable designs and see the change instantly.",
    },
    {
      title: "Download the PDF",
      body: "A text-based PDF that applicant tracking systems can read. Free, no sign-up.",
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
          How to write a resume when you're just starting out
        </h2>
        <p>
          Recruiters often skim a resume in under a minute, so a good one is short, clear and easy
          to scan. For a first job, an internship or a career change, one page is almost always
          enough.
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">What to include</h3>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Contact details:</strong> name, city and state, phone, email and a LinkedIn
            link. No full street address needed.
          </li>
          <li>
            <strong>A short summary:</strong> two or three lines on who you are and the kind of role
            you want. Career changers can use this to connect the old field to the new one.
          </li>
          <li>
            <strong>Experience:</strong> jobs, internships, part-time work, volunteering and real
            projects all count. List the most recent first.
          </li>
          <li>
            <strong>Education:</strong> school, degree or program, and graduation year. Add relevant
            courses or a strong GPA if you have little work experience.
          </li>
          <li>
            <strong>Skills:</strong> the tools and abilities the jobs you want ask for, such as
            Excel, Canva, customer service or Spanish.
          </li>
        </ul>

        <h3 className="font-semibold text-xl text-ink pt-2">Write bullets that show results</h3>
        <p>
          Start each bullet with an action verb and say what changed because of you. "Answered
          customer emails" becomes "Answered 40+ customer emails a day and cut reply time to under 2
          hours". Use real numbers when you have them, and never invent them.
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">
          Keep it readable for people and software
        </h3>
        <p>
          Many employers use an applicant tracking system (ATS) to collect resumes. Stick to clear
          section headings, a readable font and a text-based PDF, which is what this builder makes.
          Then check that your resume uses the job's own words with our free{" "}
          <Link
            to="/tools/resume-keyword-checker"
            className="underline underline-offset-4 hover:text-[var(--sun)]"
          >
            resume keyword checker
          </Link>
          .
        </p>

        <h3 className="font-semibold text-xl text-ink pt-2">One base resume, tailored copies</h3>
        <p>
          Keep this resume as your full base version. For each job you really want, make a copy that
          leads with what that job asks for.{" "}
          <Link
            to="/tailor-resume"
            className="underline underline-offset-4 hover:text-[var(--sun)]"
          >
            Tailor Resume
          </Link>{" "}
          does that with AI in about a minute, using only your real experience.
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

function TailorCta() {
  const others = FREE_TOOLS.filter((t) => t.to !== "/resume-builder");
  return (
    <section className="bg-stars bg-[var(--deep-space)] text-cream border-t-2 border-ink">
      <div className="container mx-auto px-6 max-w-5xl py-16 text-center">
        <h2 className="font-serif text-3xl md:text-5xl font-medium tracking-tight">
          Now <em className="text-[var(--butter)]">tailor it</em> to a job
        </h2>
        <p className="mt-3 text-cream/85 max-w-xl mx-auto">
          Paste a job post and get your resume rewritten in that job's language, using only your
          real experience. Your resume from this page comes with you.
        </p>
        <Link
          to="/tailor-resume"
          onClick={() => track("tool_cta_clicked", { tool: TOOL })}
          className={cn(sunButton, "mt-7")}
        >
          <Sparkles className="size-4" aria-hidden /> Tailor my resume{" "}
          <ArrowRight className="size-4" aria-hidden />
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
      </div>
    </section>
  );
}
