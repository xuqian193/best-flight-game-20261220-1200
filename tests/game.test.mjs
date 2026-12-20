import test from "node:test";
import assert from "node:assert/strict";
import { GAME } from "../game/src/config.js";
import { buildWorld, terrainHeight, overLake } from "../game/src/world.js";
import { newPlane, stepFlight, stallKt, speedKt, tankCap } from "../game/src/flight-model.js";
import { buildFire, fireLeft, douse, stepFire } from "../game/src/fireline.js";
import { scoopState, stepScoop, predictLanding, releaseDrop } from "../game/src/scoop-and-drop.js";

const idle = { roll: 0, pitch: 0, throttle: 0, gear: false, flaps: false };
test("valley: lake west, ridges east, 8 cabins", () => {
  assert.ok(overLake(GAME.lake.x, GAME.lake.z));
  assert.ok(terrainHeight(2600, 0) > terrainHeight(300, 0));
  assert.equal(buildWorld(7).cabins.length, 8);
});
test("full tank raises the stall; props refit lowers it", () => {
  const p = newPlane();
  const empty = stallKt(p, new Set());
  p.water = 6000;
  assert.ok(stallKt(p, new Set()) > empty + 15);
  assert.ok(stallKt(p, new Set(["props"])) < stallKt(p, new Set()));
});
test("scoop window needs lake, low, slow, level; fills and drags", () => {
  const p = newPlane();
  Object.assign(p, { x: GAME.lake.x, z: 0, altM: 12, speedMs: 44, roll: 0 });
  assert.ok(scoopState(p, new Set()).inWindow);
  const before = p.speedMs;
  for (let i = 0; i < 60; i++) stepScoop(p, 1 / 60, new Set());
  assert.ok(p.water > 1200 && p.speedMs < before);
  p.altM = 300; assert.ok(!scoopState(p, new Set()).inWindow);
});
test("drop lands ahead and downwind of release", () => {
  const p = newPlane();
  Object.assign(p, { x: 0, z: 0, altM: 320, heading: 90, speedMs: 54, water: 6000 });
  const land = predictLanding(p, { kt: 12, from: 270 }); // wind blows east
  assert.ok(land.x > 150, `lead east ${land.x}`);
  const d = releaseDrop(p, { kt: 12, from: 270 }, new Set());
  assert.equal(p.water, 0); assert.equal(d.litres, 6000);
});
test("water knocks fire down; foam widens the wet radius", () => {
  const fire = buildFire(13, 1);
  const before = fireLeft(fire);
  const hot = fire.reduce((a, c) => (c.heat > a.heat ? c : a));
  douse(fire, hot.x, hot.z, 190, 6000);
  assert.ok(fireLeft(fire) < before);
  const p = newPlane(); p.water = 6000;
  assert.ok(releaseDrop(p, { kt: 0, from: 0 }, new Set(["foam"])).radius > 190);
});
test("fire creeps and threatens cabins over time", () => {
  const fire = buildFire(7, 1), world = buildWorld(7);
  const before = fireLeft(fire);
  for (let i = 0; i < 600; i++) stepFire(fire, world.cabins, 1, 14);
  assert.ok(fireLeft(fire) >= before * 0.9);
});
test("flight: throttle climbs, bank turns, fuel burns", () => {
  const p = newPlane();
  const h0 = p.heading, f0 = p.fuel;
  for (let i = 0; i < 240; i++)
    stepFlight(p, { ...idle, roll: 1, pitch: 0.5, throttle: 1 }, 1 / 60, new Set());
  assert.notEqual(Math.round(p.heading), Math.round(h0));
  assert.ok(p.fuel < f0);
  assert.ok(speedKt(p) > 40);
});
test("contracts escalate wind and goal; refits priced", () => {
  for (let i = 1; i < GAME.contracts.length; i++) {
    assert.ok(GAME.contracts[i].windKt >= GAME.contracts[i - 1].windKt);
    assert.ok(GAME.contracts[i].goal > GAME.contracts[i - 1].goal);
  }
  assert.equal(GAME.refits.length, 4);
  assert.equal(tankCap(new Set(["tank"])), 8137);
});
test("deterministic world and fire per seed", () => {
  assert.deepEqual(buildWorld(7).cabins, buildWorld(7).cabins);
  assert.equal(fireLeft(buildFire(13, 1)), fireLeft(buildFire(13, 1)));
});
test("every contract starts with more fire than its goal allows", () => {
  GAME.contracts.forEach((c, i) => {
    const left = fireLeft(buildFire(7 + i * 3, 1.16 + i * 0.07));
    assert.ok(left > 1 - c.goal + 0.05, `contract ${i + 1} left ${left}`);
  });
});
test("one full drop knocks several points off the fire", () => {
  const fire = buildFire(10, 1.16);
  const before = fireLeft(fire);
  const hot = fire.reduce((a, c) => (c.heat > a.heat ? c : a));
  douse(fire, hot.x, hot.z, 430, 6137);
  assert.ok(before - fireLeft(fire) > 0.035, `drop ${(before - fireLeft(fire)) * 100} pts`);
});
test("cabins heat up when the head fire is left alone", () => {
  const fire = buildFire(7, 1.3), world = buildWorld(7);
  for (let i = 0; i < 900; i++) stepFire(fire, world.cabins, 1, 16);
  assert.ok(world.cabins.some((c) => c.heat > 0.2 || !c.alive));
});
test("full tank still flies above its stall at full throttle", () => {
  const p = newPlane();
  Object.assign(p, { water: 6137, throttle: 1, speedMs: 46, altM: 300 });
  for (let i = 0; i < 600; i++) stepFlight(p, { ...idle, throttle: 1 }, 1 / 60, new Set());
  assert.ok(speedKt(p) > stallKt(p, new Set()), `${speedKt(p)} vs ${stallKt(p, new Set())}`);
});
