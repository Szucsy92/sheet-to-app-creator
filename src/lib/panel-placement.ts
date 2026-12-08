type Bounds = { left: number; top: number; right: number; bottom: number };

/** Fit the measured panel inside the visible, safe viewport, independent of its row. */
export function placePanel(anchor: Bounds, viewport: Bounds, width: number, height: number, preferredLeft: number) {
  const gap = 8;
  const fittedWidth = Math.min(width, Math.max(0, viewport.right - viewport.left));
  const maxHeight = Math.max(0, viewport.bottom - viewport.top);
  const fittedHeight = Math.min(height, maxHeight);
  const below = viewport.bottom - anchor.bottom - gap;
  const above = anchor.top - viewport.top - gap;
  const up = below < fittedHeight && above > below;
  const idealTop = up ? anchor.top - gap - fittedHeight : anchor.bottom + gap;
  return {
    left: Math.max(viewport.left, Math.min(preferredLeft, viewport.right - fittedWidth)),
    top: Math.max(viewport.top, Math.min(idealTop, viewport.bottom - fittedHeight)),
    width: fittedWidth,
    maxHeight,
    up,
  };
}