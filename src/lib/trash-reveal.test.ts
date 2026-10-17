import { describe, expect, test } from "bun:test";
import { createTrashRevealGate, isInTrashApproach, TRASH_REVEAL_DELAY_MS } from "./trash-reveal";

describe("deletion-zone approach", () => {
  test("only the bottom fifth qualifies", () => {
    expect(isInTrashApproach(799, 1000)).toBe(false);
    expect(isInTrashApproach(800, 1000)).toBe(true);
    expect(isInTrashApproach(1000, 1000)).toBe(true);
    expect(isInTrashApproach(1001, 1000)).toBe(false);
  });

  test("requires a continuous 500 ms dwell", async () => {
    expect(TRASH_REVEAL_DELAY_MS).toBe(500);
    let visible = false;
    const gate = createTrashRevealGate((next) => { visible = next; });
    gate.update(900, 1000);
    await Bun.sleep(300);
    expect(visible).toBe(false);
    gate.update(950, 1000);
    await Bun.sleep(230);
    expect(visible).toBe(true);
    gate.reset();
    expect(visible).toBe(false);
  });

  test("leaving the fifth or ending a drag cancels the pending reveal", async () => {
    let visible = false;
    const gate = createTrashRevealGate((next) => { visible = next; });
    gate.update(900, 1000);
    await Bun.sleep(100);
    gate.update(700, 1000);
    await Bun.sleep(450);
    expect(visible).toBe(false);
    gate.update(900, 1000);
    gate.reset();
    await Bun.sleep(530);
    expect(visible).toBe(false);
  });
});