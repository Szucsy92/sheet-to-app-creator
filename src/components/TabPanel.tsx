// ============================================================================
// TabPanel.tsx – Lenyíló fül (Termék, Előzmények)
// ----------------------------------------------------------------------------
// A fül gombja a táblán marad, az ablaka a body-ba kerül (portal, position: fixed),
// így semmilyen blokk, animáció vagy vágás nem takarhatja el.
// Részek: PreviewContext (húzás közbeni másolat) · safeViewport (látható terület)
//         · TabPanel (elhelyezés, bezárás kattintásra/Esc-re, megjelenítés).
// Az elhelyezést a lib/panel-placement.ts placePanel függvénye számolja.
// ============================================================================
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { placePanel, type Bounds, type Placement } from "@/lib/panel-placement";

// --- Húzás közbeni másolat ---------------------------------------------------
/** A húzás közbeni lebegő másolatban a fülek ablaka sosem nyílik meg (és nem veszi el a valódi fül refjeit). */
export const PreviewContext = createContext(false);

// --- Látható terület -------------------------------------------------------------
/** A látható képernyő (billentyűzet és nagyítás után) a készülék sávjai nélkül. */
function safeViewport(): Bounds {
  const visual = window.visualViewport;
  const shell = document.querySelector(".app-shell");
  const css = shell ? getComputedStyle(shell) : null;
  const inset = (v: string | undefined) => Math.max(8, Number.parseFloat(v ?? "0") || 0);
  const x = visual?.offsetLeft ?? 0;
  const y = visual?.offsetTop ?? 0;
  return {
    left: x + inset(css?.paddingLeft),
    top: y + inset(css?.paddingTop),
    right: x + (visual?.width ?? window.innerWidth) - inset(css?.paddingRight),
    bottom: y + (visual?.height ?? window.innerHeight) - inset(css?.paddingBottom),
  };
}

const same = (a: Placement, b: Placement) =>
  (Object.keys(a) as (keyof Placement)[]).every((k) => (typeof a[k] === "number" ? Math.abs((a[k] as number) - (b[k] as number)) < 0.5 : a[k] === b[k]));

// a fül ablakában történő érintés/hosszú nyomás ne indítsa a blokk húzását
const stop = (e: SyntheticEvent) => e.stopPropagation();

// --- A fül -------------------------------------------------------------------------
/**
 * Lenyíló fül: a gomb a táblán marad, az ablaka a body-ba kerül (fixed), így semmilyen blokk,
 * animáció vagy vágás nem takarhatja el, bárhová kerül is a fül.
 */
export function TabPanel({
  open,
  onOpenChange,
  label,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: ReactNode;
  title: string;
  children: ReactNode;
}) {
  const preview = useContext(PreviewContext);
  const show = open && !preview;
  const id = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const change = useRef(onOpenChange);
  change.current = onOpenChange;

  // elhelyezés: nyitáskor, méretváltozáskor, görgetéskor és billentyűzet megjelenésekor
  useLayoutEffect(() => {
    if (!show) {
      setPlacement(null);
      return;
    }
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    const content = contentRef.current;
    if (!anchor || !panel || !content) return;
    let frame = 0;
    let prevUp: boolean | undefined;
    const measure = () => {
      if (!anchor.isConnected) return;
      const viewport = safeViewport();
      const board = anchor.closest(".board-layout")?.getBoundingClientRect();
      const width = Math.min(board?.width ?? 384, viewport.right - viewport.left);
      // a végső szélességen mérjük a tartalmat, mielőtt eldől, merre fér el
      panel.style.width = `${width}px`;
      const frameH = panel.offsetHeight - panel.clientHeight; // keret
      const next = placePanel(anchor.getBoundingClientRect(), viewport, width, content.offsetHeight + frameH, { left: board?.left, prevUp });
      prevUp = next.up;
      setPlacement((old) => (old && same(old, next) ? old : next));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(content);
    observer.observe(anchor);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
    };
  }, [show]);

  // máshová érintve vagy Esc-re bezárul
  useEffect(() => {
    if (!show) return;
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      change.current(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") change.current(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [show]);

  const up = placement?.up ?? false;
  return (
    <div ref={anchorRef} className="relative">
      <Button
        variant="ghost"
        type="button"
        aria-expanded={show}
        aria-controls={show ? id : undefined}
        onClick={() => onOpenChange(!open)}
        className="h-auto min-w-0 flex w-full cursor-pointer items-center justify-between gap-1 rounded-xl border glass px-3 py-2 text-[12px] text-muted-foreground shadow-sm"
      >
        <span className="min-w-0 truncate">{label}</span>
        <span aria-hidden className={"shrink-0 transition-transform duration-200 " + (show && !up ? "rotate-180" : "")}>
          ▾
        </span>
      </Button>
      {show &&
        createPortal(
          <div
            ref={panelRef}
            id={id}
            role="dialog"
            aria-label={title}
            data-panel
            onPointerDown={stop}
            onMouseDown={stop}
            onTouchStart={stop}
            onContextMenu={stop}
            style={
              placement
                ? {
                    left: placement.left,
                    top: placement.top,
                    width: placement.width,
                    maxHeight: placement.maxHeight,
                    transformOrigin: `${placement.originX}px ${up ? "100%" : "0%"}`,
                  }
                : { left: 0, top: 0, visibility: "hidden" }
            }
            className="tab-panel fixed z-[60] overflow-y-auto overscroll-contain rounded-xl border glass-strong shadow-xl animate-in fade-in-0 zoom-in-95 duration-150"
          >
            <div ref={contentRef} className="p-2">
              {children}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
