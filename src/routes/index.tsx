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

const PRODUCTS = [
  { id: "benzin", name: "Benzin", density: "0.755", range: "kb. 0,72–0,78" },
  { id: "gazolaj", name: "Gázolaj", density: "0.835", range: "kb. 0,80–0,86" },
  { id: "petroleum", name: "Petróleum / Jet", density: "0.795", range: "kb. 0,77–0,84" },
  { id: "futoolaj", name: "Fűtőolaj", density: "0.930", range: "kb. 0,88–0,99" },
  { id: "egyeb", name: "Egyéb", density: "", range: "0,69–1,00" },
] as const;

function Index() {
  const [product, setProduct] = useState<string>("benzin");
  const [density, setDensity] = useState("0.817");
  const [volume, setVolume] = useState("355");
  const [temp, setTemp] = useState("24");

  const active = PRODUCTS.find((p) => p.id === product)!;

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

        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <span className="block text-sm text-muted-foreground">Termék / mérhető anyag</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRODUCTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProduct(p.id);
                  if (p.density) setDensity(p.density);
                }}
                className={
                  "rounded-full border px-3 py-1.5 text-sm transition-colors " +
                  (p.id === product
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-foreground hover:border-primary/50")
                }
              >
                {p.name}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Tipikus sűrűség: {active.range} kg/dm³ — a számítás minden kőolajterméknél
            ugyanazt a táblázatot használja, a mért sűrűség sávja alapján.
          </p>
        </div>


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
