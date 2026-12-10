// ============================================================================
// SortableBoard.tsx – Áthúzható blokkos tábla
// ----------------------------------------------------------------------------
// A főképernyő blokkjai sorokba rendezve (egy sorban max. 2 kártya vagy 3 kompakt
// blokk). Hosszú nyomással húzható, oldalra/elé/mögé tehető, alul a kukába dobható.
// Részek: állandók és alap-elrendezés · normalizeRows (régi mentések javítása)
//         · useBlockOrder (elrendezés + rejtett blokkok mentése) · moveTo (áthelyezés)
//         · Item / Trash (egy blokk, kuka) · collision (találat-vizsgálat)
//         · SortableBoard (húzás, élő átrendezés, méret- és helyanimáció).
// ============================================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useSortable, SortableContext } from "@dnd-kit/sortable";
import { createTrashRevealGate } from "@/lib/trash-reveal";
import { createPlacementGate, placementZone } from "@/lib/drag-placement";
import { PreviewContext } from "@/components/TabPanel";

// --- Állandók és alap-elrendezés --------------------------------------------
/** Mentési kulcsok: elrendezés (sorok), régi elrendezés, rejtett blokkok. */
const ORDER_KEY = "suruseg-atszamito-rows-v2";
const LEGACY_ORDER_KEY = "suruseg-atszamito-layout";
const HIDDEN_KEY = "suruseg-atszamito-hidden";
export const DEFAULT_ORDER = ["product", "history", "tank", "resVolume", "resDensity", "density", "volume", "temp", "save", "install"];
// felsősáv: terméklista, előzmények és tartálymérés egy sorban, alatta a többi blokk egyenként
const DEFAULT_ROWS: string[][] = [["product", "history", "tank"], ...DEFAULT_ORDER.filter((k) => !["product", "history", "tank"].includes(k)).map((k) => [k])];
const COMPACT = ["product", "history", "tank", "save", "install"];
const TRASH_ID = "__trash__";
const DRAG_MOTION = { duration: 380, easing: "cubic-bezier(0.32, 0, 0.2, 1)" };

export type Rows = string[][];
const isCompact = (id: string) => COMPACT.includes(id);
const maxPerRow = (id: string) => (isCompact(id) ? 3 : 2);

// --- Elrendezés betöltése, mentése ------------------------------------------
/** Sorok normalizálása: ismeretlen/duplikált kulcsok ki, hiányzók a végére, üres sorok ki. */
export function normalizeRows(raw: unknown): Rows {
  const seen = new Set<string>();
  const rows: Rows = [];
  if (Array.isArray(raw)) {
    for (const r of raw) {
      const arr = (Array.isArray(r) ? r : [r]).flatMap((k) => (k === "tabs" ? ["product", "history"] : [k]));
      const row = arr.filter((k): k is string => typeof k === "string" && DEFAULT_ORDER.includes(k) && !seen.has(k));
      row.forEach((k) => seen.add(k));
      if (row.length) rows.push(row);
    }
  }
  // az új „tank” blokk a felsősávba kerül: a termék/előzmény sorába, ha ott van hely, különben egy új sor tetejére
  if (!seen.has("tank")) {
    const bar = rows.find((r) => (r.includes("history") || r.includes("product")) && r.length < maxPerRow("tank") && r.every(isCompact));
    if (bar) bar.push("tank");
    else rows.unshift(["tank"]);
    seen.add("tank");
  }
  for (const k of DEFAULT_ORDER) if (!seen.has(k)) rows.push([k]);
  return rows;
}

export function useBlockOrder() {
  const [rows, setRows] = useState<Rows>(DEFAULT_ROWS);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(ORDER_KEY);
      if (raw) setRows(normalizeRows(JSON.parse(raw)));
      const h: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
      if (Array.isArray(h)) setHidden(h.filter((k): k is string => typeof k === "string"));
    } catch { /* ignore */ }
  }, []);
  const saveOrder = (r: Rows) => {
    setRows(r);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(r)); } catch { /* ignore */ }
  };
  const saveHidden = (h: string[]) => {
    setHidden(h);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(h)); } catch { /* ignore */ }
  };
  const hide = (id: string) => { if (!hidden.includes(id)) saveHidden([...hidden, id]); };
  const resetOrder = () => { saveOrder(DEFAULT_ROWS); saveHidden([]); };
  return { order: rows, hidden, saveOrder, hide, resetOrder };
}

