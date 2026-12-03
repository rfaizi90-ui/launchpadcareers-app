import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import type { ResumeData, ResumeExperience, ResumeEducation } from "@/lib/resume-types";
import { fileToSmallDataUrl } from "@/lib/image";

export function ResumeForm({ data, onChange }: { data: ResumeData; onChange: (d: ResumeData) => void }) {
  const photoRef = useRef<HTMLInputElement>(null);
  const update = <K extends keyof ResumeData>(k: K, v: ResumeData[K]) => onChange({ ...data, [k]: v });

  const addExp = () => update("experience", [...data.experience, { company: "", role: "", start: "", end: "", bullets: [""] }]);
  const setExp = (i: number, patch: Partial<ResumeExperience>) =>
    update("experience", data.experience.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const removeExp = (i: number) => update("experience", data.experience.filter((_, j) => j !== i));

  const addEdu = () => update("education", [...data.education, { school: "", degree: "", start: "", end: "", details: "" }]);
  const setEdu = (i: number, patch: Partial<ResumeEducation>) =>
    update("education", data.education.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const removeEdu = (i: number) => update("education", data.education.filter((_, j) => j !== i));

  // Keep the latest data in a ref so an async photo upload doesn't overwrite
  // edits the user made while the image was being processed.
  const latest = useRef(data);
  latest.current = data;
  const onUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const f = input.files?.[0];
    if (!f) return;
    try {
      const photo = await fileToSmallDataUrl(f);
      onChange({ ...latest.current, photo });
    } catch {
      /* unreadable image — ignore */
    } finally {
      input.value = "";
    }
  };

  return (
    <div className="space-y-5">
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

      <Group title="Profile / Summary">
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
          {data.experience.length === 0 && <p className="text-xs text-muted-foreground italic">No experience added yet</p>}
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
          {data.education.length === 0 && <p className="text-xs text-muted-foreground italic">No education added yet</p>}
        </div>
      </Group>

      <Group title="Skills">
        <Textarea rows={3} value={data.skills.join(", ")} onChange={(e) => update("skills", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="Comma separated" />
      </Group>

      <Group title="Languages">
        <Textarea rows={2} value={(data.languages || []).join(", ")} onChange={(e) => update("languages", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="Comma separated" />
      </Group>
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