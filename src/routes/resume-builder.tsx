import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Download,
  ArrowRight,
  Upload,
  Loader2,
  Check,
  Sparkles,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { emptyResume } from "@/lib/resume-types";
import { ResumeTemplate, TEMPLATES } from "@/components/resume-templates";
import { ResumeForm } from "@/components/resume/ResumeForm";
import { cn } from "@/lib/utils";
import { authStore } from "@/lib/auth-store";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { parseResumeTextGuest, tailorResumeGuest } from "@/lib/resume.functions";
import { extractTextFromFile } from "@/lib/extract-resume-file";
import { shrinkImageDataUrl } from "@/lib/image";
import { resumeToPlainText } from "@/lib/resume-storage";
import {
  type GuestTailored,
  hasResumeContent,
  readGuestDraft,
  writeGuestDraft,
} from "@/lib/guest-resume";
import { track } from "@/lib/analytics/client";
import { takeToolHandoff } from "@/lib/tool-handoff";

/** Where people land after creating an account from the download prompt. */
const AFTER_SIGNUP = "/dashboard/resume";

export const Route = createFileRoute("/resume-builder")({
  component: GuestResumeBuilder,
  head: () => ({
    meta: [
      { title: "Free AI Resume Builder — Tailor your resume to any job | Launchpad" },
      {
        name: "description",
        content:
          "Build your resume, then paste a job post and get a version tailored to it in about a minute. Free to start.",
      },
      { property: "og:title", content: "Free AI Resume Builder — Launchpad" },
      {
        property: "og:description",
        content:
          "Build your resume and tailor it to any job post in about a minute. No account needed to start.",
      },
    ],
    links: [{ rel: "canonical", href: "/resume-builder" }],
  }),
});

type Version = "original" | "tailored";

