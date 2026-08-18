import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { calculate } from "@/lib/density";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sűrűség és térfogat átszámító 15 °C-ra" },
      {
        name: "description",
        content:
          "MSZ 3259 szerinti átszámító: mért sűrűségből, térfogatból és hőfokból 15 °C-ra korrigált sűrűség és térfogat.",
      },
      { property: "og:title", content: "Sűrűség és térfogat átszámító 15 °C-ra" },
      {
        property: "og:description",
        content: "Kőolajtermékek sűrűségének és térfogatának korrigálása 15 °C-ra, MSZ 3259 alapján.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Field({
  label,
  value,
  onChange,
  suffix,
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix: string;
  step: string;
}) {
  return (
    <label className="block rounded-2xl border border-border bg-card p-4">
      <span className="block whitespace-pre-line text-sm leading-snug text-muted-foreground">{label}</span>
      <div className="mt-2 flex items-baseline gap-2">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-3xl font-semibold text-foreground outline-none placeholder:text-muted-foreground/50"
          placeholder="0"
        />
        <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span>
      </div>
    </label>
  );
}

function ResultCard({
  label,
  value,
  suffix,
}: {
  label: string;
  value: string;
  suffix: string;
}) {
  return (
    <div className="rounded-2xl border border-primary/40 bg-secondary p-4">
      <span className="block whitespace-pre-line text-sm leading-snug text-muted-foreground">{label}</span>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold text-primary">{value}</span>
        <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span>
      </div>
    </div>
  );
}

function Index() {
  const [density, setDensity] = useState("0.817");
  const [volume, setVolume] = useState("355");
  const [temp, setTemp] = useState("24");

  const result = useMemo(() => {
    const d = Number.parseFloat(density);
    const v = Number.parseFloat(volume);
    const t = Number.parseFloat(temp);
    if ([d, v, t].some((n) => !Number.isFinite(n))) {
      return { ok: false as const, message: "Érvénytelen" };
    }
    return calculate(d, v, t);
  }, [density, volume, temp]);

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-xl font-bold text-foreground">
          15 °C-ra korrigált sűrűség és térfogat
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          MSZ 3259 szerinti táblázat alapján (kőolajtermékek)
        </p>

        <div className="mt-6 space-y-3">
          <Field
            label={"adja meg a mért\nsűrűség értéket\nkg/dm3-ben"}
            value={density}
            onChange={setDensity}
            suffix="kg/dm³"
            step="0.0001"
          />
          <Field
            label={"adja meg a mért\ntérfogatot\ndm3-ben"}
            value={volume}
            onChange={setVolume}
            suffix="dm³"
            step="0.1"
          />
          <Field
            label={"adja meg a mérési\nhőfokot\n°C-ban"}
            value={temp}
            onChange={setTemp}
            suffix="°C"
            step="0.1"
          />
        </div>

        <div className="mt-6 space-y-3">
          <ResultCard
            label={"15 °C-ra korrigált\nsűrűség érték\nkg/dm3-ben"}
            value={result.ok ? result.density.toFixed(4) : result.message}
            suffix={result.ok ? "kg/dm³" : ""}
          />
          <ResultCard
            label={"15 °C-ra korrigált\ntérfogat\ndm3-ben"}
            value={result.ok ? String(result.volume) : result.message}
            suffix={result.ok ? "dm³" : ""}
          />
        </div>

        {!result.ok && (
          <p className="mt-4 text-center text-sm text-destructive">
            A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie.
          </p>
        )}

        <Link
          to="/telepites"
          className="mt-8 block rounded-2xl border border-border bg-card p-4 text-center text-sm text-primary hover:bg-secondary"
        >
          Telepítés telefonra (kezdőképernyő / APK) →
        </Link>
      </div>

    </main>
  );
}
