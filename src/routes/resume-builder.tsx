import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Download, Save, ArrowRight, Upload, Loader2, Check } from "lucide-react";
import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { emptyResume } from "@/lib/resume-types";
import { ResumeTemplate, TEMPLATES } from "@/components/resume-templates";
import { ResumeForm } from "@/components/resume/ResumeForm";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { parseResumeTextGuest } from "@/lib/resume.functions";
import { extractTextFromFile } from "@/lib/extract-resume-file";
import { shrinkImageDataUrl } from "@/lib/image";

const STORAGE_KEY = "guest:resume:v1";

export const Route = createFileRoute("/resume-builder")({
  component: GuestResumeBuilder,
  head: () => ({
    meta: [
      { title: "Free Resume Builder — Launchpad" },
      { name: "description", content: "Build a beautiful resume in minutes. Pick a template, fill in your details, and download as PDF." },
      { property: "og:title", content: "Free Resume Builder — Launchpad" },
      { property: "og:description", content: "Build a beautiful resume in minutes. No account needed to start." },
    ],
    links: [{ rel: "canonical", href: "/resume-builder" }],
  }),
});

function GuestResumeBuilder() {
  const [data, setData] = useState<ResumeData>(emptyResume);
  const [template, setTemplate] = useState<TemplateId>("banner-sections");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [showGate, setShowGate] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [parsing, setParsing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const parseFn = useServerFn(parseResumeTextGuest);

  const onUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setParsing(true);
    try {
      toast.info("Parsing your resume…");
      const text = await extractTextFromFile(f);
      if (!text || text.length < 20) throw new Error("Couldn't read text from this file");
      const parsed = await parseFn({ data: { text } });
      setData({ ...emptyResume, ...parsed, photo: data.photo });
      toast.success("Resume imported — review and tweak");
    } catch (err: any) {
      toast.error(err.message || "Failed to import");
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  // Load guest draft from localStorage; skip if already signed in (they should use dashboard).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data) {
          const loaded = { ...emptyResume, ...parsed.data } as ResumeData;
          setData(loaded);
          // Shrink any full-size photo saved by an older version of the builder.
          void shrinkImageDataUrl(loaded.photo).then((small) => {
            if (small && small !== loaded.photo) setData((d) => ({ ...d, photo: small }));
          });
        }
        if (parsed?.template) setTemplate(parsed.template);
      }
    } catch {}
    setHydrated(true);
  }, []);

  // Persist on change — debounced so typing doesn't serialize the whole resume
  // (photo included) to localStorage on every keystroke.
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, template }));
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [data, template, hydrated]);

  // If a logged-in user lands here, send them to the dashboard builder.
  useEffect(() => {
    (async () => {
      const session = await authStore.ready();
      if (session) {
        toast.info("You're signed in — opening your resume dashboard");
        window.location.replace("/dashboard/resume");
      }
    })();
  }, []);

  const onDownload = () => setShowGate(true);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="sticky top-0 z-30 backdrop-blur bg-cream/85 border-b-2 border-ink">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/pricing" className="hover:text-[var(--sun)] transition-colors hidden sm:inline">Pricing</Link>
            <Link to="/login" className="hover:text-[var(--sun)] transition-colors hidden sm:inline">Sign in</Link>
            <Button asChild size="sm"><Link to="/signup">Get started</Link></Button>
          </nav>
        </div>
      </header>

      <div className="container mx-auto px-4 md:px-8 py-6 max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight">Resume Builder</h1>
            <p className="text-sm text-muted-foreground mt-1">Free to build. Create an account to download.</p>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-ink p-4 flex flex-wrap items-center gap-3 mb-4 bg-white">
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={onUploadResume} />
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-muted-foreground">Template:</span>
            {TEMPLATES.map((t) => (
              <button key={t.id} onClick={() => setTemplate(t.id)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs transition",
                  template === t.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"
                )}>
                {t.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={parsing}>
              {parsing ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {parsing ? "Parsing…" : "Import resume"}
            </Button>
            <Button variant="outline" size="sm" onClick={onDownload}>
              <Download className="size-4" /> Download PDF
            </Button>
            <Button size="sm" onClick={onDownload}>
              <Save className="size-4" /> Save my resume
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex rounded-lg border-2 border-ink bg-white p-1">
            {(["edit", "preview"] as const).map((v) => (
              <button key={v} onClick={() => setTab(v)} className={cn(
                "px-4 py-1.5 text-sm rounded-md transition capitalize",
                tab === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}>{v}</button>
            ))}
          </div>
        </div>

        {tab === "edit" ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_520px] gap-6">
            <div className="rounded-2xl border-2 border-ink p-5 bg-white">
              <ResumeForm data={data} onChange={setData} />
            </div>
            <div className="rounded-2xl border-2 border-ink p-4 overflow-auto hidden xl:block bg-white">
              <PreviewScaled data={data} template={template} />
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-ink p-4 overflow-auto bg-white">
            <div className="flex justify-center">
              <div className="shadow-2xl">
                <ResumeTemplate template={template} data={data} />
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showGate} onOpenChange={setShowGate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="size-10 rounded-full bg-[var(--sun)]/20 inline-flex items-center justify-center mb-2">
              <Download className="size-5 text-ink" />
            </div>
            <DialogTitle className="font-serif text-2xl">Create a free account to download</DialogTitle>
            <DialogDescription>
              Your resume is saved in this browser. Create a free Launchpad account to download it as a PDF. Your account also gets job tracking and tailored resumes.
            </DialogDescription>
          </DialogHeader>
          <ul className="text-sm space-y-2 my-2">
            <li className="flex gap-2"><Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> Download unlimited PDFs</li>
            <li className="flex gap-2"><Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> Save and edit anytime</li>
            <li className="flex gap-2"><Check className="size-4 mt-0.5 shrink-0 text-ink/60" aria-hidden /> Tailor your resume for any job</li>
          </ul>
          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Button asChild className="w-full">
              <Link to="/signup">Create free account <ArrowRight className="size-4" /></Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">I already have an account</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PreviewScaled({ data, template }: { data: ResumeData; template: TemplateId }) {
  return (
    <div className="origin-top-left" style={{ transform: "scale(0.6)", width: 816, height: 1056 * 0.6 }}>
      <ResumeTemplate template={template} data={data} />
    </div>
  );
}