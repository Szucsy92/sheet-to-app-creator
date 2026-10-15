import { useEffect, useState, type ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const ORDER_KEY = "suruseg-atszamito-layout";
export const DEFAULT_ORDER = ["tabs", "density", "volume", "temp", "resDensity", "resVolume", "save"];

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
  useEffect(() => {
    try {
      const raw = localStorage.getItem(ORDER_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as string[];
      const valid = saved.filter((k) => DEFAULT_ORDER.includes(k));
      setOrder([...valid, ...DEFAULT_ORDER.filter((k) => !valid.includes(k))]);
    } catch {
      /* ignore */
    }
  }, []);
  const saveOrder = (o: string[]) => {
    setOrder(o);
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(o));
    } catch {
      /* ignore */
    }
  };
  const resetOrder = () => saveOrder(DEFAULT_ORDER);
  return { order, saveOrder, resetOrder };
}

function Item({ id, children, wide }: { id: string; children: ReactNode; wide?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    transition: { duration: 320, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      tabIndex={-1}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 60 : id === "tabs" ? 40 : undefined,
        position: "relative",
        touchAction: "manipulation",
      }}
      className={
        "bounce-focus rounded-xl outline-none transition-[box-shadow,scale] duration-200 " +
        (wide ? "col-span-2 " : "") +
        (isDragging ? "scale-[1.04] drag-lift" : "")
      }
    >
      {children}
    </div>
  );
}

export function SortableBoard({
  order,
  onChange,
  blocks,
  columns = 1,
}: {
  columns?: 1 | 2;
  order: string[];
  onChange: (o: string[]) => void;
  blocks: Record<string, ReactNode>;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 350, tolerance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
  );
  const visible = order.filter((k) => blocks[k]);
  const onEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    onChange(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={() => navigator.vibrate?.(15)}
      onDragEnd={onEnd}
    >
      <SortableContext items={visible} strategy={rectSortingStrategy}>
        <div className={"mt-3 grid gap-2 " + (columns === 2 ? "board-2col grid-cols-2" : "grid-cols-1")}>
          {visible.map((k) => (
            <Item key={k} id={k} wide={columns === 2 && (k === "tabs" || k === "save")}>
              {blocks[k]}
            </Item>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
