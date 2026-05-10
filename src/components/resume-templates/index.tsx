import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { ClassicSidebar } from "./ClassicSidebar";
import { MinimalCentered } from "./MinimalCentered";

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic-sidebar", name: "Classic Sidebar", description: "Dark header with photo and sidebar" },
  { id: "minimal-centered", name: "Minimal Centered", description: "Clean editorial single-column" },
];

export function ResumeTemplate({ template, data }: { template: TemplateId; data: ResumeData }) {
  if (template === "minimal-centered") return <MinimalCentered data={data} />;
  return <ClassicSidebar data={data} />;
}