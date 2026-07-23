import { defineTool } from "@lovable.dev/mcp-js";
import { createUserSupabase } from "../supabase";

export default defineTool({
  name: "list_resumes",
  title: "List my resumes",
  description: "List the signed-in user's saved resumes (title, template, updated_at) from Launchpad.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) {
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };
    }
    const supabase = createUserSupabase(ctx);
    const { data, error } = await supabase
      .from("resumes")
      .select("id, title, template, updated_at, created_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { resumes: data ?? [] },
    };
  },
});