// ============================================================================
// telepites.tsx – Telepítési útmutató (útvonal: /telepites)
// ----------------------------------------------------------------------------
// Csak a webes változatban érhető el (a natív appban a link nem látszik).
// ============================================================================
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

// --- Útvonal és metaadatok ----------------------------------------------------------
export const Route = createFileRoute("/telepites")({
  head: () => ({
    meta: [
      { title: "Telepítés telefonra – Sűrűség átszámító" },
      {
        name: "description",
        content:
          "Lépésről lépésre: az átszámító hozzáadása a kezdőképernyőhöz Androidon és iPhone-on, valamint az Android APK telepítése.",
      },
      { property: "og:title", content: "Telepítés telefonra – Sűrűség átszámító" },
      {
        property: "og:description",
        content: "Kezdőképernyőre helyezés és az Android APK telepítésének lépései.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Telepites,
});

// --- Egy lépés (sorszám, cím, leírás) -------------------------------------------------
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
        {n}
      </span>
      <div>
        <p className="font-medium text-foreground">{title}</p>
        <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}

// --- Egy telepítési mód lépései ------------------------------------------------------
function Section({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      <ol className="mt-4 space-y-4">{children}</ol>
    </section>
  );
}

// --- Az oldal -------------------------------------------------------------------------
function Telepites() {
  return (
    <main className="safe-top min-h-screen bg-background px-4 pb-8">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="text-sm text-primary hover:underline">
          ← Vissza az átszámítóhoz
        </Link>

        <h1 className="mt-4 text-xl font-bold text-foreground">Telepítés telefonra</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Telepítés után az app internet nélkül is működik, ikonról indul.
        </p>

        <div className="mt-6 space-y-4">
          <Section title="Android – kezdőképernyőre" subtitle="Chrome böngészővel, kb. 30 másodperc">
            <Step n={1} title="Nyisd meg az appot Chrome-ban">
              A közzétett (published) linket használd, ne az előnézetit.
            </Step>
            <Step n={2} title="Menü megnyitása">
              Jobb felül a három pont ikon.
            </Step>
            <Step n={3} title="„Alkalmazás telepítése” vagy „Hozzáadás a kezdőképernyőhöz”">
              Erősítsd meg a felugró ablakban.
            </Step>
            <Step n={4} title="Kész">
              Az ikon megjelenik a kezdőképernyőn, és teljes képernyőn, offline is indul.
            </Step>
          </Section>

          <Section title="iPhone / iPad – kezdőképernyőre" subtitle="Safari böngésző szükséges">
            <Step n={1} title="Nyisd meg az appot Safariban">
              Chrome-ban iOS-en nem érhető el a telepítés.
            </Step>
            <Step n={2} title="Megosztás ikon">
              Alul középen a felfelé mutató nyíl.
            </Step>
            <Step n={3} title="„Hozzáadás a Főképernyőhöz”">
              Görgess le a listában, majd koppints a „Hozzáadás” gombra.
            </Step>
          </Section>

          <Section title="Android – telepíthető app (APK)" subtitle="Ajánlott: offline működik, magától frissül">
            <Step n={1} title="Nyisd meg a tároló Releases oldalát">
              A GitHub tároló jobb oldalán a „Releases” résznél a legfrissebb kiadás (pl. „Sűrűség 15 °C 1.0.0”).
            </Step>
            <Step n={2} title="Töltsd le az APK-t">
              A kiadás alján a <b>suruseg-15c-v….apk</b> fájl, a névben a verziószámmal (pl. suruseg-15c-v1.0.0.apk).
            </Step>
            <Step n={3} title="Telepítés">
              Nyisd meg a letöltött fájlt. Ha a telefon kéri, engedélyezd a telepítést ebből a forrásból.
            </Step>
            <Step n={4} title="Frissítés">
              Új kiadásnál az app maga szól, és egy gombnyomással frissít.
            </Step>
          </Section>
        </div>
      </div>
    </main>
  );
}
