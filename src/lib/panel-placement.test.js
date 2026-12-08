import { test, expect } from "bun:test";
import { placePanel } from "./panel-placement";

const viewport = { left: 12, top: 28, right: 348, bottom: 578 };
test("top tab opens below within the screen", () => {
  const p = placePanel({ left: 240, right: 348, top: 28, bottom: 62 }, viewport, 310, 240, 240);
  expect(p.up).toBe(false);
  expect(p.top).toBe(70);
  expect(p.left).toBe(38);
});
test("bottom tab opens above within the screen", () => {
  const p = placePanel({ left: 12, right: 120, top: 544, bottom: 578 }, viewport, 310, 320, 12);
  expect(p.up).toBe(true);
  expect(p.top).toBe(216);
});
test("oversized content is capped to the safe viewport", () => {
  const p = placePanel({ left: 200, right: 300, top: 300, bottom: 334 }, viewport, 500, 900, 200);
  expect(p.width).toBe(336);
  expect(p.maxHeight).toBe(550);
  expect(p.top).toBe(28);
  expect(p.left).toBe(12);
});
test("keyboard and scrolled visual viewport bounds remain respected", () => {
  const p = placePanel({ left: 12, right: 120, top: 400, bottom: 434 }, { ...viewport, top: 180, bottom: 420 }, 310, 300, 12);
  expect(p.top).toBe(180);
  expect(p.maxHeight).toBe(240);
});