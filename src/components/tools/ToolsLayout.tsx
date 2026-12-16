import { Link } from "@tanstack/react-router";
import type React from "react";
import { Logo } from "@/components/Logo";

/** Header and footer for the free tool pages (/tools/*), matching the homepage. */

const navLink =
  "transition-colors hover:text-[var(--sun)] focus-visible:outline-none focus-visible:underline underline-offset-4";

export const sunButton =
  "pop-btn inline-flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-[var(--sun)] px-6 py-3.5 text-base font-semibold text-ink shadow-[var(--shadow-card)] disabled:opacity-60";

/** The free tools, in the order they're listed on /tools and in "More free tools". */
export const FREE_TOOLS: { to: "/tools/resume-keyword-checker"; name: string; blurb: string }[] = [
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
      <header className="sticky top-0 z-30 bg-[var(--deep-space)]/95 backdrop-blur text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" aria-label="Launchpad home" className="text-xl">
            <Logo size={34} />
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link to="/tools" className={`${navLink} hidden sm:inline`}>
              Free tools
            </Link>
            <Link to="/resume-builder" className={`${navLink} hidden sm:inline`}>
              Resume Builder
            </Link>
            <Link to="/pricing" className={navLink}>
              Pricing
            </Link>
            <Link
              to="/signup"
              className="pop-btn rounded-lg border-2 border-ink bg-[var(--sun)] px-4 py-2 font-semibold text-ink shadow-[var(--shadow-card-sm)]"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t-2 border-ink bg-cream">
        <div className="container mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <p className="text-ink/60">
            <Logo size={22} className="text-ink align-middle" /> · © {new Date().getFullYear()}
          </p>
          <div className="flex flex-wrap justify-center gap-6">
            <Link to="/tools" className={navLink}>
              Free tools
            </Link>
            <Link to="/resume-builder" className={navLink}>
              Resume Builder
            </Link>
            <Link to="/pricing" className={navLink}>
              Pricing
            </Link>
            <Link to="/login" className={navLink}>
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
