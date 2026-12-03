// Server-only helper to call Lovable AI Gateway and parse JSON output.

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

/** Max time to wait for one AI call before giving up with a friendly error. */
const AI_TIMEOUT_MS = 45_000;

export async function callAIJson<T = unknown>(prompt: string, opts?: { model?: string; timeoutMs?: number }): Promise<T> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY is not configured");

  // Without a timeout a slow/hung AI gateway leaves the UI spinning forever.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts?.timeoutMs ?? AI_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(GATEWAY, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: opts?.model ?? "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You return only valid JSON. No prose, no markdown fences." },
          { role: "user", content: prompt },
        ],
      }),
    });
  } catch (e) {
    if (controller.signal.aborted) {
      throw new Error("The AI took too long to respond. Please try again.");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 429) throw new Error("AI rate limit reached. Please try again in a moment.");
  if (res.status === 402) throw new Error("AI credits exhausted. Add funds in Workspace → Usage.");
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`AI gateway error ${res.status}: ${t.slice(0, 200)}`);
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";
  // Strip markdown code fences if model added them
  const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to extract a JSON object substring
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]) as T;
    throw new Error("AI returned invalid JSON");
  }
}