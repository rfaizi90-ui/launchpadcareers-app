import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

/** Support inbox shown in the footer, on /about and on /careers. */
export const SUPPORT_EMAIL = "info@launchpadcareers.app";

const link =
  "text-ink/70 transition-colors hover:text-[var(--sun)] focus-visible:outline-none focus-visible:underline underline-offset-4";

/** The footer on every public page. */
export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink bg-cream text-ink">
      <div className="container mx-auto px-6 py-12 grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link to="/" aria-label="Launchpad home" className="inline-block text-xl">
            <Logo size={30} />
          </Link>
          <p className="mt-3 max-w-xs text-sm text-ink/70 leading-relaxed">
            Find roles that fit, tailor your resume to each one, and apply with confidence.
          </p>
        </div>
        <nav aria-label="Product">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
            Product
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/tools/resume-keyword-checker" className={link}>
                Keyword Checker
              </Link>
            </li>
            <li>
              <Link to="/resume-builder" className={link}>
                Resume Builder
              </Link>
            </li>
            <li>
              <Link to="/tailor-resume" className={link}>
                Tailor Resume
              </Link>
            </li>
            <li>
              <Link to="/pricing" className={link}>
                Pricing
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Company">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
            Company
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/about" className={link}>
                About Us
              </Link>
            </li>
            <li>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>
                Customer Support
              </a>
            </li>
            <li>
              <Link to="/careers" className={link}>
                Careers
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink/15">
        <p className="container mx-auto px-6 py-5 text-xs text-ink/50">
          © {new Date().getFullYear()} Launchpad
        </p>
      </div>
    </footer>
  );
}
