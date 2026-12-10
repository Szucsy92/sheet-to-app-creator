// ============================================================================
// index.tsx – A főképernyő (útvonal: /)
// ----------------------------------------------------------------------------
// Részek:
//   1. Útvonal és oldal-metaadatok
//   2. Kis megjelenítő elemek (Delta, Field, ResultCard, MiniField, Stat)
//   3. Állandók és adattípusok (termékek, mentési kulcsok, előzmények)
//   4. Index komponens
//      4.1 Állapotok  4.2 Tartály nézet nyitás/zárás  4.3 Mentés/betöltés
//      4.4 Számítás (fő számoló + tartály)  4.5 Teljes képernyős Tartály nézet
//      4.6 A tábla blokkjai  4.7 Megjelenítés
// A blokkok áthúzhatók (SortableBoard), a Termék és az Előzmények lenyíló
// fül (TabPanel), a Tartály teljes képernyős nézetet nyit.
// ============================================================================
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TabPanel } from "@/components/TabPanel";
import { SortableBoard, useBlockOrder } from "@/components/SortableBoard";
import { calculate } from "@/lib/density";
import { DEFAULT_TANK_ID, SITES, TANKS, getTank, tankShortName, tankVolume, tanksOfSite } from "@/lib/tank";
import { Button } from "@/components/ui/button";
import { APP_VERSION } from "@/lib/version";

// ---------------------------------------------------------------------------
// 1. Útvonal és oldal-metaadatok
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// 2. Kis megjelenítő elemek
// ---------------------------------------------------------------------------

/** Eltérés kijelzése zárójelben (+ zöld, − piros), pl. a 15 °C-hoz képest. */
function Delta({ value }: { value: string }) {
  const positive = value.trim().startsWith("+");
  return (
    <span
      className={
        "block text-right text-[12px] font-semibold leading-none " +
        (positive ? "text-emerald-400/70" : "text-red-400/70")
      }
    >
      ({value})
    </span>
  );
}

/** Beviteli kártya a főképernyőn (sűrűség, térfogat, hőfok). */
function Field({
  label,
  value,
  onChange,
  suffix,
  step,
  delta,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix: string;
  step: string;
  delta?: string;
}) {
  return (
    <label className="board-card flex items-center justify-between gap-3 rounded-xl border glass neon-violet-focus transition-shadow px-3.5 py-2.5">
      <span className="board-label whitespace-pre-line text-[13px] leading-tight text-muted-foreground">
        {label}
      </span>
      <span className="board-value flex flex-col items-end">
        <span className="flex items-baseline gap-1">
          <input
            type="number"
            inputMode="decimal"
            step={step}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-28 bg-transparent text-right text-[27px] font-semibold text-foreground outline-none placeholder:text-muted-foreground/50"
            placeholder="0"
          />
          <span className="shrink-0 text-xs text-muted-foreground">{suffix}</span>
        </span>
        {delta && <Delta value={delta} />}
      </span>
    </label>
  );
}

/** Eredménykártya (15 °C-ra korrigált sűrűség / térfogat). */
function ResultCard({
  label,
  value,
  suffix,
  delta,
}: {
  label: string;
  value: string;
  suffix: string;
  delta?: string;
}) {
  return (
    <div className="board-card flex items-center justify-between gap-3 rounded-xl border glass neon-orange px-3.5 py-2.5">
      <span className="board-label whitespace-pre-line text-[13px] leading-tight text-muted-foreground">
        {label}
      </span>
      <span className="board-value flex flex-col items-end">
        <span className="flex items-baseline gap-1">
          <span className="text-[27px] font-bold text-primary neon-text">{value}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{suffix}</span>
        </span>
        {delta && <Delta value={delta} />}
      </span>
    </div>
  );
}

