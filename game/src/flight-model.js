// Flight model: throttle and turn discipline, a stall that rises with
// every litre aboard, gear/flaps that cost speed, damage that costs lift.
import { GAME } from "./config.js";
import { clamp, wrapDeg, FT, KT } from "./random.js";
import { terrainHeight } from "./world.js";

export function newPlane() {
  return {
    x: -1500, z: 1950, altM: 80, heading: 0, pitch: 0, roll: 0,
    speedMs: 46, throttle: 0.72, water: 0, fuel: GAME.fuelMax,
    gear: false, flaps: false, hull: 100, stalled: false, onWater: false,
  };
}
export const altFt = (p) => Math.max(0, (p.altM - terrainHeight(p.x, p.z)) * FT);
export const speedKt = (p) => p.speedMs * KT;
export function stallKt(p, refits) {
  const base = refits.has("props") ? GAME.stallKt.full - 10 : GAME.stallKt.full;
  const frac = p.water / tankCap(refits);
  return GAME.stallKt.empty + (base - GAME.stallKt.empty) * frac - (p.flaps ? 7 : 0);
}
export const tankCap = (refits) => GAME.tankLitres + (refits.has("tank") ? 2000 : 0);

export function stepFlight(p, input, dt, refits) {
  const load = p.water / 1000;                       // tonnes of water
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (input.gear) p.gear = !p.gear;
  if (input.flaps) p.flaps = !p.flaps;

  const rollTarget = input.roll * 52;
  p.roll += (rollTarget - p.roll) * Math.min(1, dt * 3.2);
  p.heading = wrapDeg(p.heading + Math.tan(p.roll * Math.PI / 180) * 9.5 * dt
    * clamp(52 / Math.max(24, p.speedMs), 0.55, 1.5));
  const pitchTarget = input.pitch * 22 - load * 0.55;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 3.4);

  const thrust = p.throttle * (26 - load * 0.7);
  const drag = 0.0062 * p.speedMs * p.speedMs + (p.gear ? 3.4 : 0)
    + (p.flaps ? 2.2 : 0) + Math.abs(p.roll) * 0.045 + load * 0.22;
  const gravityAlong = Math.sin(p.pitch * Math.PI / 180) * 9.8;
  p.speedMs = clamp(p.speedMs + (thrust - drag - gravityAlong) * dt, 12, 96);

  p.stalled = speedKt(p) < stallKt(p, refits);
  const climb = Math.sin(p.pitch * Math.PI / 180) * p.speedMs
    - (p.stalled ? 11 : 0) - load * 0.35 + (p.flaps ? 1.1 : 0);
  p.altM += climb * dt;
  const rad = p.heading * Math.PI / 180;
  p.x += Math.sin(rad) * p.speedMs * dt;
  p.z -= Math.cos(rad) * p.speedMs * dt;
  const lim = GAME.mapSize / 2 - 120;
  p.x = clamp(p.x, -lim, lim); p.z = clamp(p.z, -lim, lim);
  p.altM = Math.min(p.altM, 1500);

  p.fuel = Math.max(0, p.fuel - dt * (0.08 + p.throttle * 0.26));
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.4);
  const ground = terrainHeight(p.x, p.z);
  if (ground < 0 && p.altM < 4) p.altM = 4;   // hull rides on the step
  p.onWater = ground < 0 && p.altM < 14;
  return { ground, crashed: p.altM <= ground + 2 && !(ground < 0 && speedKt(p) < 112) };
}
