import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { createUserSupabase } from "../supabase";

export default defineTool({
  name: "create_milestone",
  title: "Create career milestone",
  description:
    "Add a career milestone (STAR-format: situation, action, result, plus skills) to the signed-in user's Launchpad career bank.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Short milestone title."),
    situation: z.string().trim().min(1).describe("The situation or context."),
    action: z.string().trim().min(1).describe("The action you took."),
    result: z.string().trim().min(1).describe("The measurable result."),
    skills_demonstrated: z
      .array(z.string().trim().min(1))
      .default([])
      .describe("Skills this milestone demonstrates."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async ({ title, situation, action, result, skills_demonstrated }, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) {
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };
    }
    const supabase = createUserSupabase(ctx);
    const { data, error } = await supabase
      .from("milestones")
      .insert({ user_id: userId, title, situation, action, result, skills_demonstrated })
      .select()
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Created milestone: ${data.title}` }],
      structuredContent: { milestone: data },
    };
  },
});