import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { tailorResume } from "@/lib/resume.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, FileText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/resume")({ component: Resume });

function Resume() {
  const tailorFn = useServerFn(tailorResume);
  const [resumes, setResumes] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [label, setLabel] = useState("Base resume");
  const [jd, setJd] = useState("");
  const [out, setOut] = useState<{ tailored_resume: string; changes: string[]; gaps: string[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("resumes").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setResumes(data || []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!content.trim()) return toast.error("Paste your resume first");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("resumes").insert({ user_id: user.id, label, content, is_base: resumes.length === 0 });
    if (error) return toast.error(error.message);
    toast.success("Resume saved");
    setContent("");
    load();
  };

  const generate = async () => {
    if (!content.trim() || !jd.trim()) return toast.error("Need both resume and job description");
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const r = await tailorFn({ data: { accessToken: session.access_token, resumeContent: content, jobDescription: jd } });
      setOut(r);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-semibold tracking-tight mb-6">Resume tailoring</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4 rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
          <div><Label>Resume label</Label><Input value={label} onChange={(e) => setLabel(e.target.value)} /></div>
          <div><Label>Your resume (plain text)</Label>
            <Textarea rows={12} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste your full resume here…" />
          </div>
          <div><Label>Target job description</Label>
            <Textarea rows={8} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job description…" />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={save}>Save resume</Button>
            <Button onClick={generate} disabled={loading}>{loading ? <><Loader2 className="size-4 animate-spin" /> Tailoring…</> : "Tailor for this job"}</Button>
          </div>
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
      {resumes.length > 0 && (
        <div className="mt-8">
          <h2 className="font-semibold mb-3">Saved resumes</h2>
          <div className="grid gap-2">{resumes.map((r) => <div key={r.id} className="rounded-lg border border-border p-3 text-sm flex justify-between"><span>{r.label}</span><span className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span></div>)}</div>
        </div>
      )}
    </div>
  );
}