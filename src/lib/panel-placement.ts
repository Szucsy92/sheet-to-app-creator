// ============================================================================
// panel-placement.ts – Lenyíló fül ablakának elhelyezése
// ----------------------------------------------------------------------------
// Tiszta függvény (DOM nélkül): a fül és a látható képernyő mérete alapján
// megadja az ablak helyét, szélességét, max. magasságát és nyitási irányát.
// ============================================================================
export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Placement = { left: number; top: number; width: number; maxHeight: number; up: boolean; originX: number };

const GAP = 6;
/** Ennél kevesebb hely mellett a fül inkább a képernyőn belül, a fület is takarva nyílik meg. */
const MIN_SPACE = 140;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));

/**
 * A lenyíló fül ablakának helye a látható, biztonságos képernyőrészen belül.
 * - Irány: a képernyő alsó felében lévő fül felfelé, a felső felében lévő lefelé nyílik;
 *   ha arra nem fér el, de a másik oldalon igen, átfordul. Nyitva maradva (prevUp) csak akkor fordul,
 *   ha a tartalom nőtt és a másik oldalon kifér, így nem ugrál.
 * - Vízszintesen: `left` megadásával oda igazodik (pl. a tábla bal széle), különben a jobb oldali fül
 *   jobbra, a bal oldali balra igazítva nyílik.
 * - A magasság a választott oldalon lévő helyre korlátozódik; ami nem fér ki, az görgethető.
 */
export function placePanel(
  anchor: Bounds,
  viewport: Bounds,
  width: number,
  height: number,
  opts: { left?: number | undefined; prevUp?: boolean | undefined } = {},
): Placement {
  const screenW = Math.max(0, viewport.right - viewport.left);
  const screenH = Math.max(0, viewport.bottom - viewport.top);
  const w = Math.min(width, screenW);
  const cx = (anchor.left + anchor.right) / 2;
  const cy = (anchor.top + anchor.bottom) / 2;
  const idealLeft = opts.left ?? (cx > (viewport.left + viewport.right) / 2 ? anchor.right - w : anchor.left);
  const left = clamp(idealLeft, viewport.left, viewport.right - w);

  const below = Math.min(screenH, viewport.bottom - anchor.bottom - GAP);
  const above = Math.min(screenH, anchor.top - viewport.top - GAP);
  const preferUp = opts.prevUp ?? cy > (viewport.top + viewport.bottom) / 2;
  const pref = preferUp ? above : below;
  const other = preferUp ? below : above;
  let up = preferUp;
  if (height > pref && (height <= other || (opts.prevUp === undefined && other > pref))) up = !preferUp;

  let space = up ? above : below;
  if (space < Math.min(height, MIN_SPACE)) space = screenH; // egyik oldalon sincs elég hely: képernyőn belül, takarva
  const h = Math.min(height, space);
  const top = clamp(up ? anchor.top - GAP - h : anchor.bottom + GAP, viewport.top, viewport.bottom - h);

  return { left, top, width: w, maxHeight: Math.max(0, space), up, originX: clamp(cx - left, 0, w) };
}
