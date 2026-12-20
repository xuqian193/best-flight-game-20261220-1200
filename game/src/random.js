// Seeded RNG so every screenshot and test run sees the same valley.
export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return {
    next() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
    range(a, b) { return a + this.next() * (b - a); },
    int(a, b) { return Math.floor(this.range(a, b + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapDeg = (d) => ((d % 360) + 360) % 360;
export function angDiff(a, b) { let d = wrapDeg(a - b); return d > 180 ? d - 360 : d; }
export const FT = 3.28084, KT = 1.94384; // m→ft, m/s→kt
