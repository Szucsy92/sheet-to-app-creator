import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/telepites")({
  head: () => ({
    meta: [
      { title: "Telepítés telefonra – Sűrűség átszámító" },
      {
        name: "description",
        content:
          "Lépésről lépésre: az átszámító hozzáadása a kezdőképernyőhöz Androidon és iPhone-on, valamint APK/AAB fájl készítése.",
      },
      { property: "og:title", content: "Telepítés telefonra – Sűrűség átszámító" },
      {
        property: "og:description",
        content: "Kezdőképernyőre helyezés és APK/AAB letöltés lépései az átszámító alkalmazáshoz.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Telepites,
});

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
        {n}
      </span>
      <div>
        <p className="font-medium text-foreground">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      <ol className="mt-4 space-y-4">{children}</ol>
    </section>
  );
}

function Telepites() {
  return (
    <main className="min-h-screen bg-background px-4 py-8">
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

          <Section title="APK / AAB fájl készítése" subtitle="Ha telepítőfájlra van szükség (pl. céges kiosztás)">
            <Step n={1} title="Publikáld az appot">
              Így lesz egy nyilvános `.lovable.app` címe.
            </Step>
            <Step n={2} title="Nyisd meg a PWABuilder oldalt">
              <a
                href="https://www.pwabuilder.com"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                pwabuilder.com
              </a>{" "}
              – illeszd be az app címét, majd indítsd az elemzést.
            </Step>
            <Step n={3} title="Android csomag generálása">
              Válaszd az „Android” lehetőséget, majd a „Generate Package” gombot.
            </Step>
            <Step n={4} title="Letöltés és telepítés">
              A ZIP-ben ott az aláírt APK (közvetlen telepítéshez) és az AAB (Play Áruházhoz). APK
              telepítéséhez a telefonon engedélyezni kell az ismeretlen forrásból való telepítést.
            </Step>
          </Section>
        </div>
      </div>
    </main>
  );
}
