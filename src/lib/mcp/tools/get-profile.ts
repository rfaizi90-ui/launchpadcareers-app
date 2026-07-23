import { defineTool } from "@lovable.dev/mcp-js";
import { createUserSupabase } from "../supabase";

export default defineTool({
  name: "get_profile",
  title: "Get my Launchpad profile",
  description:
    "Return the signed-in user's Launchpad profile (name, headline, location, current role, target roles, and other saved profile fields).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) {
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };
    }
    const supabase = createUserSupabase(ctx);
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? {}) }],
      structuredContent: { profile: data ?? null },
    };
  },
});