export const TRASH_REVEAL_DELAY_MS = 500;

export function isInTrashApproach(pointerY: number, viewportHeight: number) {
  return viewportHeight > 0 && pointerY >= viewportHeight * 0.8 && pointerY <= viewportHeight;
}

/** A continuous dwell is required; leaving or ending a drag cancels it. */
export function createTrashRevealGate(onVisible: (visible: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inside = false;
  const reset = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    inside = false;
    onVisible(false);
  };
  return {
    reset,
    update(pointerY: number, viewportHeight: number) {
      if (!isInTrashApproach(pointerY, viewportHeight)) {
        reset();
        return;
      }
      if (inside) return;
      inside = true;
      timer = setTimeout(() => {
        timer = undefined;
        onVisible(true);
      }, TRASH_REVEAL_DELAY_MS);
    },
  };
}