import { useEffect, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable } from "@dnd-kit/sortable";

const ORDER_KEY = "suruseg-atszamito-layout";
const HIDDEN_KEY = "suruseg-atszamito-hidden";
export const DEFAULT_ORDER = ["product", "history", "density", "volume", "temp", "resDensity", "resVolume", "save", "install"];
const UNDELETABLE: string[] = [];
const COMPACT = ["product", "history", "save", "install"];
const TRASH_ID = "__trash__";

const COLS_KEY = "suruseg-atszamito-cols";
export function useColumns() {
  const [cols, setCols] = useState<1 | 2>(1);
  useEffect(() => {
    if (localStorage.getItem(COLS_KEY) === "2") setCols(2);
  }, []);
  const toggle = () => {
    const n = cols === 1 ? 2 : 1;
    setCols(n);
    try { localStorage.setItem(COLS_KEY, String(n)); } catch { /* ignore */ }
  };
  return { cols, toggle };
}

export function useBlockOrder() {
  const [order, setOrder] = useState<string[]>(DEFAULT_ORDER);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(ORDER_KEY);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (Array.isArray(saved)) {
          const migrated = saved.flatMap((k) => (k === "tabs" ? ["product", "history"] : [k]));
          const valid = [...new Set(migrated.filter((k): k is string => typeof k === "string" && DEFAULT_ORDER.includes(k)))];
          setOrder([...valid, ...DEFAULT_ORDER.filter((k) => !valid.includes(k))]);
        }
      }
      const h: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
      if (Array.isArray(h)) setHidden(h.filter((k): k is string => typeof k === "string" && !UNDELETABLE.includes(k)));
    } catch {
      /* ignore */
    }
  }, []);
  const saveOrder = (o: string[]) => {
    setOrder(o);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(o)); } catch { /* ignore */ }
  };
  const saveHidden = (h: string[]) => {
    setHidden(h);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(h)); } catch { /* ignore */ }
  };
  const hide = (id: string) => {
    if (!UNDELETABLE.includes(id) && !hidden.includes(id)) saveHidden([...hidden, id]);
  };
  const resetOrder = () => {
    saveOrder(DEFAULT_ORDER);
    saveHidden([]);
  };
  return { order, hidden, saveOrder, hide, resetOrder };
}

function Item({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging, isOver } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      tabIndex={-1}
      style={{
        zIndex: id === "product" || id === "history" ? 40 : undefined,
        position: "relative",
        touchAction: "manipulation",
      }}
      className={
        (COMPACT.includes(id) ? "size-compact " : "size-card ") +
        "board-item bounce-focus min-w-0 rounded-xl outline-none transition-[opacity,box-shadow] duration-200 " +
        (isDragging ? "opacity-30" : "") +
        (isOver && !isDragging ? " drop-target" : "")
      }
    >
      {children}
    </div>
  );
}

function Trash({ visible }: { visible: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: TRASH_ID });
  return (
    <div
      ref={setNodeRef}
      aria-hidden={!visible}
      className={
        "trash-zone fixed inset-x-0 bottom-0 z-[70] flex h-20 items-center justify-center gap-2 text-sm font-semibold transition-all duration-300 " +
        (visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0") +
        (isOver ? " trash-over" : "")
      }
    >
      Elengedve eltávolítás
    </div>
  );
}

export function SortableBoard({
  order,
  onChange,
  onRemove,
  blocks,
  columns = 1,
}: {
  columns?: 1 | 2;
  order: string[];
  onChange: (o: string[]) => void;
  onRemove: (id: string) => void;
  blocks: Record<string, ReactNode>;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 350, tolerance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
  );
  const [live, setLive] = useState<string[] | null>(null);
  const cur = live ?? order;
  const visible = cur.filter((k) => blocks[k]);
  const onOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over || over.id === TRASH_ID || active.id === over.id) return;
    const a = cur.indexOf(String(active.id)), b = cur.indexOf(String(over.id));
    if (a < 0 || b < 0) return;
    navigator.vibrate?.(5);
    setLive(arrayMove(cur, a, b));
  };
  const onStart = (e: DragStartEvent) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setActiveId(String(e.active.id));
    setLive(order);
    navigator.vibrate?.(15);
  };
  const onEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    const final = live ?? order;
    setLive(null);
    if (over?.id === TRASH_ID) {
      navigator.vibrate?.([20, 40, 20]);
      onRemove(String(active.id));
      return;
    }
    if (final !== order) onChange(final);
  };
  const render = (list: string[]) => list.map((k) => <Item key={k} id={k}>{blocks[k]}</Item>);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onStart}
      onDragOver={onOver}
      onDragEnd={onEnd}
      onDragCancel={() => { setActiveId(null); setLive(null); }}
    >
      <SortableContext items={visible} strategy={() => null}>
        {columns === 2 ? (
          <div className="board-2col mt-3 grid grid-cols-2 items-start gap-2">
            <div className="flex min-w-0 flex-col gap-2">{render(visible.filter((_, i) => i % 2 === 0))}</div>
            <div className="flex min-w-0 flex-col gap-2">{render(visible.filter((_, i) => i % 2 === 1))}</div>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">{render(visible)}</div>
        )}
      </SortableContext>
      <DragOverlay dropAnimation={{ duration: 280, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
        {activeId && blocks[activeId] ? (
          <div className={"drag-lift scale-[1.04] rounded-xl " + (COMPACT.includes(activeId) ? "size-compact" : "size-card") + (columns === 2 ? " board-2col" : "")}>
            {blocks[activeId]}
          </div>
        ) : null}
      </DragOverlay>
      <Trash visible={activeId !== null && !UNDELETABLE.includes(activeId)} />
    </DndContext>
  );
}
