import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { createUserSupabase } from "../supabase";

export default defineTool({
  name: "list_milestones",
  title: "List career milestones",
  description:
    "List the signed-in user's career milestones (situation, action, result, skills) from their Launchpad career bank.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) {
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };
    }
    const supabase = createUserSupabase(ctx);
    const { data, error } = await supabase
      .from("milestones")
      .select("id, title, situation, action, result, skills_demonstrated, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { milestones: data ?? [] },
    };
  },
});