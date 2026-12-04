import type { SVGProps } from "react";

/**
 * Launchpad brand mark: sun-orange tile with an ink offset shadow and a cream rocket.
 * Source files live in public/brand/logo/. Keep this in sync with logo-mark.svg.
 */
export function LogoMark({ size = 32, ...props }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" {...props}>
      <rect x="6" y="6" width="56" height="56" rx="14" fill="#0F0F0F" />
      <rect x="2" y="2" width="56" height="56" rx="14" fill="#FF4F2E" stroke="#0F0F0F" strokeWidth="3" />
      <g transform="translate(30 30) scale(0.94) translate(-32 -32)" stroke="#0F0F0F" strokeLinejoin="round">
        <path d="M28 48 L32 58 L36 48 Z" fill="#FFD96F" strokeWidth="2.5" />
        <path d="M21 33 L13 48 L22 46 Z M43 33 L51 48 L42 46 Z" fill="#FFD96F" strokeWidth="2.5" />
        <path d="M32 8 C42 16 43.5 30 41.5 48 L22.5 48 C20.5 30 22 16 32 8 Z" fill="#FFF5DC" strokeWidth="3" />
        <circle cx="32" cy="27" r="5.5" fill="#4DC3E8" strokeWidth="2.8" />
      </g>
    </svg>
  );
}

/** Mark + "Launchpad" wordmark. Text inherits colour, so it works on cream and on the dark sidebar. */
export function Logo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-serif font-semibold tracking-tight ${className}`}>
      <LogoMark size={size} />
      <span>Launchpad</span>
    </span>
  );
}
