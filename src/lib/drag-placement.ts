export type PlacementZone = "left" | "right" | "before" | "after";
export type Placement = { target: string; zone: PlacementZone };

/** Separate entry and exit thresholds prevent side-boundary flicker. */
export function placementZone(fx: number, fy: number, previous?: PlacementZone): PlacementZone {
  if (previous === "left" && fx < 0.45) return "left";
  if (previous === "right" && fx > 0.55) return "right";
  if (fx < 0.32) return "left";
  if (fx > 0.68) return "right";
  return fy < 0.5 ? "before" : "after";
}

/** Commit deliberate placement even when the pointer stops moving. */
export function createPlacementGate(commit: (placement: Placement) => void, delay = 0) {
  let candidate: Placement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const reset = () => {
    clearTimeout(timer);
    timer = undefined;
    candidate = undefined;
  };
  return {
    reset,
    current: () => candidate,
    update(next: Placement) {
      if (candidate?.target === next.target && candidate.zone === next.zone) return;
      reset();
      candidate = next;
      if (delay === 0) { commit(next); return; }
      timer = setTimeout(() => { timer = undefined; commit(next); }, delay);
    },
  };
}