/** Előjeles szöveg: +1.5 / -0.3 */
function signed(n: number, digits: number) {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

// ---------------------------------------------------------------------------
// 3. Állandók és adattípusok
// ---------------------------------------------------------------------------

/** Termékek tipikus sűrűséggel (a választáskor a sűrűség mező erre áll). */
const PRODUCTS = [
  { id: "benzin", name: "Benzin", density: "0.755", range: "kb. 0,72–0,78" },
  { id: "gazolaj", name: "Gázolaj", density: "0.835", range: "kb. 0,80–0,86" },
  { id: "petroleum", name: "Petróleum / Jet", density: "0.795", range: "kb. 0,77–0,84" },
  { id: "futoolaj", name: "Fűtőolaj", density: "0.930", range: "kb. 0,88–0,99" },
  { id: "egyeb", name: "Egyéb", density: "", range: "0,69–1,00" },
] as const;

/** localStorage kulcsok: utolsó értékek, fő előzmények, tartályonkénti előzmények. */
const STORAGE_KEY = "suruseg-atszamito-last";
const HISTORY_KEY = "suruseg-atszamito-history";
const TANK_HISTORY_KEY = "suruseg-atszamito-tank-history";

/** Fő számoló mentett mérése. */
type HistoryItem = {
  id: string;
  at: string;
  product: string;
  density: string;
  volume: string;
  temp: string;
  cDensity: number;
  cVolume: number;
};

/** A lenyíló fülek azonosítói (egyszerre csak egy lehet nyitva). */
type Tab = "product" | "history";

/** Tartály nézetben mentett mérés (tartályonként). */
type TankHistoryItem = {
  id: string;
  at: string;
  tankId: string;
  cm: string;
  density: string;
  temp: string;
  volume: number; // táblázat szerinti térfogat (dm³)
  cDensity: number;
  cVolume: number;
};

/** Egyedi azonosító a mentésekhez (azonos ezredmásodpercben is különbözik). */
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Mentett lista betöltése; sérült vagy idegen adat esetén a hibás elemek kimaradnak. */
function loadList<T>(key: string, valid: (x: Record<string, unknown>) => boolean): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((x): x is T => typeof x === "object" && x !== null && valid(x as Record<string, unknown>));
  } catch {
    return [];
  }
}
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const validHistory = (x: Record<string, unknown>) => typeof x["id"] === "string" && typeof x["at"] === "string" && isNum(x["cDensity"]) && isNum(x["cVolume"]);
const validTankHistory = (x: Record<string, unknown>) => validHistory(x) && typeof x["tankId"] === "string" && isNum(x["volume"]);

