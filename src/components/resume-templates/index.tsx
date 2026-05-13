import { memo } from "react";
import type { ResumeData, TemplateId } from "@/lib/resume-types";
import { ClassicSidebar } from "./ClassicSidebar";
import { MinimalCentered } from "./MinimalCentered";
import { ModernTimeline } from "./ModernTimeline";
import { TwoColumnLeft } from "./TwoColumnLeft";
import { BannerSections } from "./BannerSections";
import { ElegantHeader } from "./ElegantHeader";

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic-sidebar", name: "Classic Sidebar", description: "Dark header with photo and sidebar" },
  { id: "minimal-centered", name: "Minimal Centered", description: "Clean editorial single-column" },
  { id: "modern-timeline", name: "Modern Timeline", description: "Timeline-style with photo header" },
  { id: "two-column-left", name: "Two-Column Left", description: "Sidebar with skills and education" },
  { id: "banner-sections", name: "Banner Sections", description: "Centered name with banner headings" },
  { id: "elegant-header", name: "Elegant Header", description: "Bold dark header with profile band" },
];

export const ResumeTemplate = memo(function ResumeTemplate(
  { template, data }: { template: TemplateId; data: ResumeData }
) {
  switch (template) {
    case "minimal-centered": return <MinimalCentered data={data} />;
    case "modern-timeline": return <ModernTimeline data={data} />;
    case "two-column-left": return <TwoColumnLeft data={data} />;
    case "banner-sections": return <BannerSections data={data} />;
    case "elegant-header": return <ElegantHeader data={data} />;
    default: return <ClassicSidebar data={data} />;
  }
});
