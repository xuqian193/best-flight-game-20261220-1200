// Scoop and drop: fill on the step low over the lake, then let go
// early — the plume keeps your speed, falls, and drifts with the wind.
import { GAME } from "./config.js";
import { clamp } from "./random.js";
import { altFt, speedKt, tankCap } from "./flight-model.js";
import { overLake, terrainHeight } from "./world.js";

export function scoopState(p, refits) {
  const inWindow = overLake(p.x, p.z)
    && altFt(p) <= GAME.scoop.maxAltFt
    && speedKt(p) >= GAME.scoop.minKt && speedKt(p) <= GAME.scoop.maxKt
    && Math.abs(p.roll) < 14;
  return { inWindow, full: p.water >= tankCap(refits) - 1,
    why: !overLake(p.x, p.z) ? "get over the lake"
      : altFt(p) > GAME.scoop.maxAltFt ? "descend under 95 ft"
      : speedKt(p) > GAME.scoop.maxKt ? "slow under 115 kt"
      : speedKt(p) < GAME.scoop.minKt ? "speed up past 68 kt"
      : Math.abs(p.roll) >= 14 ? "wings level" : "hold SPACE — scooping" };
}
export function stepScoop(p, dt, refits) {
  const rate = GAME.scoop.fillPerSec * (refits.has("scoop") ? 1.6 : 1);
  p.water = Math.min(tankCap(refits), p.water + rate * dt);
  p.speedMs = Math.max(30, p.speedMs - dt * 2.6);   // probes drag hard
  p.hull = Math.max(0, p.hull - dt * 0.55);          // hull takes a beating
}
// Where the plume will actually land if released now (the lead point).
export function predictLanding(p, wind) {
  const fall = Math.max(0.4, (p.altM - terrainHeight(p.x, p.z)) / GAME.drop.fallRate);
  const rad = p.heading * Math.PI / 180;
  const windRad = (wind.from + 180) * Math.PI / 180;
  const windMs = wind.kt * 0.514;
  return {
    x: p.x + Math.sin(rad) * p.speedMs * fall * 0.72 + Math.sin(windRad) * windMs * fall,
    z: p.z - Math.cos(rad) * p.speedMs * fall * 0.72 - Math.cos(windRad) * windMs * fall,
    fallSec: fall,
    driftM: Math.round(windMs * fall),
    leadM: Math.round(p.speedMs * fall * 0.72),
  };
}
export function releaseDrop(p, wind, refits) {
  const litres = p.water; p.water = 0;
  const land = predictLanding(p, wind);
  return { ...land, litres, t: 0, fall: land.fallSec, fromX: p.x, fromZ: p.z, fromAlt: p.altM,
    radius: GAME.drop.radius * (refits.has("foam") ? 1.45 : 1)
      * clamp(litres / 6000, 0.55, 1.2), done: false };
}
