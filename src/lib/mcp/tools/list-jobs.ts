import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { createUserSupabase } from "../supabase";

export default defineTool({
  name: "list_saved_jobs",
  title: "List saved jobs",
  description: "List jobs the signed-in user has saved on Launchpad.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).default(25).describe("Max jobs to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) {
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };
    }
    const supabase = createUserSupabase(ctx);
    const { data, error } = await supabase
      .from("saved_jobs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { saved_jobs: data ?? [] },
    };
  },
});