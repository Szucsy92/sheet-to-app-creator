import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SortableBoard, useBlockOrder, useColumns } from "@/components/SortableBoard";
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
  const pickerRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);


  // bárhol máshol érintve azonnal csukódjanak be a lenyitható fülek
  useEffect(() => {
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (pickerRef.current && !pickerRef.current.contains(t)) setPickerOpen(false);
      if (historyRef.current && !historyRef.current.contains(t)) setHistoryOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);
  const { order, saveOrder, resetOrder } = useBlockOrder();
  const { cols, toggle: toggleCols } = useColumns();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [product, setProduct] = useState<string>("benzin");
  const [density, setDensity] = useState("0.817");
  const [volume, setVolume] = useState("355");
  const [temp, setTemp] = useState("24");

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
      };
      if (s.product) setProduct(s.product);
      if (s.density) setDensity(s.density);
      if (s.volume) setVolume(s.volume);
      if (s.temp) setTemp(s.temp);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ product, density, volume, temp }));
    } catch {
      /* ignore */
    }
  }, [product, density, volume, temp]);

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

  const blocks: Record<string, ReactNode> = {
    tabs: (
        <div className="relative z-40 grid grid-cols-2 gap-2">
        <div ref={pickerRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setPickerOpen((o) => !o);
              setHistoryOpen(false);
            }}
            className="flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
          >
            <span className="truncate">
              <span className="font-semibold text-foreground">{active.name}</span>
            </span>
            <span
              className={"transition-transform duration-200 " + (pickerOpen ? "rotate-180" : "")}
            >
              ▾
            </span>
          </button>
          {pickerOpen && (
            <div className="absolute left-0 top-full z-50 mt-2 w-[190%] origin-top-left animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 rounded-xl border glass-strong px-3 py-2.5 shadow-xl duration-150">
              <WheelList className="max-h-40 space-y-1">
                {PRODUCTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProduct(p.id);
                      if (p.density) setDensity(p.density);
                      setPickerOpen(false);
                    }}
                    className={
                      "w-full rounded-lg border px-2.5 py-1.5 text-center text-[14px] transition-colors " +
                      (p.id === product
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary text-foreground hover:border-primary/50")
                    }
                  >
                    {p.name}
                  </button>
                ))}
              </WheelList>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Tipikus sűrűség: {active.range} kg/dm³
              </p>
            </div>
          )}
        </div>

        <div ref={historyRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setHistoryOpen((o) => !o);
              setPickerOpen(false);
            }}
            className="flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
          >
            <span className="truncate">
              Előzmények <span className="font-semibold text-foreground">({history.length})</span>
            </span>
            <span
              className={"transition-transform duration-200 " + (historyOpen ? "rotate-180" : "")}
            >
              ▾
            </span>
          </button>
          {historyOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[190%] origin-top-right animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 rounded-xl border glass-strong px-3 py-2.5 shadow-xl duration-150">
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
                      <button
                        type="button"
                        aria-label="Törlés"
                        onClick={() => persistHistory(history.filter((x) => x.id !== h.id))}
                        className="-mt-0.5 shrink-0 rounded-md border border-border px-2 py-0.5 text-[12px] text-destructive hover:bg-background"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="mt-1.5 grid grid-cols-3 gap-x-2 text-[11px]">
                      <span className="text-muted-foreground">sűrűség</span>
                      <span className="text-muted-foreground">térfogat</span>
                      <span className="text-muted-foreground">hőfok</span>
                      <span className="text-[13px] text-foreground">{h.density}</span>
                      <span className="text-[13px] text-foreground">{h.volume}</span>
                      <span className="text-[13px] text-foreground">{h.temp} °C</span>
                    </div>

                    <div className="mt-1.5 grid grid-cols-3 gap-x-2 border-t border-border pt-1.5 text-[11px]">
                      <span className="col-span-3 text-muted-foreground">15 °C-ra korrigálva</span>
                      <span className="text-[13px] font-semibold text-primary">
                        {h.cDensity.toFixed(3)}
                      </span>
                      <span className="text-[13px] font-semibold text-primary">{h.cVolume}</span>
                      <span className="text-[11px] text-muted-foreground">kg/dm³ · dm³</span>
                    </div>
                  </div>
                ))}
              </WheelList>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => persistHistory([])}
                  className="mt-2 w-full rounded-lg border border-border py-1 text-[11px] text-muted-foreground hover:text-destructive"
                >
                  Összes törlése
                </button>
              )}
            </div>
          )}
        </div>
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
    save: result.ok ? (
<button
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
            className="w-full rounded-xl border glass neon-green py-2 text-[13px] font-semibold text-neon-green hover:bg-secondary"
          >
            Mérés mentése
          </button>
    ) : null,
  };

  return (
    <main className="flex min-h-[100dvh] flex-col justify-center px-3 py-3">
      <div className="mx-auto w-full max-w-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-[17px] font-bold leading-tight text-foreground">
              15 °C-ra korrigált sűrűség és térfogat
            </h1>
            <p className="text-[12px] text-muted-foreground">MSZ 3259 · hosszan nyomva áthelyezhető</p>
          </div>
          <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={toggleCols}
            aria-label="Oszlopok váltása"
            className="rounded-lg border glass px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground"
          >
            {cols === 1 ? "▥" : "▤"}
          </button>
          <button
            type="button"
            onClick={resetOrder}
            aria-label="Elrendezés visszaállítása"
            className="shrink-0 rounded-lg border glass px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground"
          >
            ↺
          </button>
          </div>
        </div>
        <SortableBoard order={order} onChange={saveOrder} blocks={blocks} columns={cols} />
        {!result.ok && (
          <p className="mt-2 text-center text-[11px] text-destructive">
            A sűrűségnek 0,69 és 1,00 kg/dm³ között kell lennie.
          </p>
        )}

        <Link
          to="/telepites"
          className="mt-3 block rounded-xl border glass px-3 py-2 text-center text-xs text-primary hover:bg-secondary"
        >
          Telepítés telefonra →
        </Link>
      </div>
    </main>
  );
}