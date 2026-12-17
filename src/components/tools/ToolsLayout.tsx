import type React from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

/** Header and footer for the free tool pages (/tools/*), /about and /careers, matching the homepage. */

export const sunButton =
  "pop-btn inline-flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-[var(--sun)] px-6 py-3.5 text-base font-semibold text-ink shadow-[var(--shadow-card)] disabled:opacity-60";

/** The free tools, in the order they're listed on /tools and in "More free tools". */
export const FREE_TOOLS: {
  to: "/tools/resume-keyword-checker" | "/resume-builder";
  name: string;
  blurb: string;
}[] = [
  {
    to: "/resume-builder",
    name: "Resume builder",
    blurb: "Fill in your details, pick from 6 templates and download a PDF. No sign-up.",
  },
  {
    to: "/tools/resume-keyword-checker",
    name: "Resume keyword checker",
    blurb:
      "Paste your resume and a job post. See which of the job's keywords your resume is missing.",
  },
];

export function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