/** Dátum rövid magyar formában: 26. 12. 10. 09:41 */
const fmtDate = (at: string) =>
  new Date(at).toLocaleString("hu-HU", { year: "2-digit", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Kompakt beviteli mező a tartály képernyőn. */
function MiniField({
  label,
  value,
  onChange,
  suffix,
  step,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix: string;
  step: string;
  hint?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col rounded-xl border glass neon-violet-focus px-2.5 py-1.5">
      <span className="truncate text-[11px] leading-tight text-muted-foreground">{label}</span>
      <span className="flex items-baseline justify-end gap-1">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent text-right text-[22px] font-semibold text-foreground outline-none placeholder:text-muted-foreground/50"
          placeholder="0"
        />
        <span className="shrink-0 text-[11px] text-muted-foreground">{suffix}</span>
      </span>
      {hint && <span className="truncate text-right text-[10px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** Kis eredménydoboz a Tartály nézetben. */
function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={"min-w-0 rounded-xl border px-2 py-1.5 " + (accent ? "glass neon-orange" : "glass")}>
      <span className="block truncate text-[10px] leading-tight text-muted-foreground">{label}</span>
      <span className={"block truncate text-[16px] font-bold " + (accent ? "text-primary neon-text" : "text-foreground")}>{value}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Index komponens
// ---------------------------------------------------------------------------
function Index() {
  // --- 4.1 Állapotok ---------------------------------------------------------
  // egyszerre csak egy fül lehet nyitva
  const [openTab, setOpenTab] = useState<Tab | null>(null);
  const tabProps = (tab: Tab) => ({
    open: openTab === tab,
    onOpenChange: (o: boolean) => setOpenTab((cur) => (o ? tab : cur === tab ? null : cur)),
  });
  const { order, hidden, saveOrder, hide, resetOrder } = useBlockOrder();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [product, setProduct] = useState<string>("benzin");
  const [density, setDensity] = useState("0.817");
  const [volume, setVolume] = useState("355");
  const [temp, setTemp] = useState("24");
  // tartályonként külön jegyzett szint (cm); a kiválasztott tartály és telephelyenként az utoljára használt tartály is mentődik
  const [tankCms, setTankCms] = useState<Record<string, string>>({});
  const [tankId, setTankId] = useState(DEFAULT_TANK_ID);
  const [siteTank, setSiteTank] = useState<Record<string, string>>({});
  const [tankListOpen, setTankListOpen] = useState(false);
  const [tankScreen, setTankScreen] = useState(false);
  const [tankHistory, setTankHistory] = useState<TankHistoryItem[]>([]);
  // „Mentve ✓” visszajelzés a mentés gombokon (main = fő számoló, tank = tartály nézet)
  const [saved, setSaved] = useState<"main" | "tank" | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flashSaved = (which: "main" | "tank") => {
    setSaved(which);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(null), 1500);
  };
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const stored = useRef(false);

  // --- 4.2 Tartály nézet nyitása/zárása --------------------------------------

  // teljes képernyős tartály nézet; a telefon „vissza” gombja is bezárja
  const openTankScreen = () => {
    setOpenTab(null);
    setTankListOpen(false);
    setTankScreen(true);
    try {
      window.history.pushState({ ...(window.history.state as object | null), tankScreen: true }, "");
    } catch {
      /* ignore */
    }
  };
  const closeTankScreen = () => {
    if ((window.history.state as { tankScreen?: boolean } | null)?.tankScreen) window.history.back();
    else setTankScreen(false);
  };
  // újratöltés után, ha a böngésző-előzmény szerint a Tartály nézet volt nyitva, újra megnyílik
  useEffect(() => {
    if ((window.history.state as { tankScreen?: boolean } | null)?.tankScreen) setTankScreen(true);
  }, []);
  useEffect(() => {
    if (!tankScreen) return;
    const onPop = () => setTankScreen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTankScreen();
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("keydown", onKey);
    // a háttér ne görgessen a teljes képernyős nézet alatt
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [tankScreen]);

  // --- 4.3 Mentés és betöltés (localStorage) ---------------------------------
  // tartályonkénti előzmények
  useEffect(() => {
    setTankHistory(loadList<TankHistoryItem>(TANK_HISTORY_KEY, validTankHistory));
  }, []);
  const persistTankHistory = (items: TankHistoryItem[]) => {
    setTankHistory(items);
    try {
      localStorage.setItem(TANK_HISTORY_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  };

  // utolsó mért értékek visszatöltése
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw) as {
        product?: string;
        density?: string;
        volume?: string;
        temp?: string;
        tankCm?: string; // régi, tartályonként nem külön mentett formátum
        tankCms?: Record<string, string>;
        tankId?: string;
        siteTank?: Record<string, string>;
      };
      if (s.product) setProduct(s.product);
      if (s.density) setDensity(s.density);
      if (s.volume) setVolume(s.volume);
      if (s.temp) setTemp(s.temp);
      const id = s.tankId ? getTank(s.tankId).id : DEFAULT_TANK_ID;
      const cms: Record<string, string> = {};
      for (const t of TANKS) {
        const v = s.tankCms?.[t.id];
        if (typeof v === "string" && v !== "") cms[t.id] = v;
      }
      if (s.tankCm && !cms[id]) cms[id] = s.tankCm;
      const sites: Record<string, string> = {};
      for (const site of SITES) {
        const v = s.siteTank?.[site];
        if (typeof v === "string" && getTank(v).id === v && getTank(v).site === site) sites[site] = v;
      }
      sites[getTank(id).site] = id;
      setTankCms(cms);
      setSiteTank(sites);
      setTankId(id);
    } catch {
      /* ignore */
    } finally {
      stored.current = true;
    }
  }, []);

  useEffect(() => {
    if (!stored.current) return; // betöltés előtt ne írjuk felül a mentést az alapértékekkel
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ product, density, volume, temp, tankCms, tankId, siteTank }),
      );
    } catch {
      /* ignore */
    }
  }, [product, density, volume, temp, tankCms, tankId, siteTank]);

  // előzmények betöltése
  useEffect(() => {
    setHistory(loadList<HistoryItem>(HISTORY_KEY, validHistory));
  }, []);

  const persistHistory = (items: HistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  };

  // --- 4.4 Számítás -----------------------------------------------------------
  const active = PRODUCTS.find((p) => p.id === product) ?? PRODUCTS[0];

  // fő számoló: mért sűrűség, térfogat, hőfok -> 15 °C-os sűrűség és térfogat
  const missing = [density, volume, temp].some((x) => !Number.isFinite(Number.parseFloat(x)));
  const result = useMemo(() => {
    if (missing) return { ok: false as const, message: "—" };
    return calculate(Number.parseFloat(density), Number.parseFloat(volume), Number.parseFloat(temp));
  }, [missing, density, volume, temp]);

  // tartály: szint (cm, a mérőcső tetejétől) -> térfogat a táblázatból -> 15 °C-ra átszámítva
  const activeTank = getTank(tankId);
  const tankCm = tankCms[tankId] ?? "";
  const setTankCm = (v: string) => setTankCms((m) => ({ ...m, [tankId]: v }));
  const siteTanks = tanksOfSite(activeTank.site);
  const activeProductName = activeTank.product ? (PRODUCTS.find((x) => x.id === activeTank.product)?.name ?? "") : "";
  const selectTank = (t: (typeof TANKS)[number]) => {
    setTankId(t.id);
    setSiteTank((m) => ({ ...m, [t.site]: t.id }));
    // a tartály termékére vált (gázolaj/benzin); azonos terméknél a megadott sűrűség marad
    const p = PRODUCTS.find((x) => x.id === t.product);
    if (p && p.id !== product) {
      setProduct(p.id);
      if (p.density) setDensity(p.density);
    }
  };
  const selectSite = (site: string) => {
    if (site === activeTank.site) return;
    const list = tanksOfSite(site);
    const next = list.find((t) => t.id === siteTank[site]) ?? list[0];
    if (next) selectTank(next);
    setTankListOpen(false);
  };
  const tank = useMemo(() => {
    if (tankCm.trim() === "") return null;
    return tankVolume(activeTank, Number.parseFloat(tankCm.replace(",", ".")));
  }, [tankCm, activeTank]);
  const tankCorrected = useMemo(() => {
    if (!tank || !tank.ok) return null;
    const d = Number.parseFloat(density);
    const t = Number.parseFloat(temp);
    if (![d, t].every((n) => Number.isFinite(n))) return null;
    return calculate(d, tank.volume, t);
  }, [tank, density, temp]);

  const tankItems = tankHistory.filter((h) => h.tankId === activeTank.id);
  const canSaveTank = !!(tank && tank.ok && tankCorrected && tankCorrected.ok);
  const saveTankMeasurement = () => {
    if (!tank || !tank.ok || !tankCorrected || !tankCorrected.ok) return;
    persistTankHistory([
      {
        id: newId(),
        at: new Date().toISOString(),
        tankId: activeTank.id,
        cm: tankCm,
        density,
        temp,
        volume: tank.volume,
        cDensity: tankCorrected.density,
        cVolume: tankCorrected.volume,
      },
      ...tankHistory,
    ]);
    flashSaved("tank");
  };

  // --- 4.5 Teljes képernyős Tartály nézet -------------------------------------

  const tankView = tankScreen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tartály"
      className="app-shell fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-background/90 backdrop-blur-xl animate-in fade-in-0 duration-150"
    >
      <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
        <header className="flex items-center gap-2">
          <Button
            variant="ghost"
            type="button"
            onClick={closeTankScreen}
            aria-label="Vissza"
            className="h-9 w-9 shrink-0 rounded-lg border glass p-0 text-[18px] text-foreground"
          >
            ←
          </Button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-bold leading-tight text-foreground">{activeTank.name}</h2>
            <p className="truncate text-[11px] text-muted-foreground">
              {activeTank.site} · tartály száma: {activeTank.number}
              {activeProductName && ` · ${activeProductName}`}
            </p>
          </div>
        </header>

        {/* telephely fülek */}
        {SITES.length > 1 && (
          <div role="tablist" className="flex gap-1">
            {SITES.map((site) => (
              <Button
                variant="ghost"
                key={site}
                type="button"
                role="tab"
                aria-selected={site === activeTank.site}
                onClick={() => selectSite(site)}
                className={
                  "h-8 min-w-0 flex-1 rounded-lg border px-2 text-[13px] font-semibold " +
                  (site === activeTank.site
                    ? "border-primary bg-primary text-primary-foreground hover:bg-primary"
                    : "glass text-foreground hover:border-primary/50")
                }
              >
                <span className="truncate">{site}</span>
              </Button>
            ))}
          </div>
        )}
        {/* a telephely tartályai (több tartálynál lenyíló lista, csak a nevekkel) */}
        {siteTanks.length > 1 && (
          <div>
            <Button
              variant="ghost"
              type="button"
              aria-expanded={tankListOpen}
              onClick={() => setTankListOpen((o) => !o)}
              className="h-9 flex w-full items-center justify-between gap-1 rounded-lg border glass px-2.5 text-[13px] text-foreground"
            >
              <span className="min-w-0 truncate font-semibold">{tankShortName(activeTank)}</span>
              <span aria-hidden className={"shrink-0 transition-transform duration-200 " + (tankListOpen ? "rotate-180" : "")}>▾</span>
            </Button>
            {tankListOpen && (
              <div className="mt-1 grid gap-1 rounded-lg border glass-strong p-1">
                {siteTanks.map((t) => (
                  <Button
                    variant="ghost"
                    key={t.id}
                    type="button"
                    onClick={() => {
                      selectTank(t);
                      setTankListOpen(false);
                    }}
                    className={
                      "h-8 w-full rounded-md border px-2.5 text-[13px] " +
                      (t.id === activeTank.id
                        ? "border-primary bg-primary text-primary-foreground hover:bg-primary"
                        : "border-border bg-secondary text-foreground hover:border-primary/50")
                    }
                  >
                    <span className="truncate">{tankShortName(t)}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* bevitel: a sűrűség és a hőfok közös a fő számolóval */}
        <MiniField
          label="Szint a mérőcső tetejétől"
          value={tankCm}
          onChange={setTankCm}
          suffix="cm"
          step="0.1"
          hint={`${activeTank.minCm}–${activeTank.maxCm} cm · tizedes is adható`}
        />
        <div className="grid grid-cols-2 gap-2">
          <MiniField label="Mért sűrűség (fajsúly)" value={density} onChange={setDensity} suffix="kg/dm³" step="0.001" />
          <MiniField
            label="Mérési hőfok"
            value={temp}
            onChange={setTemp}
            suffix="°C"
            step="0.1"
            {...(Number.isFinite(Number.parseFloat(temp)) ? { hint: `${signed(Number.parseFloat(temp) - 15, 1)} °C a 15 °C-hoz` } : {})}
          />
        </div>

        {/* eredmény */}
        <div className="grid grid-cols-3 gap-1.5">
          <Stat label="Táblázat szerint" value={tank && tank.ok ? `${tank.volume} dm³` : "—"} />
          <Stat label="15 °C sűrűség" value={tankCorrected && tankCorrected.ok ? tankCorrected.density.toFixed(3) : "—"} accent />
          <Stat label="15 °C térfogat" value={tankCorrected && tankCorrected.ok ? `${tankCorrected.volume} dm³` : "—"} accent />
        </div>
        {tank && !tank.ok && <p className="text-[11px] text-destructive">{tank.message}</p>}
        {tankCorrected && !tankCorrected.ok && (
          <p className="text-[11px] text-destructive">A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie.</p>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Button
            variant="ghost"
            type="button"
            disabled={!canSaveTank}
            onClick={saveTankMeasurement}
            className="h-10 rounded-xl border glass neon-green text-[13px] font-semibold text-foreground disabled:opacity-40"
          >
            {saved === "tank" ? "Mentve ✓" : "Mérés mentése"}
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={!tank || !tank.ok}
            title="A táblázat szerinti térfogat a fő számoló mért térfogatába"
            onClick={() => {
              if (tank && tank.ok) {
                setVolume(String(tank.volume));
                closeTankScreen();
              }
            }}
            className="h-10 rounded-xl border glass px-3 text-[12px] text-muted-foreground disabled:opacity-40"
          >
            Átvétel ↩
          </Button>
        </div>
        <p className="-mt-1 text-center text-[10px] text-muted-foreground">bizonytalanság: ±1 %</p>

        {/* előzmények: csak ennek a tartálynak a mentései */}
        <section className="rounded-xl border glass p-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-[12px] font-semibold text-foreground">
              Előzmények – {tankShortName(activeTank)} ({tankItems.length})
            </span>
            {tankItems.length > 0 && (
              <Button
                variant="ghost"
                type="button"
                onClick={() => persistTankHistory(tankHistory.filter((h) => h.tankId !== activeTank.id))}
                className="h-7 shrink-0 rounded-md border border-border px-2 text-[11px] text-muted-foreground hover:text-destructive"
              >
                Összes törlése
              </Button>
            )}
          </div>
          {tankItems.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">Ennél a tartálynál még nincs mentett mérés.</p>
          ) : (
            <ul className="space-y-1">
              {tankItems.map((h) => (
                <li key={h.id} className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-2 py-1">
                  <div className="min-w-0 flex-1 text-[11px] leading-snug">
                    <p className="truncate text-muted-foreground">
                      {fmtDate(h.at)} · <span className="font-semibold text-foreground">{h.cm} cm</span>
                    </p>
                    <p className="truncate text-foreground">
                      {h.density} kg/dm³ · {h.temp} °C · {h.volume} dm³
                    </p>
                    <p className="truncate text-[12px] font-semibold text-primary">
                      15 °C: {h.cDensity.toFixed(3)} kg/dm³ · {h.cVolume} dm³
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Törlés"
                    onClick={() => persistTankHistory(tankHistory.filter((x) => x.id !== h.id))}
                    className="h-7 w-7 shrink-0 rounded-md border border-border p-0 text-[12px] text-destructive hover:bg-background"
                  >
                    ✕
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  ) : null;

  // --- 4.6 A tábla blokkjai (kulcs = blokk azonosító, null = most nem látszik) ---
  const blocks: Record<string, ReactNode> = {
    product: (
      <TabPanel {...tabProps("product")} title="Termék" label={<span className="font-semibold text-foreground">{active.name}</span>}>
        <div className="grid grid-cols-3 gap-1">
          {PRODUCTS.map((p) => (
            <Button
              variant="ghost"
              key={p.id}
              type="button"
              onClick={() => {
                setProduct(p.id);
                if (p.density) setDensity(p.density);
                setOpenTab(null);
              }}
              className={
                "h-auto min-h-9 whitespace-normal rounded-lg border px-1.5 py-1 text-center text-[13px] leading-tight " +
                (p.id === product
                  ? "border-primary bg-primary text-primary-foreground hover:bg-primary"
                  : "border-border bg-secondary text-foreground hover:border-primary/50")
              }
            >
              {p.name}
            </Button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">Tipikus sűrűség: {active.range} kg/dm³</p>
      </TabPanel>
    ),
    history: (
      <TabPanel
        {...tabProps("history")}
        title="Előzmények"
        label={
          <>
            Előzmények <span className="font-semibold text-foreground">({history.length})</span>
          </>
        }
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-foreground">Előzmények ({history.length})</span>
          {history.length > 0 && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => persistHistory([])}
              className="h-7 rounded-md border border-border px-2 text-[11px] text-muted-foreground hover:text-destructive"
            >
              Összes törlése
            </Button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">Még nincs mentett mérés.</p>
        ) : (
          <ul className="space-y-1">
            {history.map((h) => (
              <li key={h.id} className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-2 py-1">
                <div className="min-w-0 flex-1 text-[11px] leading-snug">
                  <p className="truncate text-muted-foreground">
                    {fmtDate(h.at)}{" "}
                    · <span className="font-semibold text-foreground">{PRODUCTS.find((p) => p.id === h.product)?.name ?? h.product}</span>
                  </p>
                  <p className="truncate text-foreground">
                    {h.density} kg/dm³ · {h.volume} dm³ · {h.temp} °C
                  </p>
                  <p className="truncate text-[12px] font-semibold text-primary">
                    15 °C: {h.cDensity.toFixed(3)} kg/dm³ · {h.cVolume} dm³
                  </p>
                </div>
                <Button
                  variant="ghost"
                  type="button"
                  aria-label="Törlés"
                  onClick={() => persistHistory(history.filter((x) => x.id !== h.id))}
                  className="h-7 w-7 shrink-0 rounded-md border border-border p-0 text-[12px] text-destructive hover:bg-background"
                >
                  ✕
                </Button>
              </li>
            ))}
          </ul>
        )}
      </TabPanel>
    ),
    tank: (
      <div>
        <Button
          variant="ghost"
          type="button"
          onClick={openTankScreen}
          className="h-auto min-w-0 flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
        >
          <span className="min-w-0 truncate font-semibold text-foreground">{activeTank.name}</span>
          <span aria-hidden className="shrink-0">⤢</span>
        </Button>
      </div>
    ),
    density: (
          <Field
            label={"mért sűrűség\n(kg/dm³)"}
            value={density}
            onChange={setDensity}
            suffix="kg/dm³"
            step="0.001"
          />
    ),
    volume: (
          <Field
            label={"mért térfogat\n(dm³)"}
            value={volume}
            onChange={setVolume}
            suffix="dm³"
            step="0.1"
          />
    ),
    temp: (
          <Field
            label={"mérési hőfok\n(°C)"}
            value={temp}
            onChange={setTemp}
            suffix="°C"
            step="0.1"
            {...(Number.isFinite(Number.parseFloat(temp))
              ? { delta: signed(Number.parseFloat(temp) - 15, 1) }
              : {})}
          />
    ),
    resDensity: (
          <ResultCard
            label={"15 °C-ra korrigált\nsűrűség"}
            value={result.ok ? result.density.toFixed(3) : result.message}
            suffix={result.ok ? "kg/dm³" : ""}
            {...(result.ok
              ? { delta: signed(result.density - Number.parseFloat(density), 3) }
              : {})}
          />
    ),
    resVolume: (
          <ResultCard
            label={"15 °C-ra korrigált\ntérfogat"}
            value={result.ok ? String(result.volume) : result.message}
            suffix={result.ok ? "dm³" : ""}
            {...(result.ok
              ? { delta: signed(result.volume - Number.parseFloat(volume), 1) }
              : {})}
          />
    ),
    install: import.meta.env["VITE_NATIVE"] === "1" ? null : (
      <Button variant="ghost" asChild className="h-auto w-full whitespace-normal rounded-xl border glass px-2 py-2 text-center text-xs text-primary">
        <Link to="/telepites">Telepítés telefonra →</Link>
      </Button>
    ),
    save: result.ok ? (
<Button variant="ghost"
            type="button"
            onClick={() => {
              persistHistory([
                {
                  id: newId(),
                  at: new Date().toISOString(),
                  product,
                  density,
                  volume,
                  temp,
                  cDensity: result.density,
                  cVolume: result.volume,
                },
                ...history,
              ]);
              flashSaved("main");
            }}
            className="h-auto w-full whitespace-normal rounded-xl border glass py-2 text-[13px] font-semibold text-foreground hover:bg-secondary"
          >
            {saved === "main" ? "Mentve ✓" : "Mérés mentése"}
          </Button>
    ) : null,
  };

  // --- 4.7 Megjelenítés -----------------------------------------------------------
  return (
    <main className="app-shell flex min-h-[100dvh] flex-col justify-start">
      <div className="mx-auto w-full max-w-sm">
        <header className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[17px] font-bold leading-tight text-foreground">
              15 °C-ra korrigált sűrűség és térfogat
            </h1>
            <p className="text-[12px] text-muted-foreground">MSZ 3259 · v{APP_VERSION}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button variant="ghost" onClick={resetOrder} aria-label="Elrendezés visszaállítása" title="Elrendezés visszaállítása" className="h-9 w-9 rounded-lg border glass p-0 text-muted-foreground">↺</Button>
          </div>
        </header>
        <SortableBoard
          order={order}
          onChange={saveOrder}
          onRemove={hide}
          onDragStart={() => setOpenTab(null)}
          blocks={Object.fromEntries(Object.entries(blocks).filter(([k]) => !hidden.includes(k)))}
        />
        {!result.ok && (
          <p className="mt-2 text-center text-[11px] text-destructive">
            {missing
              ? "Add meg a mért sűrűséget, térfogatot és hőfokot."
              : "A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie."}
          </p>
        )}
      </div>
      {tankView}
    </main>
  );
}