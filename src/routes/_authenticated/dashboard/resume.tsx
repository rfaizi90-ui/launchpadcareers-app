import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { track, trackConversion } from "@/lib/analytics/client";
import { useServerFn } from "@tanstack/react-start";
import { tailorResume, parseResumeText, extractMilestones } from "@/lib/resume.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Loader2, Upload, Download, Save, FileText, Plus, Pencil, Trash2,
  ArrowLeft, ArrowRight, CheckCircle2, BadgeCheck,
} from "lucide-react";
import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { emptyResume } from "@/lib/resume-types";
import { ResumeTemplate, TEMPLATES } from "@/components/resume-templates";
import { ResumeForm } from "@/components/resume/ResumeForm";
import { extractTextFromFile } from "@/lib/extract-resume-file";
import {
  parseResumeContent, parseResumeTemplate, serializeResumeData, resumeToPlainText, makeTailoredLabel,
  type ResumeRow,
} from "@/lib/resume-storage";
import { cn } from "@/lib/utils";
import { shrinkImageDataUrl } from "@/lib/image";

export const Route = createFileRoute("/_authenticated/dashboard/resume")({ component: ResumePage });

type View = "library" | "base" | "tailor";

function ResumePage() {
  const qc = useQueryClient();
  const [view, setView] = useState<View>("library");
  const [editingId, setEditingId] = useState<string | null>(null); // null = base resume
  const [userId, setUserId] = useState<string | undefined>(authStore.user?.id);
  useEffect(() => authStore.subscribe((s) => setUserId(s?.user?.id)), []);

  const { data: resumesData, isLoading, isPending } = useQuery({
    queryKey: ["resumes", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) return [] as ResumeRow[];
      const { data, error } = await supabase
        .from("resumes")
        .select("id,user_id,label,content,is_base,resume_type,job_title,company_name,created_at")
        .eq("user_id", user.id)
        .order("is_base", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) { toast.error(error.message); return [] as ResumeRow[]; }
      return (data || []) as ResumeRow[];
    },
  });
  const resumes = resumesData ?? [];
  const loading = isPending || (!userId && isLoading);
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["resumes"] });
  };

  const baseResume = useMemo(() => resumes.find((r) => r.resume_type === "base" || r.is_base) || null, [resumes]);

  const goEdit = (id: string | null) => { setEditingId(id); setView("base"); };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Resume</h1>
        <Segmented
          value={view}
          onChange={(v) => { setView(v); if (v === "base" && !editingId) setEditingId(baseResume?.id ?? null); }}
          options={[
            { value: "library", label: "My Resumes" },
            { value: "base", label: "Base Resume" },
            { value: "tailor", label: "Tailor for a Job" },
          ]}
        />
      </div>

      {view === "library" && (
        <LibraryView
          loading={loading}
          resumes={resumes}
          baseResume={baseResume}
          onSetupBase={() => { setEditingId(null); setView("base"); }}
          onTailor={() => setView("tailor")}
          onEdit={(r) => goEdit(r.id)}
          onChanged={refresh}
        />
      )}

      {view === "base" && (
        <BaseResumeView
          key={editingId || "new"}
          resumeId={editingId}
          onSaved={async (savedId?: string) => {
            await refresh();
            if (savedId && savedId !== editingId) setEditingId(savedId);
            toast.success("Resume saved");
            setView("library");
          }}
        />
      )}

      {view === "tailor" && (
        <TailorView
          baseResume={baseResume}
          onDone={async () => { await refresh(); }}
          onGoLibrary={() => setView("library")}
        />
      )}
    </div>
  );
}

/* ---------------- Segmented control ---------------- */

function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "px-4 py-1.5 text-sm rounded-md transition",
            value === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- View 1: Library ---------------- */

