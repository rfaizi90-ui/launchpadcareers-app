import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { FREE_TOOLS, ToolsLayout } from "@/components/tools/ToolsLayout";

const PAGE_URL = "https://launchpadcareers.app/tools";
const DESCRIPTION =
  "Free job search tools for first jobs and career changes. Build a resume and check its keywords against any job post. No sign-up.";

export const Route = createFileRoute("/tools/")({
  component: ToolsHub,
  head: () => ({
    meta: [
      { title: "Free Resume and Job Search Tools | Launchpad" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free Resume and Job Search Tools" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: "https://launchpadcareers.app/og/tools.png" },
      { name: "twitter:image", content: "https://launchpadcareers.app/og/tools.png" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
});

function ToolsHub() {
  return (
    <ToolsLayout>
      <section className="bg-stars bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 py-14 md:py-20 max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
            Free tools
          </p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05]">
            Free tools for your <em className="text-[var(--sun)]">job search</em>
          </h1>
          <p className="mt-4 text-lg text-cream/85 max-w-2xl leading-relaxed">
            Quick, free helpers for landing your first job or your next one. No sign-up needed.
          </p>
        </div>
      </section>
      <section className="container mx-auto px-6 max-w-5xl py-14">
        <ul className="grid gap-5 md:grid-cols-2">
          {FREE_TOOLS.map((t) => (
            <li key={t.to}>
              <Link
                to={t.to}
                className="group block h-full rounded-3xl border-[2.5px] border-ink bg-white p-6 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
              >
                <h2 className="font-serif text-2xl font-medium">{t.name}</h2>
                <p className="mt-2 text-ink/70">{t.blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 font-semibold group-hover:text-[var(--sun)]">
                  Try it free <ArrowRight className="size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
          <li className="rounded-3xl border-2 border-dashed border-ink/40 p-6 flex flex-col justify-center">
            <h2 className="font-serif text-2xl font-medium">Tailor your resume</h2>
            <p className="mt-2 text-ink/70">
              Paste a job post and get your resume rewritten for it with AI. 1 free a day.
            </p>
            <Link
              to="/tailor-resume"
              className="mt-4 inline-flex items-center gap-1.5 font-semibold hover:text-[var(--sun)]"
            >
              Tailor my resume <ArrowRight className="size-4" aria-hidden />
            </Link>
          </li>
        </ul>
      </section>
    </ToolsLayout>
  );
}
