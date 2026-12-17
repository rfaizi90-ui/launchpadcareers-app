import { Link } from "@tanstack/react-router";
import { Logo, LogoMark } from "@/components/Logo";

const navLink =
  "transition-colors hover:text-[var(--sun)] focus-visible:outline-none focus-visible:underline underline-offset-4";

/**
 * The header on every public page. "Get started" opens the tailor flow, which is
 * the way into creating an account.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 bg-[var(--deep-space)]/95 backdrop-blur text-cream border-b-2 border-ink">
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" aria-label="Launchpad home" className="text-xl shrink-0">
          <span className="hidden sm:inline">
            <Logo size={34} />
          </span>
          <span className="sm:hidden">
            <LogoMark size={34} />
          </span>
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium">
          <Link to="/tailor-resume" className={`${navLink} hidden md:inline`}>
            Tailor Resume
          </Link>
          <Link to="/pricing" className={navLink}>
            Pricing
          </Link>
          <Link to="/login" className={`${navLink} whitespace-nowrap`}>
            Sign in
          </Link>
          <Link
            to="/tailor-resume"
            className="pop-btn rounded-lg border-2 border-ink bg-[var(--sun)] px-3 sm:px-4 py-2 font-semibold text-ink shadow-[var(--shadow-card-sm)] whitespace-nowrap"
          >
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}
