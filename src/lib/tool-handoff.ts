/**
 * Carries what a visitor typed into a free tool (/tools/*) over to /resume-builder,
 * so they don't paste their resume and the job post twice. Lives in this browser
 * only and is cleared as soon as the builder picks it up.
 */
export const TOOL_HANDOFF_KEY = "guest:tool-handoff:v1";

export type ToolName = "resume-keyword-checker";

export type ToolHandoff = {
  tool: ToolName;
  resumeText: string;
  jobDescription: string;
};

export function writeToolHandoff(handoff: ToolHandoff) {
  try {
    localStorage.setItem(TOOL_HANDOFF_KEY, JSON.stringify(handoff));
  } catch {
    /* storage full or blocked: the builder just opens empty */
  }
}

/** Returns the handoff once and removes it, so a reload doesn't apply it again. */
export function takeToolHandoff(): ToolHandoff | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TOOL_HANDOFF_KEY);
    if (!raw) return null;
    localStorage.removeItem(TOOL_HANDOFF_KEY);
    const parsed = JSON.parse(raw);
    if (typeof parsed?.resumeText !== "string" || typeof parsed?.jobDescription !== "string")
      return null;
    return parsed as ToolHandoff;
  } catch {
    return null;
  }
}
