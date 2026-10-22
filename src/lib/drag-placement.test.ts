import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createPlacementGate, placementZone } from "./drag-placement";

test("row movement commits immediately and does not repeat while held stationary", () => {
  const committed: string[] = [];
  const gate = createPlacementGate((p) => committed.push(p.target));
  gate.update({ target: "volume", zone: "before" });
  assert.deepEqual(committed, ["volume"]);
  gate.update({ target: "volume", zone: "before" });
  assert.deepEqual(committed, ["volume"]);
});

test("side placement remains stable near either entry boundary", () => {
  assert.equal(placementZone(0.2, 0.3), "left");
  assert.equal(placementZone(0.3, 0.3, "left"), "left");
  assert.equal(placementZone(0.48, 0.3, "left"), "before");
  assert.equal(placementZone(0.8, 0.7), "right");
  assert.equal(placementZone(0.7, 0.7, "right"), "right");
  assert.equal(placementZone(0.52, 0.7, "right"), "after");
  assert.equal(placementZone(0.3, 0.5), "left");
  assert.equal(placementZone(0.7, 0.5), "right");
  assert.equal(placementZone(0.35, 0.5), "left");
  assert.equal(placementZone(0.65, 0.5), "right");
  assert.equal(placementZone(0.41, 0.3, "left"), "left");
  assert.equal(placementZone(0.59, 0.7, "right"), "right");
});

test("stationary placement commits once and a changed destination cancels the old one", async () => {
  const committed: string[] = [];
  const gate = createPlacementGate((p) => committed.push(p.target), 30);
  gate.update({ target: "old", zone: "left" });
  gate.update({ target: "new", zone: "right" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  gate.update({ target: "new", zone: "right" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(committed, ["new"]);
  gate.update({ target: "cancelled", zone: "left" });
  gate.reset();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(committed, ["new"]);
});