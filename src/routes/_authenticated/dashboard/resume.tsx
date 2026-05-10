import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { tailorResume, parseResumeText, extractMilestones } from "@/lib/resume.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, FileText, Upload, Download, Plus, Trash2, Save } from "lucide-react";
import type { ResumeData, ResumeExperience, ResumeEducation, TemplateId } from "@/lib/resume-types";
import { emptyResume } from "@/lib/resume-types";
import { ResumeTemplate, TEMPLATES } from "@/components/resume-templates";
import { extractTextFromFile } from "@/lib/extract-resume-file";

export const Route = createFileRoute("/_authenticated/dashboard/resume")({ component: Resume });

function Resume() {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-semibold tracking-tight mb-6">Resume</h1>
      <Tabs defaultValue="builder">
        <TabsList>
          <TabsTrigger value="builder">Builder</TabsTrigger>
          <TabsTrigger value="tailor">Tailor for a job</TabsTrigger>
        </TabsList>
        <TabsContent value="builder" className="mt-6"><Builder /></TabsContent>
        <TabsContent value="tailor" className="mt-6"><Tailor /></TabsContent>
      </Tabs>
    </div>
  );
}

function Builder() {
  const parseFn = useServerFn(parseResumeText);
  const milestonesFn = useServerFn(extractMilestones);
  const [data, setData] = useState<ResumeData>(emptyResume);
  const [template, setTemplate] = useState<TemplateId>("classic-sidebar");
  const [parsing, setParsing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const update = <K extends keyof ResumeData>(k: K, v: ResumeData[K]) => setData((d) => ({ ...d, [k]: v }));

  const onUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setParsing(true);
    try {
      const text = await extractTextFromFile(f);
      if (!text || text.length < 20) throw new Error("Couldn't read text from this file");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in required");
      const parsed = await parseFn({ data: { accessToken: session.access_token, text } });
      setData({ ...emptyResume, ...parsed, photo: data.photo });
      toast.success("Resume imported");
      // Auto-extract milestones in the background so the user has something to review
      (async () => {
        try {
          const ms = await milestonesFn({ data: { accessToken: session.access_token, text } });
          if (!ms.length) return;
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;
          const rows = ms.map((m) => ({
            user_id: user.id,
            title: m.title,
            situation: m.situation,
            action: m.action,
            result: m.result,
            skills_demonstrated: m.skills_demonstrated || [],
          }));
          const { error } = await supabase.from("milestones").insert(rows);
          if (error) throw error;
          toast.success(`Added ${ms.length} milestones from your resume`, {
            description: "Review them on the Milestones page.",
          });
        } catch (err: any) {
          console.error("milestone extraction failed", err);
          toast.error("Couldn't auto-extract milestones");
        }
      })();
    } catch (err: any) {
      toast.error(err.message || "Failed to import");
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => update("photo", reader.result as string);
    reader.readAsDataURL(f);
  };

  const onDownload = async () => {
    if (!previewRef.current) return;
    setDownloading(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default as any;
      await html2pdf()
        .set({
          margin: 0,
          filename: `${(data.name || "resume").replace(/\s+/g, "_")}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
          jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
        })
        .from(previewRef.current)
        .save();
    } catch (e: any) {
      toast.error(e.message || "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in required");
      const content = serializeResumeToText(data);
      const label = data.name ? `${data.name} — ${data.title || "Resume"}` : "Resume";
      const { error } = await supabase.from("resumes").insert({ user_id: user.id, label, content, is_base: true });
      if (error) throw error;
      toast.success("Resume saved");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Experience helpers
  const addExp = () => update("experience", [...data.experience, { company: "", role: "", start: "", end: "", bullets: [""] }]);
  const setExp = (i: number, patch: Partial<ResumeExperience>) =>
    update("experience", data.experience.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const removeExp = (i: number) => update("experience", data.experience.filter((_, j) => j !== i));

  const addEdu = () => update("education", [...data.education, { school: "", degree: "", start: "", end: "", details: "" }]);
  const setEdu = (i: number, patch: Partial<ResumeEducation>) =>
    update("education", data.education.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const removeEdu = (i: number) => update("education", data.education.filter((_, j) => j !== i));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-6">
      <div className="space-y-5 rounded-2xl border border-border p-5" style={{ background: "var(--gradient-card)" }}>
        {/* Top actions */}
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={onUploadResume} />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={parsing}>
            {parsing ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {parsing ? "Importing…" : "Import resume"}
          </Button>
          <Button variant="outline" size="sm" onClick={onSave} disabled={saving}>
            <Save className="size-4" />Save
          </Button>
          <Button size="sm" onClick={onDownload} disabled={downloading}>
            {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            Download PDF
          </Button>
        </div>

        {/* Template selector */}
        <div>
          <Label className="mb-2 block">Template</Label>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((t) => (
              <button key={t.id} type="button" onClick={() => setTemplate(t.id)}
                className={`text-left rounded-lg border p-3 text-xs transition ${template === t.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}>
                <div className="font-semibold">{t.name}</div>
                <div className="text-muted-foreground mt-0.5">{t.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Header fields */}
        <Group title="Header">
          <Row><Field label="Full name" value={data.name} onChange={(v) => update("name", v)} /></Row>
          <Row><Field label="Title" value={data.title} onChange={(v) => update("title", v)} placeholder="Marketing Manager" /></Row>
          <Row>
            <Field label="Email" value={data.email} onChange={(v) => update("email", v)} />
            <Field label="Phone" value={data.phone} onChange={(v) => update("phone", v)} />
          </Row>
          <Row>
            <Field label="Location" value={data.location} onChange={(v) => update("location", v)} />
            <Field label="Website" value={data.website || ""} onChange={(v) => update("website", v)} />
          </Row>
          <div>
            <Label className="text-xs">Photo (Classic template)</Label>
            <div className="flex items-center gap-2 mt-1">
              <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={onUploadPhoto} />
              <Button variant="outline" size="sm" type="button" onClick={() => photoRef.current?.click()}>Upload</Button>
              {data.photo && <Button variant="ghost" size="sm" onClick={() => update("photo", undefined)}>Remove</Button>}
              {data.photo && <img src={data.photo} alt="" className="size-10 rounded-full object-cover" />}
            </div>
          </div>
        </Group>

        <Group title="Profile">
          <Textarea rows={4} value={data.profile} onChange={(e) => update("profile", e.target.value)} placeholder="Short summary…" />
        </Group>

        <Group title="Experience" action={<Button variant="ghost" size="sm" onClick={addExp}><Plus className="size-3" />Add</Button>}>
          <div className="space-y-3">
            {data.experience.map((e, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-muted-foreground">Role #{i + 1}</span>
                  <Button variant="ghost" size="icon" className="size-6" onClick={() => removeExp(i)}><Trash2 className="size-3" /></Button>
                </div>
                <Row>
                  <Field label="Company" value={e.company} onChange={(v) => setExp(i, { company: v })} />
                  <Field label="Role" value={e.role} onChange={(v) => setExp(i, { role: v })} />
                </Row>
                <Row>
                  <Field label="Start" value={e.start} onChange={(v) => setExp(i, { start: v })} placeholder="2023" />
                  <Field label="End" value={e.end} onChange={(v) => setExp(i, { end: v })} placeholder="Present" />
                </Row>
                <div>
                  <Label className="text-xs">Bullets (one per line)</Label>
                  <Textarea rows={3} value={e.bullets.join("\n")} onChange={(ev) => setExp(i, { bullets: ev.target.value.split("\n") })} />
                </div>
              </div>
            ))}
            {data.experience.length === 0 && <EmptyHint label="No experience added yet" />}
          </div>
        </Group>

        <Group title="Education" action={<Button variant="ghost" size="sm" onClick={addEdu}><Plus className="size-3" />Add</Button>}>
          <div className="space-y-3">
            {data.education.map((e, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-muted-foreground">Entry #{i + 1}</span>
                  <Button variant="ghost" size="icon" className="size-6" onClick={() => removeEdu(i)}><Trash2 className="size-3" /></Button>
                </div>
                <Row>
                  <Field label="School" value={e.school} onChange={(v) => setEdu(i, { school: v })} />
                  <Field label="Degree" value={e.degree} onChange={(v) => setEdu(i, { degree: v })} />
                </Row>
                <Row>
                  <Field label="Start" value={e.start} onChange={(v) => setEdu(i, { start: v })} />
                  <Field label="End" value={e.end} onChange={(v) => setEdu(i, { end: v })} />
                </Row>
                <Field label="Details" value={e.details || ""} onChange={(v) => setEdu(i, { details: v })} />
              </div>
            ))}
            {data.education.length === 0 && <EmptyHint label="No education added yet" />}
          </div>
        </Group>

        <Group title="Skills">
          <Textarea rows={3} value={data.skills.join(", ")} onChange={(e) => update("skills", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="Comma separated" />
        </Group>

        <Group title="Languages">
          <Textarea rows={2} value={(data.languages || []).join(", ")} onChange={(e) => update("languages", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="Comma separated" />
        </Group>
      </div>

      {/* Live preview */}
      <div className="rounded-2xl border border-border p-4 overflow-auto" style={{ background: "var(--gradient-card)" }}>
        <div className="flex justify-center">
          <div className="origin-top scale-[0.85] xl:scale-90" style={{ transformOrigin: "top center" }}>
            <div ref={previewRef} className="shadow-2xl">
              <ResumeTemplate template={template} data={data} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Group({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
function Row({ children }: { children: React.ReactNode }) { return <div className="grid grid-cols-2 gap-2">{children}</div>; }
function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
function EmptyHint({ label }: { label: string }) {
  return <p className="text-xs text-muted-foreground italic">{label}</p>;
}

function serializeResumeToText(d: ResumeData): string {
  const lines: string[] = [];
  if (d.name) lines.push(d.name.toUpperCase());
  if (d.title) lines.push(d.title);
  lines.push([d.email, d.phone, d.location, d.website].filter(Boolean).join(" · "));
  if (d.profile) lines.push("\nPROFILE\n" + d.profile);
  if (d.experience.length) {
    lines.push("\nEXPERIENCE");
    d.experience.forEach((e) => {
      lines.push(`\n${e.role} — ${e.company} (${e.start} - ${e.end})`);
      e.bullets.forEach((b) => b && lines.push(`• ${b}`));
    });
  }
  if (d.education.length) {
    lines.push("\nEDUCATION");
    d.education.forEach((e) => lines.push(`${e.degree} — ${e.school} (${e.start} - ${e.end})${e.details ? "\n  " + e.details : ""}`));
  }
  if (d.skills.length) lines.push("\nSKILLS\n" + d.skills.join(", "));
  if (d.languages?.length) lines.push("\nLANGUAGES\n" + d.languages.join(", "));
  return lines.join("\n");
}

/* --------------------------- Tailor (existing) --------------------------- */

function Tailor() {
  const tailorFn = useServerFn(tailorResume);
  const [jd, setJd] = useState("");
  const [out, setOut] = useState<{ tailored_resume: string; changes: string[]; gaps: string[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedResume, setSavedResume] = useState<{ id: string; label: string | null; content: string | null; created_at: string | null } | null>(null);
  const [loadingResume, setLoadingResume] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data, error } = await supabase
          .from("resumes")
          .select("id,label,content,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        setSavedResume(data);
      } catch (e: any) {
        toast.error(e.message || "Couldn't load saved resume");
      } finally {
        setLoadingResume(false);
      }
    })();
  }, []);

  const generate = async () => {
    if (!savedResume?.content) return toast.error("Save a resume in the Builder tab first");
    if (!jd.trim()) return toast.error("Paste a job description");
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const r = await tailorFn({ data: { accessToken: session.access_token, resumeContent: savedResume.content, jobDescription: jd } });
      setOut(r);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="space-y-4 rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
        <div>
          <Label>Your saved resume</Label>
          {loadingResume ? (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading…</div>
          ) : savedResume ? (
            <div className="mt-2 rounded-lg border border-border bg-input p-3">
              <div className="text-sm font-medium">{savedResume.label || "Resume"}</div>
              {savedResume.created_at && <div className="text-xs text-muted-foreground mt-0.5">Saved {new Date(savedResume.created_at).toLocaleDateString()}</div>}
              <pre className="whitespace-pre-wrap text-xs text-muted-foreground mt-3 max-h-48 overflow-auto">{(savedResume.content || "").slice(0, 600)}{(savedResume.content || "").length > 600 ? "…" : ""}</pre>
            </div>
          ) : (
            <div className="mt-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              No saved resume yet. Build and save one in the <span className="font-medium text-foreground">Builder</span> tab first.
            </div>
          )}
        </div>
        <div><Label>Target job description</Label>
          <Textarea rows={8} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job description…" />
        </div>
        <Button onClick={generate} disabled={loading || !savedResume}>{loading ? <><Loader2 className="size-4 animate-spin" /> Tailoring…</> : "Tailor for this job"}</Button>
      </div>
      <div className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
        {!out ? (
          <div className="h-full grid place-items-center text-center text-muted-foreground py-20">
            <div><FileText className="size-10 mx-auto mb-3 opacity-50" /><p>Your tailored resume will appear here.</p></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Tailored resume</h3>
              <pre className="whitespace-pre-wrap text-sm bg-input rounded-lg p-4 max-h-96 overflow-auto">{out.tailored_resume}</pre>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => { navigator.clipboard.writeText(out.tailored_resume); toast.success("Copied"); }}>Copy</Button>
            </div>
            <div>
              <h3 className="font-semibold mb-2">What changed</h3>
              <ul className="text-sm space-y-1 list-disc pl-5 text-muted-foreground">{out.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
            {out.gaps.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2 text-warning">Gaps</h3>
                <ul className="text-sm space-y-1 list-disc pl-5 text-muted-foreground">{out.gaps.map((g, i) => <li key={i}>{g}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}