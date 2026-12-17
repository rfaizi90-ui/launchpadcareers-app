import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mail } from "lucide-react";
import { ToolsLayout } from "@/components/tools/ToolsLayout";
import { SUPPORT_EMAIL } from "@/components/SiteFooter";

const PAGE_URL = "https://launchpadcareers.app/careers";

export const Route = createFileRoute("/careers")({
  component: CareersPage,
  head: () => ({
    meta: [
      { title: "Careers at Launchpad" },
      {
        name: "description",
        content: "There are no open roles at Launchpad right now. Check back later or say hello.",
      },
      { property: "og:title", content: "Careers at Launchpad" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
});

function CareersPage() {
  return (
    <ToolsLayout>
      <section className="bg-stars bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 py-16 md:py-24 max-w-3xl text-center">
          <img
            src="/brand/mascot/astro-thinking.svg"
            alt=""
            width="200"
            height="200"
            className="mx-auto w-[160px] h-auto animate-bob"
          />
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
            Careers
          </p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05]">
            No open roles <em className="text-[var(--sun)]">right now</em>
          </h1>
          <p className="mt-5 text-lg text-cream/85 max-w-xl mx-auto leading-relaxed">
            We're not hiring at the moment. When that changes, the roles will be listed here.
          </p>
        </div>
      </section>
      <section className="container mx-auto px-6 max-w-3xl py-16 text-center">
        <p className="text-ink/75">
          Want to say hello anyway? Email us at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-4 hover:text-[var(--sun)]"
          >
            <Mail className="size-4" aria-hidden /> {SUPPORT_EMAIL}
          </a>
        </p>
        <p className="mt-8">
          <Link
            to="/tools/resume-keyword-checker"
            className="inline-flex items-center gap-1.5 font-semibold hover:text-[var(--sun)]"
          >
            Job hunting yourself? Try our free keyword checker{" "}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </p>
      </section>
    </ToolsLayout>
  );
}
