// The fireline: a head fire in the pines creeping west toward the
// cabins. Water knocks cells down; dry cells beside flame re-light.
import { makeRng, clamp } from "./random.js";
import { terrainHeight } from "./world.js";

export const CELL = 150;
export function buildFire(seed = 7, intensity = 1) {
  const rng = makeRng(seed * 31 + 5);
  const cells = [];
  for (let gx = 4; gx <= 15; gx++) for (let gz = -11; gz <= 11; gz++) {
    const x = gx * CELL + rng.range(-40, 40), z = gz * CELL + rng.range(-40, 40);
    const h = terrainHeight(x, z);
    if (h < 6) continue;
    const head = clamp(1 - Math.abs(gx - 8) / 7, 0, 1);   // hottest mid-slope
    cells.push({ x, z, h, heat: clamp((0.52 + head * 0.55) * intensity * rng.range(0.8, 1.12), 0, 1),
      wet: 0, phase: rng.range(0, 6.28) });
  }
  return cells;
}
export const fireLeft = (cells) =>
  cells.reduce((a, c) => a + c.heat, 0) / Math.max(1, cells.length);

export function stepFire(cells, cabins, dt, windKt) {
  const creep = dt * 0.0011 * (0.6 + windKt / 14);
  for (const c of cells) {
    if (c.wet > 0) { c.wet -= dt; c.heat = Math.max(0, c.heat - dt * 0.05); continue; }
    if (c.heat > 0.05 && c.heat < 1) c.heat = Math.min(1, c.heat + creep);
  }
  // The head fire spreads west into dry cells — unless a wet line
  // (doused ahead of the flames) blocks it. That is the whole game.
  for (const c of cells) {
    if (c.heat < 0.7 || c.wet > 0) continue;
    for (const o of cells) {
      if (o.wet > 0 || o.heat >= 0.7) continue;
      const d = Math.hypot(o.x - (c.x - 300), o.z - c.z);
      if (d < 230) o.heat = Math.min(0.85, o.heat + dt * 0.002 * (0.6 + windKt / 12));
    }
  }
  // Ember spots: hot cells throw sparks west, toward the cabins.
  for (const c of cells) {
    if (c.heat < 0.85 || c.wet > 0) continue;
    for (const o of cells) {
      if (o.heat > 0.02 || o.wet > 0) continue;
      const d = Math.hypot(o.x - (c.x - 260), o.z - c.z);
      if (d < 170) o.heat = Math.min(0.5, o.heat + dt * 0.01 * (windKt / 10));
    }
  }
  for (const cab of cabins) {
    if (!cab.alive) continue;
    let near = 0;
    for (const c of cells) {
      const d = Math.hypot(c.x - cab.x, c.z - cab.z);
      if (d < 950 && c.heat > 0.3) near = Math.max(near, c.heat * (1 - d / 950));
    }
    cab.heat = clamp(cab.heat + (near > 0.20 ? dt * 0.03 * (near - 0.20) : -dt * 0.02), 0, 1);
    if (cab.heat >= 1) cab.alive = false;
  }
}
export function douse(cells, x, z, radius, litres) {
  let knocked = 0;
  for (const c of cells) {
    const d = Math.hypot(c.x - x, c.z - z);
    if (d > radius) continue;
    const strength = (1 - d / radius) * clamp(litres / 3000, 0.4, 1.7);
    const before = c.heat;
    c.heat = Math.max(0, c.heat - strength);
    c.wet = Math.max(c.wet, before < 0.1 ? 90 : 26 * strength + 6); // wet line ahead holds 90s
    knocked += before - c.heat;
  }
  return knocked;
}