function LibraryView({ loading, resumes, baseResume, onSetupBase, onTailor, onEdit, onChanged }: {
  loading: boolean;
  resumes: ResumeRow[];
  baseResume: ResumeRow | null;
  onSetupBase: () => void;
  onTailor: () => void;
  onEdit: (r: ResumeRow) => void;
  onChanged: () => void | Promise<void>;
}) {
  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="size-5 animate-spin mr-2" /> Loading…</div>;
  }

  if (!baseResume) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center" style={{ background: "var(--gradient-card)" }}>
        <img src="/brand/spot/resume.svg" alt="" className="size-28 mx-auto mb-4 select-none" draggable={false} />
        <h2 className="text-xl font-semibold mb-2">Start by building your base resume</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">Your base resume is the source of truth. Tailored versions for specific jobs will branch off it.</p>
        <Button onClick={onSetupBase}><Plus className="size-4" /> Set up base resume</Button>
      </div>
    );
  }

  const tailored = resumes.filter((r) => r.id !== baseResume.id);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={onTailor}><Plus className="size-4" /> Tailor for a new job</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <ResumeCard key={baseResume.id} r={baseResume} isBase onEdit={onEdit} onDeleted={onChanged} />
        {tailored.map((r) => (
          <ResumeCard key={r.id} r={r} onEdit={onEdit} onDeleted={onChanged} />
        ))}
      </div>
    </div>
  );
}

function ResumeCard({ r, isBase, onEdit, onDeleted }: {
  r: ResumeRow; isBase?: boolean; onEdit: (r: ResumeRow) => void; onDeleted: () => void | Promise<void>;
}) {
  const [downloading, setDownloading] = useState(false);
  const data = useMemo(() => parseResumeContent(r.content), [r.content]);
  const cardTemplate = useMemo<TemplateId>(() => parseResumeTemplate(r.content) || "banner-sections", [r.content]);

  const onDownload = async () => {
    setDownloading(true);
    try {
      toast.info("Preparing PDF…");
      const { downloadResumePdf } = await import("@/components/ResumePDF");
      await downloadResumePdf(data, cardTemplate, `${(r.label || data.name || "resume").replace(/\s+/g, "_")}.pdf`);
      toast.success("Download started");
      trackConversion("resume_pdf_downloaded", { template: cardTemplate, resume_type: r.resume_type });
    } catch (e: any) { toast.error(e.message || "Download failed"); }
    finally { setDownloading(false); }
  };

  const onDelete = async () => {
    if (isBase) return toast.error("Can't delete the base resume");
    if (!confirm("Delete this tailored resume?")) return;
    const { error } = await supabase.from("resumes").delete().eq("id", r.id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); await onDeleted(); }
  };

  return (
    <div className="rounded-2xl border border-border p-5 relative flex flex-col gap-3" style={{ background: "var(--gradient-card)" }}>
      {isBase && (
        <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md bg-primary text-primary-foreground shadow-sm">
          <BadgeCheck className="size-3" /> Base
        </span>
      )}
      <div className="aspect-[3/4] rounded-lg bg-white overflow-hidden border border-border relative">
        <div
          className="absolute top-0 left-0 origin-top-left pointer-events-none"
          style={{ transform: "scale(0.32)", width: 816 }}
        >
          <ResumeTemplate template={cardTemplate} data={data} />
        </div>
      </div>
      <div>
        <div className="font-semibold text-sm line-clamp-2">{r.label || (isBase ? "Base resume" : "Untitled resume")}</div>
        <div className="text-xs text-muted-foreground mt-0.5">
          {isBase ? "Your master resume" : `${r.company_name || ""}${r.job_title ? " — " + r.job_title : ""}`}
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5">
          {r.created_at ? `Saved ${new Date(r.created_at).toLocaleDateString()}` : ""}
        </div>
      </div>
      <div className="flex gap-2 mt-auto">
        <Button size="sm" variant="outline" onClick={() => onEdit(r)}><Pencil className="size-3" /> Edit</Button>
        <Button size="sm" variant="outline" onClick={onDownload} disabled={downloading}>
          {downloading ? <Loader2 className="size-3 animate-spin" /> : <Download className="size-3" />} PDF
        </Button>
        {!isBase && (
          <Button size="sm" variant="ghost" onClick={onDelete}><Trash2 className="size-3" /></Button>
        )}
      </div>
    </div>
  );
}

/* ---------------- View 2: Base resume editor ---------------- */

