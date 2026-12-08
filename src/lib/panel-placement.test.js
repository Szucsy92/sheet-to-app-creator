import { test, expect } from "bun:test";
import { placePanel } from "./panel-placement";

const viewport = { left: 12, top: 28, right: 348, bottom: 628 };

test("top tab opens downward", () => {
  const p = placePanel({ left: 240, right: 348, top: 28, bottom: 72 }, viewport, 336, 240, { left: 12 });
  expect(p.up).toBe(false);
  expect(p.top).toBe(78);
  expect(p.left).toBe(12);
});

test("bottom tab opens upward", () => {
  const p = placePanel({ left: 12, right: 120, top: 584, bottom: 628 }, viewport, 336, 300);
  expect(p.up).toBe(true);
  expect(p.top).toBe(584 - 6 - 300);
  expect(p.top + 300).toBeLessThanOrEqual(584);
});

test("right tab aligns to its right edge, left tab to its left edge", () => {
  expect(placePanel({ left: 240, right: 348, top: 100, bottom: 144 }, viewport, 200, 100).left).toBe(148);
  expect(placePanel({ left: 12, right: 120, top: 100, bottom: 144 }, viewport, 200, 100).left).toBe(12);
});

test("flips when the preferred side is too small", () => {
  const p = placePanel({ left: 12, right: 120, top: 380, bottom: 424 }, viewport, 336, 300);
  expect(p.up).toBe(true);
  const q = placePanel({ left: 12, right: 120, top: 200, bottom: 244 }, viewport, 336, 400);
  expect(q.up).toBe(false);
  expect(q.top + Math.min(400, q.maxHeight)).toBeLessThanOrEqual(628);
});

test("oversized content is capped and scrolls, never leaves the screen", () => {
  const p = placePanel({ left: 200, right: 300, top: 300, bottom: 344 }, viewport, 500, 900);
  expect(p.width).toBe(336);
  expect(p.top).toBeGreaterThanOrEqual(28);
  expect(p.top + Math.min(900, p.maxHeight)).toBeLessThanOrEqual(628);
});

test("keyboard-shrunk viewport is respected", () => {
  const p = placePanel({ left: 12, right: 120, top: 400, bottom: 444 }, { ...viewport, top: 180, bottom: 420 }, 336, 300);
  expect(p.top).toBeGreaterThanOrEqual(180);
  expect(p.top + Math.min(300, p.maxHeight)).toBeLessThanOrEqual(420);
});

test("open panel keeps its direction while it still fits", () => {
  const p = placePanel({ left: 12, right: 120, top: 380, bottom: 424 }, viewport, 336, 150, { prevUp: false });
  expect(p.up).toBe(false);
});
