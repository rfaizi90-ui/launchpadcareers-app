import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mail } from "lucide-react";
import { sunButton, ToolsLayout } from "@/components/tools/ToolsLayout";
import { SUPPORT_EMAIL } from "@/components/SiteFooter";

const PAGE_URL = "https://launchpadcareers.app/about";
const DESCRIPTION =
  "Launchpad helps early-career job seekers and career changers find roles that fit and tailor their resume to each one, using only their real experience.";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About Launchpad | Job search tools for first jobs and career changes" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "About Launchpad" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
});

const WHAT_WE_DO: { img: string; title: string; body: string }[] = [
  {
    img: "/brand/spot/search.svg",
    title: "Find roles that fit",
    body: "Search fresh job listings and save the ones you like, all in one place.",
  },
  {
    img: "/brand/spot/resume.svg",
    title: "Tailor every resume",
    body: "Paste a job post and get your resume reworded in that job's language in about a minute.",
  },
  {
    img: "/brand/spot/chat-bubble.svg",
    title: "Answer in your own voice",
    body: "Draft answers to application questions that sound like you, not a template.",
  },
];

const PRINCIPLES: { title: string; body: string }[] = [
  {
    title: "Your real experience, nothing invented",
    body: "Our AI rewords what you've actually done to match the job. It doesn't make up jobs, degrees or numbers, and you always have the final say.",
  },
  {
    title: "Free to start, honest about the rest",
    body: "The free plan never asks for a card and includes 3 tailored resumes a month. Premium is $19 a month, and we say exactly what it adds.",
  },
  {
    title: "Built for people starting out",
    body: "First jobs, internships, career switches. We write our tools and guides for people who don't have a long resume yet.",
  },
];

function AboutPage() {
  return (
    <ToolsLayout>
      <section className="bg-stars relative overflow-hidden bg-[var(--deep-space)] text-cream border-b-2 border-ink">
        <div className="container mx-auto px-6 py-14 md:py-20 grid md:grid-cols-[1.3fr_1fr] gap-10 items-center max-w-6xl">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--butter)]">
              About us
            </p>
            <h1 className="mt-4 font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05]">
              Getting your first foot in the door <em className="text-[var(--sun)]">shouldn't</em>{" "}
              be this hard
            </h1>
            <p className="mt-5 text-lg text-cream/85 max-w-xl leading-relaxed">
              Launchpad is a job search toolkit for people early in their careers and people
              changing careers. We help you find roles that fit and show each employer why you're a
              match.
            </p>
          </div>
          <img
            src="/brand/mascot/astro-laptop.svg"
            alt="Astro, the Launchpad mascot, working on a laptop"
            width="320"
            height="320"
            className="mx-auto w-[240px] md:w-[300px] h-auto animate-bob"
          />
        </div>
      </section>

      <section className="container mx-auto px-6 max-w-3xl py-16 space-y-5 text-lg text-ink/85 leading-relaxed">
        <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-ink">
          Why we built Launchpad
        </h2>
        <p>
          Applying for jobs early in your career is a numbers game, and it's exhausting. Every
          posting wants its own version of your resume. Hiring software screens for keywords you
          didn't know to use. And the advice out there is mostly written for people who already have
          ten years of experience.
        </p>
        <p>
          We think the people with the least experience deserve the best tools, not the worst. So we
          built Launchpad to do the tedious parts with you: finding roles worth applying to,
          matching your resume to each one, and helping you answer the questions in your own words.
        </p>
      </section>

      <section className="border-y-2 border-ink bg-white">
        <div className="container mx-auto px-6 max-w-6xl py-16">
          <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">What we do</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {WHAT_WE_DO.map((item) => (
              <li
                key={item.title}
                className="rounded-3xl border-[2.5px] border-ink bg-cream p-6 shadow-[var(--shadow-card)]"
              >
                <img src={item.img} alt="" width="72" height="72" className="h-16 w-auto" />
                <h3 className="mt-4 font-semibold text-xl">{item.title}</h3>
                <p className="mt-2 text-ink/70">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mx-auto px-6 max-w-6xl py-16">
        <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">How we work</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="rounded-2xl border-2 border-ink bg-[var(--butter)]/50 p-6">
              <h3 className="font-semibold text-lg">{p.title}</h3>
              <p className="mt-2 text-ink/75 leading-relaxed">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container mx-auto px-6 max-w-6xl pb-16">
        <div className="rounded-3xl border-[2.5px] border-ink bg-[var(--mint)]/40 p-8 md:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center shadow-[var(--shadow-card)]">
          <div>
            <h2 className="font-serif text-3xl font-medium tracking-tight">Get in touch</h2>
            <p className="mt-2 text-ink/75 max-w-xl">
              Questions, feedback or a problem with your account? Email us and we'll get back to
              you.
            </p>
          </div>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-white px-5 py-3 font-semibold shadow-[var(--shadow-card-sm)] hover:bg-cream transition-colors"
          >
            <Mail className="size-4" aria-hidden /> {SUPPORT_EMAIL}
          </a>
        </div>
      </section>

      <section className="bg-stars bg-[var(--deep-space)] text-cream text-center px-6 py-16 md:py-20 border-t-2 border-ink">
        <h2 className="font-serif text-3xl md:text-5xl font-medium tracking-tight">
          Ready for <em className="text-[var(--butter)]">liftoff</em>?
        </h2>
        <p className="mt-3 text-cream/85 max-w-md mx-auto">
          Build your resume and tailor it to your next job. Free to start.
        </p>
        <Link to="/resume-builder" className={`${sunButton} mt-7`}>
          Open the resume builder <ArrowRight className="size-4" aria-hidden />
        </Link>
      </section>
    </ToolsLayout>
  );
}
