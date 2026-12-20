// Deterministic screenshot scenes (?shot=cover|board|cockpit|receipt).
// Every frame is the real game rendering a real mid-sortie state.
import { GAME } from "./config.js";
import { buildFire, douse } from "./fireline.js";

export function applyShot(state, shot) {
  const p = state.plane;
  state.screen = "fly"; state.contractIdx = 2; state.contract = GAME.contracts[2];
  state.wind = { kt: 13, from: 220 }; state.cash = 2800; state.drops = 7; state.scoops = 8;
  state.fire = buildFire(13, 1.0);
  douse(state.fire, 900, -700, 700, 6000);          // a knocked-down sector
  douse(state.fire, 750, 500, 620, 6000);
  if (shot === "cover") {
    // Chase view, full tank, banking toward the head fire, ring on flames.
    state.contractIdx = 3; state.contract = GAME.contracts[3];
    Object.assign(p, { x: -780, z: 560, altM: 245, heading: 72, pitch: 2, roll: -16,
      speedMs: 54, throttle: 0.88, water: 2480, fuel: 71, hull: 88 });
    state.plumes = [{ x: -60, z: 300, fromX: -780, fromZ: 560, fromAlt: 245, litres: 6137, t: 2.6, fall: 3.6, radius: 190, done: false }];
    state.message = { text: "WET LINE LAID — HEAD HOLDS 90s", sub: "6,137 L down · lead 375 m · drift 55 m · tank draining", colour: "#2ee66b" };
  } else if (shot === "scoop") {
    state.wind = { kt: 11, from: 265 };
    Object.assign(p, { x: -1500, z: 700, altM: 16, heading: 8, pitch: 1, roll: 3,
      speedMs: 47, throttle: 0.92, water: 3812, fuel: 88, hull: 94 });
    state.scooping = true;
    state.message = { text: "SCOOPING 3,812 / 6,137 L", sub: "68–115 kt · under 95 ft · +3.8 t aboard → stall 62→76 kt", colour: "#4dd8ff" };
  } else if (shot === "cockpit") {
    // Final to the dirt strip, gear down, instruments lit, windsock crosswind.
    state.camera = "cockpit"; state.wind = { kt: 11, from: 265 };
    Object.assign(p, { x: GAME.strip.x, z: GAME.strip.z + 760, altM: 132,
      heading: 2, pitch: -3, roll: 4, speedMs: 41, throttle: 0.42,
      water: 0, fuel: 23, hull: 76, gear: true, flaps: true });
    state.message = { text: "FINAL — WIND 11 KT CROSS", sub: "gear down · flaps · fuel 23% — land to service",
      colour: "#ffb300" };
  } else if (shot === "receipt") {
    Object.assign(p, { x: -900, z: 300, altM: 280, heading: 95, pitch: 3, roll: -12,
      speedMs: 52, throttle: 0.85, water: 0, fuel: 54, hull: 82 });
    state.screen = "receipt";
    douse(state.fire, 1000, 0, 2600, 6137);
    state.receipt = { won: true, headline: "VALLEY SAVED", score: 22420, grade: "S",
      lines: [["Fire knocked down", "94%"], ["Cabins standing", "8 / 8"],
        ["Drops on the line", "23"], ["Scoop runs", "23"],
        ["Strip services", "2"], ["Cash in hand", "$10,300"]],
      next: "Six contracts flown. The lake holds — press ENTER to fly again." };
  }
  state.msgUntil = 1e9;
}
