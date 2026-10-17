import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { createTrashRevealGate, isInTrashApproach, TRASH_REVEAL_DELAY_MS } from "./trash-reveal";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("deletion-zone approach", () => {
  test("only the bottom fifth qualifies", () => {
    assert.equal(isInTrashApproach(799, 1000), false);
    assert.equal(isInTrashApproach(800, 1000), true);
    assert.equal(isInTrashApproach(1000, 1000), true);
    assert.equal(isInTrashApproach(1001, 1000), false);
  });

  test("requires a continuous 500 ms dwell", async () => {
    assert.equal(TRASH_REVEAL_DELAY_MS, 500);
    let visible = false;
    const gate = createTrashRevealGate((next) => { visible = next; });
    gate.update(900, 1000);
    await sleep(300);
    assert.equal(visible, false);
    gate.update(950, 1000);
    await sleep(230);
    assert.equal(visible, true);
    gate.reset();
    assert.equal(visible, false);
  });

  test("leaving the fifth or ending a drag cancels the pending reveal", async () => {
    let visible = false;
    const gate = createTrashRevealGate((next) => { visible = next; });
    gate.update(900, 1000);
    await sleep(100);
    gate.update(700, 1000);
    await sleep(450);
    assert.equal(visible, false);
    gate.update(900, 1000);
    gate.reset();
    await sleep(530);
    assert.equal(visible, false);
  });
});