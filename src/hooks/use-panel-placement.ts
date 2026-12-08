import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { placePanel } from "@/lib/panel-placement";

export function usePanelPlacement(open: boolean, anchorRef: RefObject<HTMLDivElement | null>, panelRef: RefObject<HTMLDivElement | null>, fullWidth = false) {
  const [placement, setPlacement] = useState<ReturnType<typeof placePanel> | null>(null);
  useLayoutEffect(() => {
    if (!open) { setPlacement(null); return; }
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    let frame = 0;
    const measure = () => {
      const visual = window.visualViewport;
      const shell = document.querySelector(".app-shell");
      const safe = shell ? getComputedStyle(shell) : null;
      const inset = (value: string | undefined) => Math.max(8, Number.parseFloat(value ?? "0") || 0);
      const left = (visual?.offsetLeft ?? 0) + inset(safe?.paddingLeft);
      const top = (visual?.offsetTop ?? 0) + inset(safe?.paddingTop);
      const viewport = {
        left, top,
        right: (visual?.offsetLeft ?? 0) + (visual?.width ?? window.innerWidth) - inset(safe?.paddingRight),
        bottom: (visual?.offsetTop ?? 0) + (visual?.height ?? window.innerHeight) - inset(safe?.paddingBottom),
      };
      const rect = anchor.getBoundingClientRect();
      const board = anchor.closest(".board-layout")?.getBoundingClientRect();
      const width = Math.min(fullWidth ? (board?.width ?? 310) : 310, Math.max(0, viewport.right - left));
      // Measure at the final width before deciding which side can accommodate the content.
      panel.style.width = `${width}px`;
      panel.style.maxHeight = `${Math.max(0, viewport.bottom - top)}px`;
      const next = placePanel(rect, viewport, width, panel.offsetHeight, fullWidth ? (board?.left ?? rect.left) : rect.left);
      next.left -= rect.left;
      next.top -= rect.top;
      setPlacement((old) => old && Object.keys(next).every((key) => old[key as keyof typeof old] === next[key as keyof typeof next]) ? old : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    observer.observe(panel);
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
  }, [open, anchorRef, panelRef, fullWidth]);
  const style: CSSProperties = placement ? { left: placement.left, top: placement.top, width: placement.width, maxHeight: placement.maxHeight } : { visibility: "hidden" };
  return { style, up: placement?.up ?? false };
}