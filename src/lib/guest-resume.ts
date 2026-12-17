/**
 * The resume a visitor builds on /resume-builder or /tailor-resume before signing up. It lives in
 * this browser until they create an account, then importGuestResume() saves it
 * to their account so nothing they made is lost.
 */
import { supabase } from "@/integrations/supabase/client";
import type { ResumeData, TemplateId } from "./resume-types";
import { emptyResume } from "./resume-types";
import { makeTailoredLabel, serializeResumeData } from "./resume-storage";
import { shrinkImageDataUrl } from "./image";

export const GUEST_RESUME_KEY = "guest:resume:v1";

export type GuestTailored = {
  data: ResumeData;
  changes: string[];
  gaps: string[];
  company: string;
  jobTitle: string;
  jobDescription: string;
};

export type GuestDraft = {
  data: ResumeData;
  template?: TemplateId;
  tailored?: GuestTailored | null;
};

export function readGuestDraft(): GuestDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(GUEST_RESUME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data) return null;
    return {
      data: { ...emptyResume, ...parsed.data },
      template: parsed.template,
      tailored: parsed.tailored?.data
        ? { ...parsed.tailored, data: { ...emptyResume, ...parsed.tailored.data } }
        : null,
    };
  } catch {
    return null;
  }
}

export function writeGuestDraft(draft: GuestDraft) {
  try {
    localStorage.setItem(GUEST_RESUME_KEY, JSON.stringify(draft));
  } catch {
    /* storage full or blocked */
  }
}

/** True when the resume has enough in it to be worth tailoring or saving. */
export function hasResumeContent(d: ResumeData): boolean {
  return Boolean(
    d.name?.trim() ||
    d.profile?.trim() ||
    d.experience?.some(
      (e) => e.company?.trim() || e.role?.trim() || e.bullets?.some((b) => b?.trim()),
    ),
  );
}

let importInFlight: Promise<boolean> | null = null;

/**
 * Saves the browser draft to the signed-in user's account, once:
 * the draft becomes their base resume (unless they already have one) and a
 * tailored version, if they made one, becomes a tailored resume.
 * Returns true when something was saved. The draft is cleared afterwards.
 */
export function importGuestResume(userId: string): Promise<boolean> {
  if (!importInFlight) {
    importInFlight = doImport(userId).finally(() => {
      importInFlight = null;
    });
  }
  return importInFlight;
}

async function doImport(userId: string): Promise<boolean> {
  const draft = readGuestDraft();
  if (!draft) return false;
  const hasBase = hasResumeContent(draft.data);
  const tailored = draft.tailored && hasResumeContent(draft.tailored.data) ? draft.tailored : null;
  if (!hasBase && !tailored) {
    localStorage.removeItem(GUEST_RESUME_KEY);
    return false;
  }

  const template = draft.template;
  let saved = false;

  if (hasBase) {
    const { data: existing } = await supabase
      .from("resumes")
      .select("id")
      .eq("user_id", userId)
      .eq("resume_type", "base")
      .maybeSingle();
    if (!existing) {
      const d = { ...draft.data, photo: await shrinkImageDataUrl(draft.data.photo) };
      const label = d.name ? `${d.name} — ${d.title || "Resume"}` : "Base resume";
      const { error } = await supabase.from("resumes").insert({
        user_id: userId,
        label,
        content: serializeResumeData(d, template),
        is_base: true,
        resume_type: "base",
      });
      if (error) throw error;
      saved = true;
    }
  }

  if (tailored) {
    const d = { ...tailored.data, photo: await shrinkImageDataUrl(tailored.data.photo) };
    const { error } = await supabase.from("resumes").insert({
      user_id: userId,
      label: makeTailoredLabel(tailored.company, tailored.jobTitle),
      content: serializeResumeData(d, template),
      is_base: false,
      resume_type: "tailored",
      company_name: tailored.company || null,
      job_title: tailored.jobTitle || null,
    });
    if (error) throw error;
    saved = true;
  }

  localStorage.removeItem(GUEST_RESUME_KEY);
  return saved;
}
