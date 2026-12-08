import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SortableBoard, useBlockOrder } from "@/components/SortableBoard";
import { calculate } from "@/lib/density";
import { DEFAULT_TANK_ID, SITES, TANKS, getTank, tankShortName, tankVolume, tanksOfSite } from "@/lib/tank";
import { Button } from "@/components/ui/button";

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

function signed(n: number, digits: number) {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

function WheelList({
  children,
  className = "",
}: {
  children: React.ReactNode[];
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pad, setPad] = useState(0);

  const recompute = () => {
    const box = boxRef.current;
    if (!box) return;
    const mid = box.scrollTop + box.clientHeight / 2;
    let best = 0;
    let bestD = Infinity;
    box.querySelectorAll<HTMLElement>("[data-wheel-item]").forEach((node, i) => {
      const c = node.offsetTop + node.offsetHeight / 2;
      const d = Math.abs(c - mid);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    setActive(best);
  };

  const measure = () => {
    const box = boxRef.current;
    if (!box) return;
    const first = box.querySelector<HTMLElement>("[data-wheel-item]");
    if (!first) return;
    setPad(Math.max(0, (box.clientHeight - first.offsetHeight) / 2));
  };

  useEffect(() => {
    measure();
    requestAnimationFrame(recompute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children.length]);

  const centerOn = (i: number) => {
    const box = boxRef.current;
    if (!box) return;
    const node = box.querySelectorAll<HTMLElement>("[data-wheel-item]")[i];
    if (!node) return;
    box.scrollTo({
      top: node.offsetTop + node.offsetHeight / 2 - box.clientHeight / 2,
      behavior: "smooth",
    });
  };

  return (
    <div
      ref={boxRef}
      onScroll={recompute}
      className={
        "snap-y snap-mandatory overflow-y-auto overscroll-contain [perspective:600px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden " +
        className
      }
    >
      <div style={{ height: pad }} aria-hidden />
      {children.map((child, i) => {
        const d = Math.min(Math.abs(i - active), 3);
        return (
          <div
            key={i}
            data-wheel-item
            onPointerDown={() => centerOn(i)}
            className="snap-center py-0.5 transition-all duration-200 ease-out will-change-transform"
            style={{
              opacity: 1 - d * 0.25,
              transform: `scale(${1 - d * 0.09}) rotateX(${(i - active) * -12}deg)`,
            }}
          >
            {child}
          </div>
        );
      })}
      <div style={{ height: pad }} aria-hidden />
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

const STORAGE_KEY = "suruseg-atszamito-last";
const HISTORY_KEY = "suruseg-atszamito-history";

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

function Index() {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [tankOpen, setTankOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const tankRef = useRef<HTMLDivElement>(null);


  // bárhol máshol érintve azonnal csukódjanak be a lenyitható fülek
  useEffect(() => {
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (pickerRef.current && !pickerRef.current.contains(t)) setPickerOpen(false);
      if (historyRef.current && !historyRef.current.contains(t)) setHistoryOpen(false);
      if (tankRef.current && !tankRef.current.contains(t)) setTankOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);
  const { order, hidden, saveOrder, hide, resetOrder } = useBlockOrder();
  const [pickerUp, setPickerUp] = useState(false);
  const [historyUp, setHistoryUp] = useState(false);
  // a tartálypanel függőleges helye: mindig a látható képernyőn belül marad (nem kell görgetni, nem lóg ki)
  const [tankPos, setTankPos] = useState<{ top: number; up: boolean } | null>(null);
  const [viewTick, setViewTick] = useState(0);
  const tankPanelRef = useRef<HTMLDivElement>(null);
  const tankUp = tankPos?.up ?? false;
  // a tartálypanel a teljes tábla szélességét használja, a bal szélhez igazítva
  const [tankBox, setTankBox] = useState<{ left: number; width: number } | null>(null);
  const opensUp = (el: HTMLElement | null, need: number) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const vh = window.visualViewport?.height ?? window.innerHeight;
    return vh - r.bottom < need && r.top > vh - r.bottom;
  };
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
  const stored = useRef(false);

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
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw) as HistoryItem[]);
    } catch {
      /* ignore */
    }
  }, []);

  const persistHistory = (items: HistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  };

  const active = PRODUCTS.find((p) => p.id === product) ?? PRODUCTS[0];

  const result = useMemo(() => {
    const d = Number.parseFloat(density);
    const v = Number.parseFloat(volume);
    const t = Number.parseFloat(temp);
    if ([d, v, t].some((n) => !Number.isFinite(n))) {
      return { ok: false as const, message: "Érvénytelen" };
    }
    return calculate(d, v, t);
  }, [density, volume, temp]);

  // tartály: szint (cm, a mérőcső tetejétől) -> térfogat a táblázatból -> 15 °C-ra átszámítva
  const activeTank = getTank(tankId);
  const tankCm = tankCms[tankId] ?? "";
  const setTankCm = (v: string) => setTankCms((m) => ({ ...m, [tankId]: v }));
  const siteTanks = tanksOfSite(activeTank.site);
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

  // a panel méretének mérése és a képernyőre igazítása; átméretezéskor, görgetéskor és tartalomváltáskor újraszámolja
  useEffect(() => {
    if (!tankOpen) return;
    const bump = () => setViewTick((n) => n + 1);
    window.addEventListener("resize", bump);
    window.addEventListener("scroll", bump, true);
    window.visualViewport?.addEventListener("resize", bump);
    return () => {
      window.removeEventListener("resize", bump);
      window.removeEventListener("scroll", bump, true);
      window.visualViewport?.removeEventListener("resize", bump);
    };
  }, [tankOpen]);
  useLayoutEffect(() => {
    if (!tankOpen) return;
    const wrap = tankRef.current;
    const panel = tankPanelRef.current;
    if (!wrap || !panel) return;
    const M = 8;
    const h = panel.offsetHeight;
    const r = wrap.getBoundingClientRect();
    const vh = window.visualViewport?.height ?? window.innerHeight;
    let top: number;
    let up = false;
    if (r.bottom + M + h <= vh - M) top = r.height + M; // lent elfér
    else if (r.top - M - h >= M) { top = -(h + M); up = true; } // fent elfér
    else top = Math.max(M, Math.min(r.top, vh - M - h)) - r.top; // egyik sem: a képernyőn belülre tolva
    top = Math.round(top);
    setTankPos((p) => (p && p.top === top && p.up === up ? p : { top, up }));
  }, [tankOpen, tank, tankCorrected, tankId, viewTick]);

  const blocks: Record<string, ReactNode> = {
    product: (
        <div ref={pickerRef} className="relative">
          <Button variant="ghost"
            type="button"
            onClick={() => {
              setPickerUp(opensUp(pickerRef.current, 240));
              setPickerOpen((o) => !o);
              setHistoryOpen(false);
              setTankOpen(false);
            }}
            className="h-auto min-w-0 flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
          >
            <span className="truncate">
              <span className="font-semibold text-foreground">{active.name}</span>
            </span>
            <span
              className={"transition-transform duration-200 " + (pickerOpen !== pickerUp ? "rotate-180" : "")}
            >
              ▾
            </span>
          </Button>
          {pickerOpen && (
            <div data-panel className={"board-panel absolute left-0 z-50 animate-in fade-in-0 zoom-in-95 " + (pickerUp ? "bottom-full mb-2 origin-bottom-left slide-in-from-bottom-1" : "top-full mt-2 origin-top-left slide-in-from-top-1") + " rounded-xl border glass-strong px-3 py-2.5 shadow-xl duration-150"}>
              <WheelList className="max-h-40 space-y-1">
                {PRODUCTS.map((p) => (
                  <Button variant="ghost"
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProduct(p.id);
                      if (p.density) setDensity(p.density);
                      setPickerOpen(false);
                    }}
                    className={
                      "h-auto w-full whitespace-normal rounded-lg border px-2.5 py-1.5 text-center text-[14px] transition-colors " +
                      (p.id === product
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary text-foreground hover:border-primary/50")
                    }
                  >
                    {p.name}
                  </Button>
                ))}
              </WheelList>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Tipikus sűrűség: {active.range} kg/dm³
              </p>
            </div>
          )}
        </div>
    ),
    history: (
        <div ref={historyRef} className="relative">
          <Button variant="ghost"
            type="button"
            onClick={() => {
              setHistoryUp(opensUp(historyRef.current, 320));
              setHistoryOpen((o) => !o);
              setPickerOpen(false);
              setTankOpen(false);
            }}
            className="h-auto min-w-0 flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
          >
            <span className="truncate">
              Előzmények <span className="font-semibold text-foreground">({history.length})</span>
            </span>
            <span
              className={"transition-transform duration-200 " + (historyOpen !== historyUp ? "rotate-180" : "")}
            >
              ▾
            </span>
          </Button>
          {historyOpen && (
            <div data-panel className={"board-panel absolute right-0 z-50 animate-in fade-in-0 zoom-in-95 " + (historyUp ? "bottom-full mb-2 origin-bottom-right slide-in-from-bottom-1" : "top-full mt-2 origin-top-right slide-in-from-top-1") + " rounded-xl border glass-strong px-3 py-2.5 shadow-xl duration-150"}>
              {history.length === 0 && (
                <p className="text-[11px] text-muted-foreground">Még nincs mentett mérés.</p>
              )}
              <WheelList className="max-h-56 space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-border bg-secondary px-2.5 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(h.at).toLocaleString("hu-HU", {
                          year: "2-digit",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        ·{" "}
                        <span className="font-semibold text-foreground">
                          {PRODUCTS.find((p) => p.id === h.product)?.name ?? h.product}
                        </span>
                      </p>
                      <Button variant="ghost"
                        type="button"
                        aria-label="Törlés"
                        onClick={() => persistHistory(history.filter((x) => x.id !== h.id))}
                        className="-mt-0.5 shrink-0 rounded-md border border-border px-2 py-0.5 text-[12px] text-destructive hover:bg-background"
                      >
                        ✕
                      </Button>
                    </div>

                    <div className="history-values mt-1.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 text-[11px]">
                      <span className="text-muted-foreground">Sűrűség</span><span>{h.density}</span>
                      <span className="text-muted-foreground">Térfogat</span><span>{h.volume}</span>
                      <span className="text-muted-foreground">Hőfok</span><span>{h.temp} °C</span>
                    </div>

                    <div className="mt-1.5 grid grid-cols-1 gap-1 border-t border-border pt-1.5 text-[11px]">
                      <span className="text-muted-foreground">15 °C-ra korrigálva</span>
                      <span className="text-[13px] font-semibold text-primary">
                        {h.cDensity.toFixed(3)} kg/dm³
                      </span>
                      <span className="text-[13px] font-semibold text-primary">{h.cVolume} dm³</span>
                    </div>
                  </div>
                ))}
              </WheelList>
              {history.length > 0 && (
                <Button variant="ghost"
                  type="button"
                  onClick={() => persistHistory([])}
                  className="mt-2 w-full rounded-lg border border-border py-1 text-[11px] text-muted-foreground hover:text-destructive"
                >
                  Összes törlése
                </Button>
              )}
            </div>
          )}
        </div>
    ),
    tank: (
        <div ref={tankRef} className="relative">
          <Button variant="ghost"
            type="button"
            onClick={() => {
              const el = tankRef.current;
              const board = el?.closest(".board-layout")?.getBoundingClientRect();
              const me = el?.getBoundingClientRect();
              if (board && me) setTankBox({ left: board.left - me.left, width: board.width });
              setTankPos(null);
              setTankOpen((o) => !o);
              setTankListOpen(false);
              setPickerOpen(false);
              setHistoryOpen(false);
            }}
            className="h-auto min-w-0 flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
          >
            <span className="truncate">
              <span className="font-semibold text-foreground">{activeTank.name}</span>
            </span>
            <span
              className={"transition-transform duration-200 " + (tankOpen !== tankUp ? "rotate-180" : "")}
            >
              ▾
            </span>
          </Button>
          {tankOpen && (
            <div
              ref={tankPanelRef}
              data-panel
              style={{
                ...(tankBox ? { left: tankBox.left, width: tankBox.width } : {}),
                top: tankPos ? tankPos.top : "100%",
                visibility: tankPos ? "visible" : "hidden",
              }}
              className={"board-panel absolute z-50 animate-in fade-in-0 zoom-in-95 " + (tankUp ? "origin-bottom" : "origin-top") + " rounded-xl border glass-strong px-2.5 py-2 shadow-xl duration-150"}
            >
              {/* telephely fülek: Hetény, Várpalota, ... */}
              <div role="tablist" className="flex flex-wrap gap-1.5">
                {SITES.map((site) => (
                  <Button variant="ghost"
                    key={site}
                    type="button"
                    role="tab"
                    aria-selected={site === activeTank.site}
                    onClick={() => selectSite(site)}
                    className={
                      "h-auto flex-1 whitespace-normal rounded-lg border px-2.5 py-1 text-[13px] font-semibold transition-colors " +
                      (site === activeTank.site
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary text-foreground hover:border-primary/50")
                    }
                  >
                    {site}
                  </Button>
                ))}
              </div>
              {/* a telephely tartályai lenyíló listában, a kiválasztott jelenik meg az ablakban */}
              <div className="relative mt-1.5">
                <Button variant="ghost"
                  type="button"
                  aria-expanded={tankListOpen}
                  onClick={() => setTankListOpen((o) => !o)}
                  className="h-auto flex w-full cursor-pointer items-center justify-between gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-[13px] text-foreground"
                >
                  <span className="truncate font-semibold">{tankShortName(activeTank)}</span>
                  <span className={"transition-transform duration-200 " + (tankListOpen ? "rotate-180" : "")}>▾</span>
                </Button>
                {tankListOpen && (
                  <div className="glass-strong absolute inset-x-0 top-full z-10 mt-1 space-y-1 rounded-lg border border-border p-1 shadow-xl">
                    {siteTanks.map((t) => (
                      <Button variant="ghost"
                        key={t.id}
                        type="button"
                        onClick={() => {
                          selectTank(t);
                          setTankListOpen(false);
                        }}
                        className={
                          "h-auto w-full whitespace-normal rounded-md border px-2.5 py-1 text-center text-[13px] transition-colors " +
                          (t.id === activeTank.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-secondary text-foreground hover:border-primary/50")
                        }
                      >
                        {tankShortName(t)}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">{activeTank.name}</span> · tartály száma: {activeTank.number}
                {activeTank.product && ` · ${PRODUCTS.find((x) => x.id === activeTank.product)?.name ?? ""}`}
              </p>
              <label className="mt-1.5 flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary px-2.5 py-1.5">
                <span className="text-[12px] leading-tight text-muted-foreground">
                  szint a mérőcső tetejétől
                </span>
                <span className="flex items-baseline gap-1">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min={activeTank.minCm}
                    max={activeTank.maxCm}
                    value={tankCm}
                    onChange={(e) => setTankCm(e.target.value)}
                    className="w-20 bg-transparent text-right text-[20px] font-semibold text-foreground outline-none placeholder:text-muted-foreground/50"
                    placeholder="0"
                  />
                  <span className="shrink-0 text-xs text-muted-foreground">cm</span>
                </span>
              </label>

              {tank && !tank.ok && (
                <p className="mt-1.5 text-[11px] text-destructive">{tank.message}</p>
              )}
              {tank && tank.ok && (
                <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-0.5 border-t border-border pt-1.5 text-[11px]">
                  <span className="text-muted-foreground">Táblázat szerinti térfogat</span>
                  <span className="text-[13px] font-semibold text-foreground">{tank.volume} dm³</span>
                  <span className="text-muted-foreground">
                    15 °C-ra átszámítva
                    <span className="block text-[10px] opacity-70">
                      {density} kg/dm³ · {temp} °C
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-primary">
                    {tankCorrected && tankCorrected.ok ? `${tankCorrected.volume} dm³` : "—"}
                  </span>
                </div>
              )}
              {tank && tank.ok && tankCorrected && !tankCorrected.ok && (
                <p className="mt-1 text-[11px] text-destructive">
                  A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie.
                </p>
              )}

              <Button variant="ghost"
                type="button"
                disabled={!tank || !tank.ok}
                onClick={() => {
                  if (tank && tank.ok) {
                    setVolume(String(tank.volume));
                    setTankOpen(false);
                  }
                }}
                className="mt-1.5 h-auto w-full rounded-lg border border-border py-1 text-[12px] font-semibold text-foreground hover:bg-background disabled:opacity-40"
              >
                Átvétel a mért térfogatba
              </Button>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                Érvényes: {activeTank.minCm}–{activeTank.maxCm} cm · tizedes is adható · bizonytalanság: ±1 %
              </p>
            </div>
          )}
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
                  id: `${Date.now()}`,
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
              
            }}
            className="h-auto w-full whitespace-normal rounded-xl border glass py-2 text-[13px] font-semibold text-foreground hover:bg-secondary"
          >
            Mérés mentése
          </Button>
    ) : null,
  };

  return (
    <main className="app-shell flex min-h-[100dvh] flex-col justify-start">
      <div className="mx-auto w-full max-w-sm">
        <header className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[17px] font-bold leading-tight text-foreground">
              15 °C-ra korrigált sűrűség és térfogat
            </h1>
            <p className="text-[12px] text-muted-foreground">MSZ 3259</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button variant="ghost" onClick={resetOrder} aria-label="Elrendezés visszaállítása" title="Elrendezés visszaállítása" className="h-9 w-9 rounded-lg border glass p-0 text-muted-foreground">↺</Button>
          </div>
        </header>
        <SortableBoard
          order={order}
          onChange={saveOrder}
          onRemove={hide}
          blocks={Object.fromEntries(Object.entries(blocks).filter(([k]) => !hidden.includes(k)))}
        />
        {!result.ok && (
          <p className="mt-2 text-center text-[11px] text-destructive">
            A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie.
          </p>
        )}

      </div>
    </main>
  );
}