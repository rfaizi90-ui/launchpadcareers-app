import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMilestones from "./tools/list-milestones";
import createMilestone from "./tools/create-milestone";
import getProfile from "./tools/get-profile";
import listResumes from "./tools/list-resumes";
import listSavedJobs from "./tools/list-jobs";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "launchpad-careers-mcp",
  title: "Launchpad Careers",
  version: "0.1.0",
  instructions:
    "Tools for a signed-in Launchpad Careers user. Read and write the user's own profile, career milestones (STAR format), saved resumes, and saved jobs. Every tool acts as the authenticated user under row-level security.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [getProfile, listMilestones, createMilestone, listResumes, listSavedJobs],
});