// --- Áthelyezés ---------------------------------------------------------------
type Zone = "left" | "right" | "before" | "after";

/** Az aktív elem áthelyezése a cél elemhez képest. */
export function moveTo(rows: Rows, active: string, target: string, zone: Zone): Rows {
  if (active === target) return rows;
  const without = rows.map((r) => r.filter((k) => k !== active)).filter((r) => r.length);
  const ri = without.findIndex((r) => r.includes(target));
  if (ri < 0) return rows;
  const row = without[ri] ?? [];
  if (zone === "left" || zone === "right") {
    const ok = row.every((k) => isCompact(k) === isCompact(active)) && row.length < maxPerRow(active);
    if (!ok) zone = zone === "left" ? "before" : "after";
    else {
      const ci = row.indexOf(target) + (zone === "right" ? 1 : 0);
      const nr = [...row.slice(0, ci), active, ...row.slice(ci)];
      return [...without.slice(0, ri), nr, ...without.slice(ri + 1)];
    }
  }
  const at = zone === "before" ? ri : ri + 1;
  return [...without.slice(0, at), [active], ...without.slice(at)];
}

const same = (a: Rows, b: Rows) => JSON.stringify(a) === JSON.stringify(b);

// --- Egy blokk és a kuka ---------------------------------------------------
/** Egy húzható blokk a rácsban (hosszú nyomással indul a húzás). */
function Item({ id, narrow, row, column, span, children }: { id: string; narrow: boolean; row: number; column: number; span: number; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      data-block-id={id}
      {...attributes}
      {...listeners}
      tabIndex={-1}
      onContextMenu={(event) => event.preventDefault()}
      style={{ position: "relative", touchAction: "none", gridRow: row, gridColumn: `${column} / span ${span}` }}
      className={
        (isCompact(id) ? "size-compact " : "size-card ") +
        (narrow ? "board-2col " : "") +
        "board-item bounce-focus min-w-0 rounded-xl outline-none " +
        (id === "resVolume" || id === "resDensity" ? "glow-result " : id === "save" ? "glow-green " : "glow-violet ") +
        (isDragging ? "board-ghost" : "")
      }
    >
      {children}
    </div>
  );
}

/** Alsó kuka-sáv: ide engedve a blokk elrejtődik (↺ hozza vissza). */
function Trash({ visible }: { visible: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: TRASH_ID, disabled: !visible });
  return (
    <div
      ref={setNodeRef}
      aria-hidden={!visible}
      className={
        "trash-zone fixed inset-x-0 bottom-0 z-[70] flex h-20 items-center justify-center text-sm font-semibold transition-all duration-500 " +
        (visible ? "translate-y-0 opacity-40" : "pointer-events-none translate-y-full opacity-0") +
        (isOver ? " trash-over" : "")
      }
    >
      Elengedve eltávolítás
    </div>
  );
}

// --- Találat-vizsgálat: a kuka fix sávja előbb, aztán a mutató alatti blokk ---
const collision: CollisionDetection = (args) => {
  // The reveal animates visually; its fixed hit area must not follow that animation.
  const trash = args.droppableContainers.find((container) => container.id === TRASH_ID && !container.disabled);
  if (trash && args.pointerCoordinates && args.pointerCoordinates.y >= window.innerHeight - 80) {
    return [{ id: TRASH_ID, data: { droppableContainer: trash, value: 1 } }];
  }
  const p = pointerWithin(args);
  return p.length ? p : closestCenter(args);
};

