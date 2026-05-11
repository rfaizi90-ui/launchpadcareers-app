import type { ResumeData } from "./resume-types";
import { emptyResume } from "./resume-types";
import type { TemplateId } from "./resume-types";

export function serializeResumeData(d: ResumeData, template?: TemplateId): string {
  return JSON.stringify(template ? { ...d, __template: template } : d);
}

export function parseResumeContent(content: string | null | undefined): ResumeData {
  if (!content) return emptyResume;
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === "object" && "name" in parsed) {
      const { __template, ...rest } = parsed as Record<string, unknown>;
      return { ...emptyResume, ...(rest as Partial<ResumeData>) };
    }
  } catch {
    // legacy plain-text resume — return empty so user can rebuild
  }
  return { ...emptyResume, profile: content.slice(0, 800) };
}

export function parseResumeTemplate(content: string | null | undefined): TemplateId | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === "object" && typeof parsed.__template === "string") {
      return parsed.__template as TemplateId;
    }
  } catch {}
  return null;
}

export function resumeToPlainText(d: ResumeData): string {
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

export function makeTailoredLabel(company: string, title: string, when = new Date()): string {
  const month = when.toLocaleString("en-US", { month: "short", year: "numeric" });
  return [company || "Company", title || "Role", month].join(" · ");
}

export type ResumeRow = {
  id: string;
  user_id: string;
  label: string | null;
  content: string | null;
  is_base: boolean | null;
  resume_type: "base" | "tailored";
  job_title: string | null;
  company_name: string | null;
  created_at: string | null;
};