function GuestResumeBuilder() {
  const [data, setData] = useState<ResumeData>(emptyResume);
  const [tailored, setTailored] = useState<GuestTailored | null>(null);
  const [version, setVersion] = useState<Version>("original");
  const [template, setTemplate] = useState<TemplateId>("banner-sections");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [showGate, setShowGate] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [parsing, setParsing] = useState(false);
  /** A job post carried over from a free tool page, to prefill the tailor box. */
  const [handoffJob, setHandoffJob] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const parseFn = useServerFn(parseResumeTextGuest);

  const showingTailored = version === "tailored" && !!tailored;
  const current = showingTailored ? tailored!.data : data;
  const setCurrent = (next: ResumeData) => {
    if (showingTailored) setTailored((t) => (t ? { ...t, data: next } : t));
    else setData(next);
  };

  const onUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setParsing(true);
    try {
      toast.info("Reading your resume…");
      const text = await extractTextFromFile(f);
      if (!text || text.length < 20) throw new Error("Couldn't read text from this file");
      const parsed = await parseFn({ data: { text } });
      setData({ ...emptyResume, ...parsed, photo: data.photo });
      setVersion("original");
      toast.success("Resume imported. Check it over, then tailor it to a job.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to import");
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const importPastedResume = async (text: string) => {
    setParsing(true);
    try {
      toast.info("Bringing in your resume…");
      const parsed = await parseFn({ data: { text } });
      setData((d) => ({ ...emptyResume, ...parsed, photo: d.photo }));
      setVersion("original");
      toast.success("Resume imported. Check it over, then tailor it to the job.");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Couldn't import your resume. Paste or upload it below.",
      );
    } finally {
      setParsing(false);
    }
  };

  // Load the draft saved in this browser.
  useEffect(() => {
    const draft = readGuestDraft();
    if (draft) {
      setData(draft.data);
      if (draft.template) setTemplate(draft.template);
      if (draft.tailored) {
        setTailored(draft.tailored);
        setVersion("tailored");
      }
      // Shrink any full-size photo saved by an older version of the builder.
      void shrinkImageDataUrl(draft.data.photo).then((small) => {
        if (small && small !== draft.data.photo) setData((d) => ({ ...d, photo: small }));
      });
    }
    setHydrated(true);

    // Arrived from a free tool (e.g. the keyword checker): bring the job post along,
    // and import the pasted resume if the builder is still empty.
    const handoff = takeToolHandoff();
    if (handoff) {
      if (handoff.jobDescription.trim()) setHandoffJob(handoff.jobDescription);
      const empty = !draft || !hasResumeContent(draft.data);
      if (empty && handoff.resumeText.trim().length >= 20) {
        void importPastedResume(handoff.resumeText);
      }
    }
  }, []);

  // Persist on change, debounced so typing doesn't serialize the whole resume on every keystroke.
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => writeGuestDraft({ data, template, tailored }), 500);
    return () => clearTimeout(t);
  }, [data, template, tailored, hydrated]);

  // Signed-in users get the full builder in the dashboard (their draft is saved there automatically).
  useEffect(() => {
    void authStore.ready().then((session) => {
      if (session) {
        toast.info("You're signed in. Opening your resume dashboard.");
        window.location.replace(AFTER_SIGNUP);
      }
    });
  }, []);

  const onDownload = () => {
    track("download_gate_shown", { has_tailored: !!tailored });
    setShowGate(true);
  };

  const onTailored = (t: GuestTailored) => {
    setTailored(t);
    setVersion("tailored");
    setTab("preview");
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="sticky top-0 z-30 bg-[var(--deep-space)]/95 backdrop-blur text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium">
            <Link
              to="/pricing"
              className="hover:text-[var(--sun)] transition-colors hidden sm:inline"
            >
              Pricing
            </Link>
            <Link
              to="/login"
              search={{ next: AFTER_SIGNUP }}
              className="hover:text-[var(--sun)] transition-colors"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <div className="container mx-auto px-4 md:px-8 py-8 max-w-7xl">
        <div className="mb-6">
          <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight">
            Build it once. <em className="text-[var(--sun)]">Tailor it</em> to every job.
          </h1>
          <p className="mt-2 text-ink/70">
            Free to build and tailor. Create a free account when you're ready to download.
          </p>
        </div>

        <TailorPanel
          resume={data}
          hasTailored={!!tailored}
          initialJobDescription={handoffJob}
          onTailored={onTailored}
          onImport={() => fileRef.current?.click()}
        />

        <div className="rounded-2xl border-2 border-ink p-4 flex flex-wrap items-center gap-3 mt-6 mb-4 bg-white">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={onUploadResume}
          />
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <span className="text-xs text-muted-foreground">Template:</span>
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplate(t.id)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs transition",
                  template === t.id
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground hover:border-primary/40",
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={parsing}
            >
              {parsing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {parsing ? "Reading…" : "Import resume"}
            </Button>
            <Button size="sm" onClick={onDownload}>
              <Download className="size-4" /> Download PDF
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Toggle
            value={tab}
            onChange={setTab}
            options={[
              { value: "edit", label: "Edit" },
              { value: "preview", label: "Preview" },
            ]}
          />
          {tailored && (
            <Toggle
              value={version}
              onChange={setVersion}
              options={[
                { value: "original", label: "Original" },
                {
                  value: "tailored",
                  label: `Tailored${tailored.company ? ` for ${tailored.company}` : ""}`,
                },
              ]}
            />
          )}
        </div>

        {showingTailored && <TailorNotes tailored={tailored!} />}

        {tab === "edit" ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_520px] gap-6">
            <div className="rounded-2xl border-2 border-ink p-5 bg-white">
              <ResumeForm data={current} onChange={setCurrent} />
            </div>
            <div className="rounded-2xl border-2 border-ink p-4 overflow-auto hidden xl:block bg-white">
              <PreviewScaled data={current} template={template} />
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-ink p-4 overflow-auto bg-white">
            <div className="flex justify-center">
              <div className="shadow-2xl">
                <ResumeTemplate template={template} data={current} />
              </div>
            </div>
          </div>
        )}
      </div>

      <SiteFooter />

      <Dialog open={showGate} onOpenChange={setShowGate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="size-10 rounded-full bg-[var(--sun)]/20 inline-flex items-center justify-center mb-2">
              <Download className="size-5 text-ink" />
            </div>
            <DialogTitle className="font-serif text-2xl">
              Create a free account to download
            </DialogTitle>
            <DialogDescription>
              {tailored
                ? "Your original and tailored resumes come with you. They'll be waiting in your account, ready to download as PDFs."
                : "Your resume comes with you. It'll be waiting in your account, ready to download as a PDF."}
            </DialogDescription>
          </DialogHeader>
          <ul className="text-sm space-y-2 my-2">
            <li className="flex gap-2">
              <Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> Download clean,
              text-based PDFs
            </li>
            <li className="flex gap-2">
              <Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> 3 tailored
              resumes every month, free
            </li>
            <li className="flex gap-2">
              <Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> Free forever, no
              card needed
            </li>
          </ul>
          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Button asChild className="w-full">
              <Link to="/signup" search={{ next: AFTER_SIGNUP }}>
                Create free account <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login" search={{ next: AFTER_SIGNUP }}>
                I already have an account
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TailorPanel({
  resume,
  hasTailored,
  initialJobDescription,
  onTailored,
  onImport,
}: {
  resume: ResumeData;
  hasTailored: boolean;
  initialJobDescription?: string;
  onTailored: (t: GuestTailored) => void;
  onImport: () => void;
}) {
  const tailorFn = useServerFn(tailorResumeGuest);
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const ready = hasResumeContent(resume);

  useEffect(() => {
    if (initialJobDescription) setJd((cur) => cur || initialJobDescription);
  }, [initialJobDescription]);

  const run = async () => {
    if (!ready) return toast.error("Add your experience below, or import your resume, first.");
    if (jd.trim().length < 50)
      return toast.error("Paste the full job post so there's enough to tailor to.");
    setLoading(true);
    try {
      const r = await tailorFn({
        data: { resumeContent: resumeToPlainText(resume), jobDescription: jd },
      });
      onTailored({
        data: { ...emptyResume, ...r.tailored, photo: resume.photo },
        changes: r.changes,
        gaps: r.gaps,
        company: company.trim(),
        jobTitle: jobTitle.trim(),
        jobDescription: jd,
      });
      track("guest_tailor_used", { has_company: !!company.trim() });
      toast.success("Tailored. Here's your new version.");
    } catch (e) {
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : "Couldn't tailor your resume. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border-[2.5px] border-ink bg-[var(--butter)] p-5 md:p-7 shadow-[5px_5px_0_0_var(--ink)]">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-[var(--sun)]">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-serif text-2xl md:text-3xl font-medium tracking-tight">
            {hasTailored ? "Tailor to another job" : "Tailor to a job"}
          </h2>
          <p className="text-sm text-ink/70 mt-1">
            Paste a job post. In about a minute you get your resume rewritten in its language, using
            only your real experience.
          </p>
        </div>
      </div>

      {!ready && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-ink/40 bg-cream/70 p-3 text-sm">
          <span>First, add your experience below or import your current resume.</span>
          <Button size="sm" variant="outline" onClick={onImport}>
            <Upload className="size-4" /> Import resume
          </Button>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-2">
          <Label htmlFor="g-company">Company (optional)</Label>
          <Input
            id="g-company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Brightline"
            className="bg-white"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="g-title">Job title (optional)</Label>
          <Input
            id="g-title"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Marketing Coordinator"
            className="bg-white"
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="g-jd">Job post</Label>
          <Textarea
            id="g-jd"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            placeholder="Paste the full job description here"
            className="min-h-[140px] bg-white"
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className="pop-btn inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-[var(--sun)] px-5 py-3 font-semibold text-ink shadow-[var(--shadow-card-sm)] disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {loading ? "Tailoring… about a minute" : "Tailor my resume"}
        </button>
        <span className="text-xs text-ink/60">2 free tailors a day without an account.</span>
      </div>
    </section>
  );
}

function TailorNotes({ tailored }: { tailored: GuestTailored }) {
  if (!tailored.changes.length && !tailored.gaps.length) return null;
  return (
    <div className="mb-4 grid gap-4 md:grid-cols-2">
      {tailored.changes.length > 0 && (
        <div className="rounded-2xl border-2 border-ink bg-white p-4">
          <p className="flex items-center gap-2 font-semibold text-sm">
            <RotateCcw className="size-4" aria-hidden /> What changed
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
            {tailored.changes.map((c) => (
              <li key={c} className="flex gap-2">
                <Check className="size-4 mt-0.5 shrink-0 text-ink/50" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
      {tailored.gaps.length > 0 && (
        <div className="rounded-2xl border-2 border-ink bg-[var(--bloom)]/40 p-4">
          <p className="flex items-center gap-2 font-semibold text-sm">
            <AlertCircle className="size-4" aria-hidden /> Worth addressing
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
            {tailored.gaps.map((g) => (
              <li key={g}>• {g}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Toggle<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-lg border-2 border-ink bg-white p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "px-4 py-1.5 text-sm rounded-md transition",
            value === o.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PreviewScaled({ data, template }: { data: ResumeData; template: TemplateId }) {
  return (
    <div
      className="origin-top-left"
      style={{ transform: "scale(0.6)", width: 816, height: 1056 * 0.6 }}
    >
      <ResumeTemplate template={template} data={data} />
    </div>
  );
}