// --- A tábla ---------------------------------------------------------------------
export function SortableBoard({
  order,
  onChange,
  onRemove,
  onDragStart,
  blocks,
}: {
  order: Rows;
  onChange: (r: Rows) => void;
  onRemove: (id: string) => void;
  onDragStart?: () => void;
  blocks: Record<string, ReactNode>;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overlayW, setOverlayW] = useState<number | null>(null);
  const [trashVisible, setTrashVisible] = useState(false);
  const trashReady = useRef(false);
  const pointerY = useRef(0);
  const trashGate = useMemo(() => createTrashRevealGate((visible) => {
    trashReady.current = visible;
    setTrashVisible(visible);
  }), []);
  useEffect(() => () => trashGate.reset(), [trashGate]);
  useEffect(() => {
    if (activeId === null) return;
    // Screen coordinates stay accurate even when dragging auto-scrolls the page.
    const onMouseMove = (event: MouseEvent) => {
      pointerY.current = event.clientY;
      trashGate.update(event.clientY, window.innerHeight);
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) {
        pointerY.current = touch.clientY;
        trashGate.update(touch.clientY, window.innerHeight);
      }
    };
    document.addEventListener("mousemove", onMouseMove, true);
    document.addEventListener("touchmove", onTouchMove, true);
    return () => {
      document.removeEventListener("mousemove", onMouseMove, true);
      document.removeEventListener("touchmove", onTouchMove, true);
    };
  }, [activeId, trashGate]);
  const boardRef = useRef<HTMLDivElement>(null);
  const previousRects = useRef(new Map<string, DOMRect>());
  const visualRects = useRef(new Map<string, DOMRect>());
  const surfaceRects = useRef(new Map<string, DOMRect>());
  const dragGeometry = useRef({ width: 0, anchor: 0.5 });
  const [live, setLive] = useState<Rows | null>(null);
  const currentRows = useRef(order);
  const dragging = useRef<string | null>(null);
  const placementGate = useMemo(() => createPlacementGate(({ target, zone }) => {
    const active = dragging.current;
    if (!active) return;
    const next = moveTo(currentRows.current, active, target, zone);
    if (same(next, currentRows.current)) return;
    const elements = boardRef.current?.querySelectorAll<HTMLElement>("[data-block-id]");
    visualRects.current = new Map();
    surfaceRects.current = new Map();
    elements?.forEach((element) => {
      const id = element.dataset['blockId'];
      if (id) {
        visualRects.current.set(id, element.getBoundingClientRect());
        const surface = element.firstElementChild;
        if (surface) surfaceRects.current.set(id, surface.getBoundingClientRect());
      }
    });
    const destination = next.find((row) => row.includes(active));
    const boardWidth = boardRef.current?.getBoundingClientRect().width;
    if (boardWidth && destination) setOverlayW((boardWidth - (destination.length - 1) * 8) / destination.length);
    currentRows.current = next;
    setLive(next);
  }), []);
  useEffect(() => () => placementGate.reset(), [placementGate]);
  const start = useRef<{ x: number; y: number } | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 350, tolerance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
  );
  const cur = live ?? order;
  currentRows.current = cur;
  const rows = cur.map((r) => r.filter((k) => blocks[k])).filter((r) => r.length);
  const activeRow = rows.find((row) => activeId !== null && row.includes(activeId));
  const overlayNarrow = (activeRow?.length ?? 1) > 1;

  useLayoutEffect(() => {
    const elements = boardRef.current?.querySelectorAll<HTMLElement>("[data-block-id]");
    if (!elements) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nextRects = new Map<string, DOMRect>();
    for (const element of elements) {
      const id = element.dataset['blockId'];
      if (!id) continue;
      const previous = visualRects.current.get(id) ?? previousRects.current.get(id);
      element.getAnimations().forEach((animation) => animation.cancel());
      const rect = element.getBoundingClientRect();
      nextRects.set(id, rect);
      if (!previous || id === activeId || reducedMotion) continue;
      // Animate actual surface dimensions, never scale its text or inputs.
      const surface = element.firstElementChild;
      const oldSurface = surfaceRects.current.get(id);
      if (surface instanceof HTMLElement && oldSurface) {
        surface.getAnimations().forEach((animation) => animation.cancel());
        const nextSurface = surface.getBoundingClientRect();
        if (Math.abs(oldSurface.width - nextSurface.width) + Math.abs(oldSurface.height - nextSurface.height) > 1) {
          // Clip during resize so text never spills or flickers mid-animation.
          surface.style.overflow = "hidden";
          const resize = surface.animate([
            { width: `${oldSurface.width}px`, height: `${oldSurface.height}px` },
            { width: `${nextSurface.width}px`, height: `${nextSurface.height}px` },
          ], DRAG_MOTION);
          const release = () => { surface.style.overflow = ""; };
          resize.onfinish = release;
          resize.oncancel = release;
        }
      }
      const x = previous.left - rect.left;
      const y = previous.top - rect.top;
      if (Math.abs(x) + Math.abs(y) < 1) continue;
      element.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }],
        DRAG_MOTION,
      );
    }
    previousRects.current = nextRects;
    visualRects.current.clear();
    surfaceRects.current.clear();
    const activeElement = activeId ? Array.from(elements).find((element) => element.dataset['blockId'] === activeId) : undefined;
    if (activeElement) setOverlayW(activeElement.getBoundingClientRect().width);
  }, [live, order, activeId]);

  // --- Húzás kezdete, mozgása, vége ---
  const onStart = (e: DragStartEvent) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    onDragStart?.();
    const ev = e.activatorEvent as MouseEvent & TouchEvent;
    const t = ev.touches?.[0] ?? ev;
    start.current = { x: t.clientX, y: t.clientY };
    pointerY.current = t.clientY;
    trashGate.reset();
    trashGate.update(t.clientY, window.innerHeight);
    placementGate.reset();
    dragging.current = String(e.active.id);
    const source = Array.from(boardRef.current?.querySelectorAll<HTMLElement>("[data-block-id]") ?? [])
      .find((element) => element.dataset['blockId'] === String(e.active.id));
    const rect = e.active.rect.current.initial ?? source?.getBoundingClientRect();
    dragGeometry.current = {
      width: rect?.width ?? 0,
      anchor: rect ? Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width)) : 0.5,
    };
    setOverlayW(rect?.width ?? null);
    document.documentElement.classList.add("is-dragging");
    setActiveId(String(e.active.id));
    setLive(order);
    navigator.vibrate?.(15);
  };
  const onMove = (e: DragMoveEvent) => {
    const { active, over, delta } = e;
    if (!start.current) return;
    const x = start.current.x + delta.x, y = start.current.y + delta.y;
    if (over?.id === TRASH_ID) { placementGate.reset(); return; }
    // Hit-test settled geometry, never the animated or drag-start positions.
    const target = Array.from(previousRects.current).find(([id, rect]) =>
      id !== String(active.id) && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
    );
    if (!target) { placementGate.reset(); return; }
    const [targetId, r] = target;
    const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
    const previous = placementGate.current();
    const zone = placementZone(fx, fy, previous?.target === targetId ? previous.zone : undefined);
    placementGate.update({ target: targetId, zone });
  };
  const finish = () => { document.documentElement.classList.remove("is-dragging"); placementGate.reset(); dragging.current = null; trashGate.reset(); setActiveId(null); setLive(null); start.current = null; };
  const onEnd = (e: DragEndEvent) => {
    const final = currentRows.current;
    const shouldRemove = trashReady.current && pointerY.current >= window.innerHeight - 80 && pointerY.current <= window.innerHeight;
    finish();
    if (shouldRemove) {
      navigator.vibrate?.([20, 40, 20]);
      onRemove(String(e.active.id));
      return;
    }
    if (!same(final, order)) onChange(final);
  };

  // --- Megjelenítés: rács, lebegő másolat, kuka ---
  return (
    <DndContext id="board" autoScroll={false} sensors={sensors} collisionDetection={collision} onDragStart={onStart} onDragMove={onMove} onDragEnd={onEnd} onDragCancel={finish}>
      <SortableContext items={rows.flat()} strategy={() => null}>
        <div ref={boardRef} className="board-layout mt-3 grid grid-cols-6 items-start gap-2">
          {rows.flatMap((row, rowIndex) => row.map((k, columnIndex) => (
            <Item key={k} id={k} narrow={row.length > 1} row={rowIndex + 1} column={columnIndex * (6 / row.length) + 1} span={6 / row.length}>{blocks[k]}</Item>
          )))}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={DRAG_MOTION}>
        {activeId && blocks[activeId] ? (
          <div
            data-drag-preview
            style={{
              width: overlayW ?? undefined,
              marginLeft: (dragGeometry.current.width - (overlayW ?? dragGeometry.current.width)) * dragGeometry.current.anchor,
            }}
            className={"drag-lift drag-preview rounded-xl " + (activeId === "resVolume" || activeId === "resDensity" ? "glow-result " : activeId === "save" ? "glow-green " : "glow-violet ") + (overlayNarrow ? "board-2col " : "") + (isCompact(activeId) ? "size-compact" : "size-card")}
          >
            <PreviewContext.Provider value>{blocks[activeId]}</PreviewContext.Provider>
          </div>
        ) : null}
      </DragOverlay>
      <Trash visible={trashVisible} />
    </DndContext>
  );
}
