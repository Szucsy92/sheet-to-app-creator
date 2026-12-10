// ============================================================================
// __root.tsx – Gyökér elrendezés (minden oldal kerete)
// ----------------------------------------------------------------------------
// Részek: 404-es oldal · hibaoldal · fejléc-metaadatok · HTML váz (RootShell)
//         · RootComponent (service worker, React Query, frissítés-ablak).
// ============================================================================
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { registerServiceWorker } from "../lib/register-sw";
import { AmbientParticles } from "../components/AmbientParticles";
import { UpdateDialog } from "../components/UpdateDialog";

// --- 404: nem létező oldal ---------------------------------------------------
function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Az oldal nem található</h2>
        <p className="mt-2 text-sm text-muted-foreground">A keresett oldal nem létezik vagy áthelyezték.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Vissza a főoldalra
          </Link>
        </div>
      </div>
    </div>
  );
}

// --- Hibaoldal: váratlan hiba megjelenítés közben ---------------------------------
function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Az oldal nem töltődött be
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Váratlan hiba történt. Próbáld újra, vagy térj vissza a főoldalra.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Újra
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Főoldal
          </a>
        </div>
      </div>
    </div>
  );
}

// --- Útvonal: fejléc-metaadatok, ikonok, manifest ----------------------------------
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Sűrűség és térfogat átszámító" },
      { name: "description", content: "Sűrűség és térfogat korrigálása 15 °C-ra, MSZ 3259 alapján." },
      { name: "author", content: "MSZ 3259 kalkulátor" },
      { property: "og:title", content: "Sűrűség és térfogat átszámító" },
      { property: "og:description", content: "Kőolajtermékek sűrűségének és térfogatának átszámítása 15 °C-ra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#1a1024" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// --- HTML váz: háttérrészecskék + oldal + szkriptek ---------------------------------
function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="hu">
      <head>
        <HeadContent />
      </head>
      <body>
        <AmbientParticles />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// --- Gyökér komponens: service worker, React Query, frissítés-ablak ----------------
function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <UpdateDialog />
    </QueryClientProvider>
  );
}