function BaseResumeView({ resumeId, onSaved }: { resumeId: string | null; onSaved: (savedId?: string) => void | Promise<void> }) {
  const parseFn = useServerFn(parseResumeText);
  const milestonesFn = useServerFn(extractMilestones);
  const [data, setData] = useState<ResumeData>(emptyResume);
  const [template, setTemplate] = useState<TemplateId>("banner-sections");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [parsing, setParsing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadedRow, setLoadedRow] = useState<ResumeRow | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load existing resume if editing
  useEffect(() => {
    if (!resumeId) return;
    (async () => {
      const { data: row, error } = await supabase
        .from("resumes")
        .select("id,user_id,label,content,is_base,resume_type,job_title,company_name,created_at")
        .eq("id", resumeId).maybeSingle();
      if (error || !row) return;
      setLoadedRow(row as ResumeRow);
      const parsed = parseResumeContent(row.content);
      setData(parsed);
      const t = parseResumeTemplate(row.content);
      if (t) setTemplate(t);
      // Older resumes may hold a full-size photo; shrink it so editing stays snappy.
      const small = await shrinkImageDataUrl(parsed.photo);
      if (small && small !== parsed.photo) setData((d) => ({ ...d, photo: small }));
    })();
  }, [resumeId]);

  const onUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setParsing(true);
    try {
      toast.info("Parsing your resume…");
      const text = await extractTextFromFile(f);
      if (!text || text.length < 20) throw new Error("Couldn't read text from this file");
      const session = await authStore.ready();
      if (!session) throw new Error("Sign in required");
      const parsed = await parseFn({ data: { accessToken: session.access_token, text } });
      setData({ ...emptyResume, ...parsed, photo: data.photo });
      toast.success("Resume imported — review and save");
      // Background milestone extraction (existing behavior)
      (async () => {
        try {
          const ms = await milestonesFn({ data: { accessToken: session.access_token, text } });
          if (!ms.length) return;
          const s2 = await authStore.ready();
          const user = s2?.user;
          if (!user) return;
          const rows = ms.map((m) => ({
            user_id: user.id, title: m.title, situation: m.situation,
            action: m.action, result: m.result, skills_demonstrated: m.skills_demonstrated || [],
          }));
          await supabase.from("milestones").insert(rows);
          try {
            localStorage.setItem("milestones:new", "1");
            window.dispatchEvent(new Event("milestones:new"));
          } catch {}
          toast.success(`Added ${ms.length} milestones`, { description: "Review them on the Milestones page." });
        } catch (err) { console.error(err); }
      })();
    } catch (err: any) { toast.error(err.message || "Failed to import"); }
    finally { setParsing(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const onDownload = async () => {
    setDownloading(true);
    try {
      toast.info("Preparing PDF…");
      const { downloadResumePdf } = await import("@/components/ResumePDF");
      await downloadResumePdf(data, template, `${(data.name || "resume").replace(/\s+/g, "_")}.pdf`);
      toast.success("Download started");
      trackConversion("resume_pdf_downloaded", { template, resume_type: loadedRow?.resume_type ?? "base" });
    } catch (e: any) { toast.error(e.message || "Download failed"); }
    finally { setDownloading(false); }
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) throw new Error("Sign in required");
      const content = serializeResumeData({ ...data, photo: await shrinkImageDataUrl(data.photo) }, template);
      const isEditingTailored = loadedRow && loadedRow.resume_type === "tailored";
      const label = isEditingTailored
        ? loadedRow!.label
        : (data.name ? `${data.name} — ${data.title || "Resume"}` : "Base resume");

      if (resumeId) {
        const { error } = await supabase.from("resumes").update({ content, label }).eq("id", resumeId);
        if (error) throw error;
        await onSaved(resumeId);
      } else {
        // Upsert base: if a base already exists, update it instead of inserting
        const { data: existing } = await supabase.from("resumes").select("id").eq("user_id", user.id).eq("resume_type", "base").maybeSingle();
        if (existing) {
          const { error } = await supabase.from("resumes").update({ content, label }).eq("id", existing.id);
          if (error) throw error;
          await onSaved(existing.id);
        } else {
          const { data: inserted, error } = await supabase.from("resumes").insert({
            user_id: user.id, label, content, is_base: true, resume_type: "base",
          }).select("id").single();
          if (error) throw error;
          track("resume_created", { resume_type: "base", template });
          await onSaved(inserted?.id);
        }
      }
    } catch (e: any) {
      console.error("Resume save failed", e);
      toast.error(e.message || "Failed to save resume");
    }
    finally { setSaving(false); }
  };

  const isTailored = loadedRow?.resume_type === "tailored";

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border p-4 flex flex-wrap items-center gap-3" style={{ background: "var(--gradient-card)" }}>
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={onUploadResume} />
        <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={parsing}>
          {parsing ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {parsing ? "Parsing your resume…" : "Import resume"}
        </Button>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <span className="text-xs text-muted-foreground hidden sm:inline">Template:</span>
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ value: "edit", label: "Edit" }, { value: "preview", label: "Preview" }]} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onDownload} disabled={downloading}>
            {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Download PDF
          </Button>
          <Button size="sm" onClick={onSave} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {isTailored ? "Save changes" : "Save base resume"}
          </Button>
        </div>
      </div>

      {tab === "edit" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_520px] gap-6">
          <div className="rounded-2xl border border-border p-5" style={{ background: "var(--gradient-card)" }}>
            <ResumeForm data={data} onChange={setData} />
          </div>
          <div className="rounded-2xl border border-border p-4 overflow-auto hidden xl:block" style={{ background: "var(--gradient-card)" }}>
            <PreviewScaled data={data} template={template} />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border p-4 overflow-auto" style={{ background: "var(--gradient-card)" }}>
          <div className="flex justify-center">
            <div ref={previewRef} className="shadow-2xl">
              <ResumeTemplate template={template} data={data} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function PreviewScaled({ data, template }: { data: ResumeData; template: TemplateId }) {
  return (
    <div className="flex justify-center">
      <div className="origin-top scale-[0.55]" style={{ transformOrigin: "top center", height: 600 }}>
        <div className="shadow-2xl"><ResumeTemplate template={template} data={data} /></div>
      </div>
    </div>
  );
}

/* ---------------- View 3: Tailor for a job ---------------- */

type TailorOut = { tailored_resume: string; changes: string[]; gaps: string[] };

function TailorView({ baseResume, onDone, onGoLibrary }: {
  baseResume: ResumeRow | null; onDone: () => void | Promise<void>; onGoLibrary: () => void;
}) {
  const tailorFn = useServerFn(tailorResume);
  const parseFn = useServerFn(parseResumeText);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [jd, setJd] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [out, setOut] = useState<TailorOut | null>(null);
  const [tailoredData, setTailoredData] = useState<ResumeData | null>(null);
  const [savedRow, setSavedRow] = useState<ResumeRow | null>(null);
  const [template, setTemplate] = useState<TemplateId>("banner-sections");
  const previewRef = useRef<HTMLDivElement>(null);

  const baseData = useMemo(() => baseResume ? parseResumeContent(baseResume.content) : null, [baseResume]);

  if (!baseResume) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center" style={{ background: "var(--gradient-card)" }}>
        <FileText className="size-10 mx-auto mb-3 text-muted-foreground" />
        <p className="mb-4">You need a base resume before tailoring for a job.</p>
      </div>
    );
  }

  const generate = async () => {
    if (!jd.trim() || !company.trim() || !jobTitle.trim()) {
      return toast.error("Fill in company, job title, and JD");
    }
    setLoading(true);
    setStep(2);
    try {
      const session = await authStore.ready();
      if (!session) throw new Error("Sign in required");
      const baseText = baseData ? resumeToPlainText(baseData) : (baseResume.content || "");
      console.log("[tailor] calling tailorResume, baseText length:", baseText.length, "jd length:", jd.length);
      const r = await tailorFn({
        data: { accessToken: session.access_token, resumeContent: baseText, jobDescription: jd },
      });
      console.log("[tailor] tailorResume returned:", r && typeof r === "object" ? Object.keys(r) : typeof r);
      if (!r || typeof r !== "object" || typeof (r as any).tailored_resume !== "string") {
        throw new Error("Tailor service returned an unexpected response. Please try again.");
      }
      setOut(r);
      // Save this job to "recent jobs" memory (max 3) so the response generator
      // can offer it without re-pasting the JD.
      try {
        const key = "recentJobs";
        const prev = JSON.parse(localStorage.getItem(key) || "[]") as Array<{ company: string; jobTitle: string; jd: string; addedAt: number }>;
        const next = [{ company, jobTitle, jd, addedAt: Date.now() }, ...prev.filter((p) => !(p.company === company && p.jobTitle === jobTitle))].slice(0, 3);
        localStorage.setItem(key, JSON.stringify(next));
        localStorage.setItem("apply:newJob", "1");
        window.dispatchEvent(new Event("apply:newJob"));
      } catch {}
      // Parse the AI plain-text resume back into structured data so we can render in the template
      try {
        console.log("[tailor] calling parseResumeText");
        const parsed = await parseFn({ data: { accessToken: session.access_token, text: r.tailored_resume } });
        console.log("[tailor] parseResumeText returned");
        setTailoredData({ ...emptyResume, ...parsed, photo: baseData?.photo });
      } catch (parseErr) {
        console.warn("[tailor] parse failed, falling back to plain text:", parseErr);
        const txt = typeof r.tailored_resume === "string" ? r.tailored_resume : "";
        setTailoredData({ ...(baseData || emptyResume), profile: txt.slice(0, 800) });
      }
    } catch (e: any) {
      console.error("[tailor] generate failed:", e);
      toast.error(e?.message || "Failed to tailor resume — please try again");
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const saveVersion = async () => {
    if (!tailoredData) return;
    try {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) throw new Error("Sign in required");
      const label = makeTailoredLabel(company, jobTitle);
      const { data: row, error } = await supabase.from("resumes").insert({
        user_id: user.id, label, content: serializeResumeData({ ...tailoredData, photo: await shrinkImageDataUrl(tailoredData.photo) }, template),
        is_base: false, resume_type: "tailored",
        company_name: company, job_title: jobTitle,
      }).select().single();
      if (error) throw error;
      track("resume_created", { resume_type: "tailored", template });
      setSavedRow(row as ResumeRow);
      await onDone();
      setStep(3);
      toast.success("Tailored resume saved");
    } catch (e: any) { toast.error(e.message); }
  };

  const downloadSaved = async () => {
    if (!tailoredData) return;
    try {
      toast.info("Preparing PDF…");
      const { downloadResumePdf } = await import("@/components/ResumePDF");
      await downloadResumePdf(tailoredData, template, `${makeTailoredLabel(company, jobTitle).replace(/\s+/g, "_")}.pdf`);
      toast.success("Download started");
      trackConversion("resume_pdf_downloaded", { template, resume_type: "tailored" });
    } catch (e: any) { toast.error(e.message); }
  };

  const reset = () => { setStep(1); setOut(null); setTailoredData(null); setSavedRow(null); };

  return (
    <div className="space-y-6">
      <StepIndicator step={step} />

      {step === 1 && (
        <div className="rounded-2xl border border-border p-6 space-y-4 max-w-3xl mx-auto" style={{ background: "var(--gradient-card)" }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><Label className="text-xs">Company</Label><Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." /></div>
            <div><Label className="text-xs">Job title</Label><Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Senior Product Manager" /></div>
          </div>
          <div>
            <Label className="text-xs">Paste the job description here</Label>
            <Textarea rows={12} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the full job description…" />
          </div>
          <Button onClick={generate}>Generate tailored resume <ArrowRight className="size-4" /></Button>
          <p className="text-xs text-muted-foreground">
            Your base resume content will be rewritten to match this role's keywords and priorities. Your original is never modified.
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          {loading || !tailoredData || !out ? (
            <div className="rounded-2xl border border-border p-12 text-center" style={{ background: "var(--gradient-card)" }}>
              <Loader2 className="size-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="font-medium">Rewriting your resume for this role…</p>
              <p className="text-sm text-muted-foreground mt-1">This usually takes 10–20 seconds.</p>
            </div>
          ) : (
            <>
              <div className="sticky top-0 z-10 -mx-2 px-2 py-3 backdrop-blur bg-background/80 border-b border-border flex flex-wrap items-center gap-3 justify-between">
                <div className="text-sm">
                  <span className="font-medium">Review your tailored resume</span>
                  <span className="text-muted-foreground"> — click any text to edit, then save when ready.</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={reset}><ArrowLeft className="size-4" /> Start over</Button>
                  <Button size="sm" onClick={saveVersion}><Save className="size-4" /> Save this version</Button>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-border p-5 overflow-auto" style={{ background: "var(--gradient-card)" }}>
                  <h3 className="text-sm font-semibold mb-3">Tailored resume <span className="text-xs text-muted-foreground font-normal">(click any text to edit)</span></h3>
                  <EditableResume data={tailoredData} onChange={setTailoredData} template={template} setTemplate={setTemplate} previewRef={previewRef} />
                </div>
                <div className="rounded-2xl border border-border p-5 space-y-4" style={{ background: "var(--gradient-card)" }}>
                  <div>
                    <h3 className="text-sm font-semibold mb-2">What changed</h3>
                    <ul className="text-sm space-y-1.5 list-disc pl-5 text-muted-foreground">
                      {out.changes.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                  {out.gaps.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold mb-2 text-warning">Flagged gaps</h3>
                      <ul className="text-sm space-y-1.5 list-disc pl-5 text-muted-foreground">
                        {out.gaps.map((g, i) => <li key={i}>{g}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button variant="outline" onClick={reset}><ArrowLeft className="size-4" /> Start over</Button>
                <Button onClick={saveVersion}><Save className="size-4" /> Save this version</Button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 3 && savedRow && tailoredData && (
        <div className="rounded-2xl border border-border p-8 max-w-3xl mx-auto text-center" style={{ background: "var(--gradient-card)" }}>
          <CheckCircle2 className="size-12 mx-auto text-primary mb-3" />
          <h2 className="text-xl font-semibold mb-1">Saved</h2>
          <p className="text-sm text-muted-foreground mb-6">{savedRow.label}</p>
          <div className="mb-6 max-h-[420px] overflow-auto rounded-lg border border-border bg-muted/20 p-4">
            <div className="flex justify-center">
              <div className="origin-top scale-[0.55]" style={{ transformOrigin: "top center" }}>
                <div ref={previewRef} className="shadow-2xl"><ResumeTemplate template={template} data={tailoredData} /></div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={downloadSaved}><Download className="size-4" /> Download PDF</Button>
            <Button variant="outline" onClick={onGoLibrary}>View in My Resumes</Button>
            <Button variant="ghost" onClick={reset}>Tailor another job</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Paste JD", "Review & edit", "Saved"];
  return (
    <div className="flex items-center justify-center gap-3">
      {labels.map((l, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        const active = n === step;
        const done = n < step;
        return (
          <div key={l} className="flex items-center gap-3">
            <div className={cn(
              "size-7 rounded-full grid place-items-center text-xs font-semibold",
              done ? "bg-primary text-primary-foreground" :
              active ? "bg-primary text-primary-foreground ring-4 ring-primary/20" :
              "bg-muted text-muted-foreground"
            )}>{done ? <CheckCircle2 className="size-4" /> : n}</div>
            <span className={cn("text-sm", active ? "text-foreground font-medium" : "text-muted-foreground")}>{`Step ${n} of 3 — ${l}`}</span>
            {i < 2 && <div className="w-8 h-px bg-border" />}
          </div>
        );
      })}
    </div>
  );
}

/* --- Editable resume in tailor step 2 --- */

function EditableResume({ data, onChange, template, setTemplate, previewRef }: {
  data: ResumeData; onChange: (d: ResumeData) => void;
  template: TemplateId; setTemplate: (t: TemplateId) => void;
  previewRef: React.RefObject<HTMLDivElement | null>;
}) {
  const update = <K extends keyof ResumeData>(k: K, v: ResumeData[K]) => onChange({ ...data, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {TEMPLATES.map((t) => (
          <button key={t.id} onClick={() => setTemplate(t.id)}
            className={cn("rounded-md border px-2 py-1 text-[11px]", template === t.id ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>
            {t.name}
          </button>
        ))}
      </div>

      <Editable as="h2" className="text-2xl font-bold" value={data.name} onChange={(v) => update("name", v)} placeholder="Your name" />
      <Editable className="text-sm text-muted-foreground" value={data.title} onChange={(v) => update("title", v)} placeholder="Title" />

      <section>
        <h4 className="text-sm font-medium text-muted-foreground mb-1">Profile</h4>
        <Editable multiline value={data.profile} onChange={(v) => update("profile", v)} placeholder="Profile summary" />
      </section>

      <section>
        <h4 className="text-sm font-medium text-muted-foreground mb-2">Experience</h4>
        <div className="space-y-4">
          {data.experience.map((e, i) => (
            <div key={i} className="rounded-md border border-border p-3 space-y-1">
              <div className="flex gap-2 items-start">
                <Editable className="font-semibold text-sm flex-1" value={e.role} onChange={(v) => update("experience", data.experience.map((x, j) => j === i ? { ...x, role: v } : x))} placeholder="Role" />
                <Editable className="text-sm text-muted-foreground flex-1" value={e.company} onChange={(v) => update("experience", data.experience.map((x, j) => j === i ? { ...x, company: v } : x))} placeholder="Company" />
                <button
                  title="Delete experience"
                  className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                  onClick={() => {
                    if (!confirm("Delete this experience?")) return;
                    update("experience", data.experience.filter((_, j) => j !== i));
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="text-xs text-muted-foreground">
                <Editable className="inline-block" value={e.start} onChange={(v) => update("experience", data.experience.map((x, j) => j === i ? { ...x, start: v } : x))} placeholder="Start" />
                {" — "}
                <Editable className="inline-block" value={e.end} onChange={(v) => update("experience", data.experience.map((x, j) => j === i ? { ...x, end: v } : x))} placeholder="End" />
              </div>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {e.bullets.map((b, k) => (
                  <li key={k} className="group flex items-start gap-2">
                    <Editable multiline className="flex-1" value={b} onChange={(v) => {
                      const bullets = e.bullets.map((x, m) => m === k ? v : x);
                      update("experience", data.experience.map((x, j) => j === i ? { ...x, bullets } : x));
                    }} placeholder="Bullet" />
                    <button className="opacity-0 group-hover:opacity-100 text-xs text-muted-foreground hover:text-destructive" onClick={() => {
                      const bullets = e.bullets.filter((_, m) => m !== k);
                      update("experience", data.experience.map((x, j) => j === i ? { ...x, bullets } : x));
                    }}>✕</button>
                  </li>
                ))}
              </ul>
              <button className="text-xs text-primary hover:underline" onClick={() => {
                update("experience", data.experience.map((x, j) => j === i ? { ...x, bullets: [...x.bullets, ""] } : x));
              }}>+ Add bullet</button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h4 className="text-sm font-medium text-muted-foreground mb-1">Skills</h4>
        <Editable multiline value={data.skills.join(", ")} onChange={(v) => update("skills", v.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="Skills" />
      </section>

    </div>
  );
}

function Editable({ value, onChange, placeholder, className, multiline, as }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  className?: string; multiline?: boolean; as?: "h2" | "div";
}) {
  const Tag: any = as || "div";
  const ref = useRef<HTMLElement>(null);
  return (
    <Tag
      ref={ref as any}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onBlur={(e: any) => onChange(multiline ? e.currentTarget.innerText : e.currentTarget.textContent || "")}
      className={cn(
        "outline-none rounded px-1 -mx-1 focus:ring-2 focus:ring-primary/40 focus:bg-primary/5 transition empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground/60",
        multiline && "whitespace-pre-wrap",
        className,
      )}
    >
      {value}
    </Tag>
  );
}