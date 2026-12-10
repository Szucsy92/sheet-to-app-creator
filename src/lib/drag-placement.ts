// ============================================================================
// drag-placement.ts – Húzás közbeni célzóna
// ----------------------------------------------------------------------------
// Eldönti, hogy a húzott blokk a cél mellé (bal/jobb) vagy elé/mögé kerüljön,
// és a döntést késleltetés nélkül, villogásmentesen véglegesíti.
// ============================================================================
export type PlacementZone = "left" | "right" | "before" | "after";
export type Placement = { target: string; zone: PlacementZone };

/** Wide entry zones make side placement sensitive; a narrow exit band prevents flicker. */
export function placementZone(fx: number, fy: number, previous?: PlacementZone): PlacementZone {
  if (previous === "left" && fx < 0.42) return "left";
  if (previous === "right" && fx > 0.58) return "right";
  if (fx < 0.38) return "left";
  if (fx > 0.62) return "right";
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