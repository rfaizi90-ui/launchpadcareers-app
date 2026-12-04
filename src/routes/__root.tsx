import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsBridge } from "@/components/AnalyticsBridge";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  const isChunkError =
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\d]+ failed/i
      .test((error as Error)?.message || "");

  // Auto-recover from stale chunk hashes after a redeploy
  useEffect(() => {
    if (!isChunkError) return;
    const url = new URL(window.location.href);
    const reloadCount = Number(url.searchParams.get("_r") || 0);
    if (reloadCount >= 2) return;
    url.searchParams.set("_r", String(reloadCount + 1));
    window.location.replace(url.toString());
  }, [isChunkError]);

  if (isChunkError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <p className="text-sm text-muted-foreground">Updating to the latest version…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google-site-verification", content: "XLOPhvytNt5gFR8-4uFKDa5m2VGjO0aVeAZNaVdpjSw" },
      { title: "Launchpad - Your Career, Accelerated" },
      { name: "description", content: "Discover jobs, upgrade your resume, and answer application questions with ease." },
      { property: "og:title", content: "Launchpad - Your Career, Accelerated" },
      { property: "og:description", content: "Discover jobs, upgrade your resume, and answer application questions with ease." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Launchpad" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Launchpad - Your Career, Accelerated" },
      { name: "twitter:description", content: "Discover jobs, upgrade your resume, and answer application questions with ease." },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "theme-color", content: "#FF4F2E" },
      { property: "og:image", content: "https://launchpadcareers.app/og-image.png" },
      { name: "twitter:image", content: "https://launchpadcareers.app/og-image.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://launchpadcareers.app/#organization",
              name: "Launchpad",
              url: "https://launchpadcareers.app",
              logo: "https://launchpadcareers.app/favicon.png",
            },
            {
              "@type": "WebSite",
              "@id": "https://launchpadcareers.app/#website",
              url: "https://launchpadcareers.app",
              name: "Launchpad",
              description: "Discover jobs, upgrade your resume, and answer application questions with ease.",
              publisher: { "@id": "https://launchpadcareers.app/#organization" },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // Recover from stale chunk hashes after the dev/edge server redeploys.
  if (typeof window !== "undefined" && !(window as any).__chunkReloadInstalled) {
    (window as any).__chunkReloadInstalled = true;

    const CHUNK_ERR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\d]+ failed/i;
    const isChunkError = (msg: unknown) =>
      typeof msg === "string" && CHUNK_ERR.test(msg);

    const reloadForStaleChunk = () => {
      const url = new URL(window.location.href);
      const reloadCount = Number(url.searchParams.get("_r") || 0);
      // Hard guard against infinite reload loops if the deploy itself is broken
      if (reloadCount >= 2) {
        console.error("[chunk-reload] Giving up after 2 reload attempts");
        return;
      }
      url.searchParams.set("_r", String(reloadCount + 1));
      window.location.replace(url.toString());
    };

    window.addEventListener("error", (e) => {
      if (isChunkError(e?.message) || (e?.error && isChunkError(String(e.error.message)))) {
        e.preventDefault();
        reloadForStaleChunk();
      }
    });

    window.addEventListener("unhandledrejection", (e) => {
      const reason = e?.reason;
      const msg = (reason && (reason.message || String(reason))) || "";
      if (isChunkError(msg)) {
        e.preventDefault();
        reloadForStaleChunk();
      }
    });

    // Clear the reload counter once we successfully render
    if (new URL(window.location.href).searchParams.has("_r")) {
      setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete("_r");
        window.history.replaceState({}, "", url.toString());
      }, 5000);
    }
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AnalyticsBridge />
      <Outlet />
      <Toaster position="top-right" theme="light" />
    </QueryClientProvider>
  );
}
