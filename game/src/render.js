// Renderer: chase + cockpit cameras over a projected valley — turquoise
// lake, pine ridges, an orange fireline with smoke columns, eight cabins,
// one dirt strip. The white lead ring shows where water will really land.
import { GAME, COL } from "./config.js";
import { clamp, lerp } from "./random.js";
import { terrainHeight, overLake } from "./world.js";
import { altFt, speedKt, stallKt, tankCap } from "./flight-model.js";
import { fireLeft } from "./fireline.js";
import { predictLanding, scoopState } from "./scoop-and-drop.js";
import { panel, readout, gauge, banner, bar } from "./instruments.js";

function projector(state, w, h) {
  const p = state.plane, rad = p.heading * Math.PI / 180;
  const fwd = { x: Math.sin(rad), z: -Math.cos(rad) };
  const right = { x: Math.cos(rad), z: Math.sin(rad) };
  const camAlt = p.altM + (state.camera === "cockpit" ? 3 : 16);
  const focal = w * 0.92, horizon = h * 0.335 + p.pitch * 7;
  return (x, z, alt) => {
    const dx = x - p.x, dz = z - p.z;
    const cz = dx * fwd.x + dz * fwd.z;
    if (cz < 24) return null;
    const cx = dx * right.x + dz * right.z;
    return { x: w / 2 + (cx / cz) * focal, y: horizon - ((alt - camAlt) / cz) * focal,
      z: cz, s: focal / cz };
  };
}
function groundColour(x, z, hgt, fireHeat) {
  if (overLake(x, z) || hgt < 0) return COL.lake;
  if (fireHeat > 0.5) return "#4a3421";
  if (hgt < 7) return COL.shore;
  if (hgt > 430) return COL.rock;
  if (hgt > 210) return COL.pineDark;
  return (Math.sin(x * 0.01) + Math.sin(z * 0.013)) > 0.4 ? COL.meadow : COL.pine;
}
function drawTerrain(ctx, state, w, h, proj) {
  const p = state.plane, step = 210, range = 3800;
  const cells = [];
  for (let gx = -range; gx < range; gx += step)
    for (let gz = -range; gz < range; gz += step) {
      const x = Math.round((p.x + gx) / step) * step, z = Math.round((p.z + gz) / step) * step;
      const c = proj(x + step / 2, z + step / 2, terrainHeight(x, z));
      if (c) cells.push({ x, z, d: c.z });
    }
  cells.sort((a, b) => b.d - a.d);
  for (const { x, z } of cells) {
    const pts = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      .map(([px, pz]) => proj(px, pz, Math.max(0, terrainHeight(px, pz))));
    if (pts.some((q) => !q)) continue;
    let heat = 0;
    for (const f of state.fire) if (Math.abs(f.x - x) < 220 && Math.abs(f.z - z) < 220)
      heat = Math.max(heat, f.heat);
    ctx.fillStyle = groundColour(x + step / 2, z + step / 2,
      terrainHeight(x + step / 2, z + step / 2), heat);
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.closePath(); ctx.fill();
  }
}
function drawTreesCabinsStrip(ctx, state, proj) {
  const items = [];
  for (const t of state.world.trees) items.push({ ...t, kind: "tree" });
  for (const c of state.world.cabins) items.push({ x: c.x, z: c.z, h: terrainHeight(c.x, c.z), kind: "cabin", cab: c });
  items.sort((a, b) => Math.hypot(b.x - state.plane.x, b.z - state.plane.z)
    - Math.hypot(a.x - state.plane.x, a.z - state.plane.z));
  for (const it of items) {
    const q = proj(it.x, it.z, Math.max(0, it.h));
    if (!q || q.z > 3400) continue;
    if (it.kind === "tree") {
      const s = clamp(q.s * 26 * it.s, 2, 90);
      ctx.fillStyle = COL.pineDark;
      ctx.beginPath(); ctx.moveTo(q.x, q.y - s); ctx.lineTo(q.x - s * 0.32, q.y);
      ctx.lineTo(q.x + s * 0.32, q.y); ctx.closePath(); ctx.fill();
    } else {
      const s = clamp(q.s * 34, 4, 120), cab = it.cab;
      ctx.fillStyle = cab.alive ? "#8a5a33" : "#2b2b2b";
      ctx.fillRect(q.x - s / 2, q.y - s * 0.55, s, s * 0.55);
      ctx.fillStyle = cab.alive ? "#c23b2a" : "#111";
      ctx.beginPath(); ctx.moveTo(q.x - s * 0.62, q.y - s * 0.55);
      ctx.lineTo(q.x, q.y - s * 0.95); ctx.lineTo(q.x + s * 0.62, q.y - s * 0.55);
      ctx.closePath(); ctx.fill();
      if (cab.alive && cab.heat > 0.25) {
        ctx.fillStyle = COL.amber; ctx.font = `900 ${clamp(s * 0.5, 14, 44)}px system-ui`;
        ctx.textAlign = "center"; ctx.fillText("!", q.x, q.y - s * 1.1);
      }
    }
  }
  const st = GAME.strip;
  const a = proj(st.x, st.z - st.length / 2, 4), b = proj(st.x, st.z + st.length / 2, 4);
  if (a && b) {
    ctx.strokeStyle = "#c9b183"; ctx.lineWidth = clamp(a.s * 46, 3, 90); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `900 ${clamp(a.s * 60, 16, 54)}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("09", a.x, a.y);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  }
}
function drawFire(ctx, state, proj, now) {
  const sorted = [...state.fire].sort((a, b) =>
    Math.hypot(b.x - state.plane.x, b.z - state.plane.z)
    - Math.hypot(a.x - state.plane.x, a.z - state.plane.z));
  for (const c of sorted) {
    if (c.heat < 0.04 && c.wet <= 0) continue;
    const q = proj(c.x, c.z, Math.max(0, c.h));
    if (!q || q.z > 4200) continue;
    const s = clamp(q.s * 92, 3, 168);
    if (c.wet > 0 && c.heat < 0.1) {           // steaming black scar
      ctx.fillStyle = "rgba(240,248,250,.30)";
      ctx.beginPath(); ctx.ellipse(q.x, q.y - s * 0.14, s * 0.38, s * 0.14, 0, 0, 7); ctx.fill();
      continue;
    }
    const flick = 0.82 + 0.18 * Math.sin(now / 90 + c.phase * 7);
    const fh = s * (0.55 + c.heat * 0.85) * flick;
    const grad = ctx.createLinearGradient(q.x, q.y, q.x, q.y - fh);
    grad.addColorStop(0, COL.fire); grad.addColorStop(0.55, "#ff9500");
    grad.addColorStop(1, COL.fireHot);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(q.x - s * 0.30, q.y);
    ctx.quadraticCurveTo(q.x - s * 0.1, q.y - fh * 0.7, q.x + Math.sin(now / 130 + c.phase) * s * 0.14, q.y - fh);
    ctx.quadraticCurveTo(q.x + s * 0.12, q.y - fh * 0.62, q.x + s * 0.30, q.y);
    ctx.closePath(); ctx.fill();
    // smoke column leaning with the wind
    const lean = state.wind.kt * 1.6;
    for (let i = 0; i < 2; i++) {
      const sy = q.y - fh - i * s * 0.42, sx = q.x - lean * i * q.s * 0.55;
      ctx.fillStyle = `${COL.smoke}${0.20 - i * 0.07})`;
      ctx.beginPath(); ctx.ellipse(sx, sy, s * (0.30 + i * 0.15), s * 0.17, 0, 0, 7); ctx.fill();
    }
  }
}
function drawRing(ctx, state, proj, now) {
  const land = predictLanding(state.plane, state.wind);
  const q = proj(land.x, land.z, Math.max(0, terrainHeight(land.x, land.z)));
  if (!q) return;
  const r = clamp(q.s * (state.refits.has("foam") ? 275 : 190), 14, 185);
  q.y = clamp(q.y, 300, 468); q.x = clamp(q.x, 180, 1100); // keep the lead ring readable
  ctx.strokeStyle = state.plane.water > 0 ? "#ffffff" : "rgba(255,255,255,.45)";
  ctx.lineWidth = 6; ctx.setLineDash([22, 13]); ctx.lineDashOffset = -now / 28;
  ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.34, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#fff"; ctx.font = "900 26px system-ui"; ctx.textAlign = "center";
  ctx.fillText(state.plane.water > 0 ? "WET LINE +90s" : "LEAD RING", q.x + 70, q.y - r * 0.34 - 14);
}
function drawPlumes(ctx, state, proj) {
  for (const d of state.plumes) {
    const t = clamp(d.t / d.fall, 0, 1);
    const x = lerp(d.fromX ?? state.plane.x, d.x, t), z = lerp(d.fromZ ?? state.plane.z, d.z, t);
    const q = proj(x, z, lerp(d.fromAlt ?? state.plane.altM, Math.max(0, terrainHeight(d.x, d.z)), t * t));
    if (!q) continue;
    const s = clamp(q.s * 130 * (0.4 + t), 8, 300);
    ctx.fillStyle = "rgba(235,250,255,.88)";
    ctx.beginPath(); ctx.ellipse(q.x, q.y, s * 0.72, s * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(160,220,245,.8)";
    ctx.beginPath(); ctx.ellipse(q.x, q.y + s * 0.16, s * 0.5, s * 0.2, 0, 0, 7); ctx.fill();
  }
}
function drawBomber(ctx, state, w, h) {
  const p = state.plane, cx = w / 2, cy = h * 0.66, s = Math.min(w, h) / 640;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.roll * Math.PI / 180 * 0.85);
  ctx.fillStyle = "rgba(0,0,0,.18)";                       // shadow blob
  ctx.beginPath(); ctx.ellipse(0, 118 * s, 190 * s, 26 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COL.plane;                               // high wing
  ctx.beginPath(); ctx.moveTo(-300 * s, -34 * s); ctx.lineTo(300 * s, -34 * s);
  ctx.lineTo(268 * s, 6 * s); ctx.lineTo(-268 * s, 6 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COL.planeTrim; ctx.fillRect(-300 * s, -34 * s, 600 * s, 9 * s);
  for (const side of [-1, 1]) {                            // turboprop nacelles
    ctx.fillStyle = "#26313a";
    ctx.beginPath(); ctx.ellipse(side * 128 * s, -6 * s, 30 * s, 44 * s, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.ellipse(side * 128 * s, -44 * s, 52 * s, 10 * s, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = COL.plane;                             // wing floats
    ctx.beginPath(); ctx.ellipse(side * 238 * s, 52 * s, 16 * s, 34 * s, 0, 0, 7); ctx.fill();
  }
  const hull = ctx.createLinearGradient(0, -70 * s, 0, 80 * s);
  hull.addColorStop(0, "#ff6a52"); hull.addColorStop(0.55, COL.plane); hull.addColorStop(1, "#a31f14");
  ctx.fillStyle = hull;                                    // boat hull
  ctx.beginPath(); ctx.moveTo(0, -118 * s);
  ctx.quadraticCurveTo(52 * s, -60 * s, 46 * s, 30 * s);
  ctx.quadraticCurveTo(38 * s, 92 * s, 0, 104 * s);
  ctx.quadraticCurveTo(-38 * s, 92 * s, -46 * s, 30 * s);
  ctx.quadraticCurveTo(-52 * s, -60 * s, 0, -118 * s); ctx.fill();
  ctx.fillStyle = "#bfe9f7";                               // cockpit glass
  ctx.beginPath(); ctx.ellipse(0, -74 * s, 30 * s, 26 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COL.planeTrim; ctx.fillRect(-46 * s, 18 * s, 92 * s, 13 * s);
  ctx.fillStyle = COL.plane;                               // T-tail
  ctx.fillRect(-9 * s, 58 * s, 18 * s, 58 * s);
  ctx.beginPath(); ctx.moveTo(-92 * s, 104 * s); ctx.lineTo(92 * s, 104 * s);
  ctx.lineTo(76 * s, 128 * s); ctx.lineTo(-76 * s, 128 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = `900 ${30 * s}px system-ui`; ctx.textAlign = "center";
  ctx.fillText("07", 0, -6 * s);
  ctx.restore();
  if (state.scooping) {                                    // spray off the step
    ctx.fillStyle = "rgba(240,252,255,.9)";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI - Math.PI / 2;
      ctx.beginPath(); ctx.ellipse(cx + Math.sin(a) * 240 * s, cy + 92 * s + Math.abs(Math.cos(a)) * 46 * s,
        34 * s, 13 * s, a * 0.4, 0, 7); ctx.fill();
    }
  }
}
function centreNum(ctx, x, y, v) {
  ctx.fillStyle = "#fff"; ctx.font = "900 34px system-ui"; ctx.textAlign = "center";
  ctx.fillText(String(v), x, y + 12);
}
function drawCockpit(ctx, state, w, h) {
  const p = state.plane;
  ctx.fillStyle = "#16242e"; ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.fillStyle = "#0d1921"; ctx.fillRect(0, h * 0.68, w, 14);
  for (const side of [0, 1]) {                             // window pillars
    ctx.fillStyle = "#16242e";
    ctx.beginPath(); const x = side ? w : 0, d = side ? -1 : 1;
    ctx.moveTo(x, 0); ctx.lineTo(x + d * 92, 0); ctx.lineTo(x + d * 210, h * 0.7);
    ctx.lineTo(x, h * 0.7); ctx.closePath(); ctx.fill();
  }
  const gy = h * 0.845, r = h * 0.085;
  gauge(ctx, w * 0.30, gy, r, speedKt(p) / 160, "KNOTS", COL.hudLine); centreNum(ctx, w*0.30, gy, Math.round(speedKt(p)));
  gauge(ctx, w * 0.44, gy, r, (altFt(p) % 1000) / 1000, "ALT FT", "#7fd4ff"); centreNum(ctx, w*0.44, gy, Math.round(altFt(p)));
  gauge(ctx, w * 0.58, gy, r, p.water / tankCap(state.refits), "TANK L", "#4dd8ff"); centreNum(ctx, w*0.58, gy, Math.round(p.water));
  gauge(ctx, w * 0.72, gy, r, p.fuel / 100, "FUEL %", p.fuel < 25 ? "#ff5252" : COL.amber); centreNum(ctx, w*0.72, gy, Math.round(p.fuel));
  ctx.fillStyle = p.gear ? COL.good : "#5a6b74";           // gear lights
  ctx.beginPath(); ctx.arc(w * 0.845, gy - 22, 15, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "800 18px system-ui"; ctx.textAlign = "center";
  ctx.fillText(p.gear ? "GEAR DOWN" : "GEAR UP", w * 0.845, gy + 26);
  ctx.fillStyle = p.stalled ? "#ff5252" : "#5a6b74";
  ctx.beginPath(); ctx.arc(w * 0.845, gy + 52, 12, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText("STALL", w * 0.845, gy + 84);
}
function drawHud(ctx, state, w, h) {
  const p = state.plane, left = Math.round(fireLeft(state.fire) * 100);
  panel(ctx, 18, 14, w - 36, 118, 0.8);
  const xs = [0.11, 0.30, 0.49, 0.68, 0.87].map((f) => w * f);
  readout(ctx, xs[0], 44, "ALT", String(Math.round(altFt(p))), "FEET AGL");
  readout(ctx, xs[1], 44, "SPD", String(Math.round(speedKt(p))), "KNOTS",
    p.stalled ? "#ff5252" : "#fff");
  readout(ctx, xs[2], 44, "HDG", `${String(Math.round(p.heading)).padStart(3, "0")}°`, "HEADING");
  readout(ctx, xs[3], 44, "FIRE LEFT", `${left}%`, `GOAL ${Math.round((1 - state.contract.goal) * 100)}%`,
    left <= (1 - state.contract.goal) * 100 ? COL.good : COL.amber);
  readout(ctx, xs[4], 44, "TANK", `${Math.round(p.water).toLocaleString("en-US")}`, "LITRES ABOARD");
  if (p.water > 200 && state.camera !== "cockpit" && !state.scooping) {
    const est = Math.max(0, left - Math.round(3 + p.water / 6137 * 4));
    panel(ctx, 18, 268, 452, 132, 0.88);
    ctx.textAlign = "left"; ctx.fillStyle = COL.amber; ctx.font = "900 24px system-ui";
    ctx.fillText("YOUR CALL", 36, 302);
    ctx.fillStyle = "#e8f6f2"; ctx.font = "600 22px system-ui";
    ctx.fillText(`1  Lay the wet line now → fire ~${est}%`, 36, 338);
    ctx.fillText(`2  Hold for the head → cabins heat up`, 36, 372);
  }
  if (state.camera === "cockpit") return;
  // contract ledger, bottom-left
  const cabinsAlive = state.world.cabins.filter((c) => c.alive).length;
  panel(ctx, 18, h - 168, 452, 150, 0.82);
  ctx.textAlign = "left"; ctx.fillStyle = COL.amber;
  ctx.font = "900 25px system-ui";
  ctx.fillText(`CONTRACT ${state.contractIdx + 1}/6 — ${state.contract.name}`, 36, h - 132);
  ctx.fillStyle = "#e8f6f2"; ctx.font = "600 22px system-ui";
  ctx.fillText(state.contract.note, 36, h - 100);
  ctx.fillText(`Cabins standing  ${cabinsAlive}/8      Cash  $${state.cash}`, 36, h - 68);
  ctx.fillText(`Wind ${state.wind.kt} kt from ${state.wind.from}°   Drops ${state.drops}`, 36, h - 36);
  // fuel + hull, bottom-right
  panel(ctx, w - 330, h - 168, 312, 150, 0.82);
  bar(ctx, w - 306, h - 116, 264, p.fuel / 100, p.fuel < 25 ? "#ff5252" : COL.amber,
    `FUEL ${Math.round(p.fuel)}%`);
  bar(ctx, w - 306, h - 66, 264, p.hull / 100, p.hull < 35 ? "#ff5252" : COL.good,
    `HULL ${Math.round(p.hull)}%`);
  ctx.fillStyle = "#bfe8df"; ctx.font = "700 19px system-ui";
  ctx.fillText(`STALL ${Math.round(stallKt(p, state.refits))} KT · ${p.gear ? "GEAR DOWN" : "GEAR UP"}${p.flaps ? " · FLAPS" : ""}`,
    w - 306, h - 30);
}
export function drawWorld(ctx, state, w, h, now, hud = true) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, COL.skyTop); sky.addColorStop(0.7, COL.skyMid); sky.addColorStop(1, COL.horizon);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff7d6"; ctx.beginPath(); ctx.arc(w * 0.86, h * 0.13, 42, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (const [fx, fy, s] of [[0.16, 0.12, 90], [0.42, 0.08, 64], [0.66, 0.17, 76]]) {
    ctx.beginPath(); ctx.ellipse(w * fx, h * fy, s, s * 0.3, 0, 0, 7); ctx.fill();
  }
  const proj = projector(state, w, h);
  drawTerrain(ctx, state, w, h, proj);
  drawTreesCabinsStrip(ctx, state, proj);
  drawFire(ctx, state, proj, now);
  if (!state.scooping) drawRing(ctx, state, proj, now);
  drawPlumes(ctx, state, proj);
  if (state.camera === "cockpit") drawCockpit(ctx, state, w, h);
  else drawBomber(ctx, state, w, h);
  if (hud) drawHud(ctx, state, w, h);
  if (!hud) return;
  const p = state.plane, sc = scoopState(p, state.refits);
  if (state.message) banner(ctx, w, state.message.text, state.message.sub, state.message.colour);
  else if (p.stalled) banner(ctx, w, "STALL — NOSE DOWN, POWER UP",
    `${Math.round(speedKt(p))} kt · stall ${Math.round(stallKt(p, state.refits))} kt`, "#ff5252");
  else if (state.scooping) banner(ctx, w, `SCOOPING — ${Math.round(p.water)} L`,
    "hold her on the step…", "#4dd8ff");
  else if (p.water > 0) {
    const land = predictLanding(p, state.wind);
    banner(ctx, w, `LEAD ${land.leadM} m — WIND PUSHES PLUME ${land.driftM} m`,
      "B to lay the wet line ahead of the head — not on it", COL.amber);
  } else if (sc.inWindow) banner(ctx, w, "IN THE SCOOP WINDOW", "hold SPACE to fill", "#4dd8ff");
}
export function drawBoard(ctx, state, w, h) {
  drawWorld(ctx, state, w, h, performance.now(), false);
  ctx.fillStyle = "rgba(6,20,28,.72)"; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = "900 84px system-ui"; ctx.fillText("WETLINE 6,137", w / 2, 118);
  ctx.fillStyle = COL.amber; ctx.font = "700 30px system-ui";
  ctx.fillText("Don't drop on the fire — wet the line ahead of it · 8 cabins", w / 2, 162);
  panel(ctx, w / 2 - 470, 196, 940, 392, 0.92);
  ctx.textAlign = "left"; ctx.font = "700 26px system-ui";
  GAME.contracts.forEach((c, i) => {
    const y = 248 + i * 56, done = i < state.contractIdx, cur = i === state.contractIdx;
    ctx.fillStyle = done ? COL.good : cur ? "#fff" : "#9fc4bd";
    ctx.fillText(`${done ? "✓" : cur ? "▶" : "·"} ${i + 1}. ${c.name} — fire under ${Math.round((1 - c.goal) * 100)}% · wind ${c.windKt} kt · $${c.pay}`, w / 2 - 430, y);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#e8f6f2"; ctx.font = "600 25px system-ui";
  ctx.fillText("Arrows/A-D bank · W-S pitch · Shift/Ctrl throttle · SPACE scoop · B drop", w / 2, 640);
  ctx.fillText("G gear · F flaps · C camera · P pause · mouse drag steers · low gear-down pass over the strip to refuel", w / 2, 678);
  ctx.fillStyle = COL.good; ctx.font = "900 34px system-ui";
  ctx.fillText("PRESS ANY KEY TO FLY", w / 2, 736);
}
export function drawReceipt(ctx, state, w, h) {
  drawWorld(ctx, state, w, h, performance.now(), false);
  ctx.fillStyle = "rgba(6,20,28,.66)"; ctx.fillRect(0, 0, w, h);
  const r = state.receipt;
  ctx.textAlign = "center";
  ctx.fillStyle = r.won ? COL.good : "#ff8a5c"; ctx.font = "900 92px system-ui";
  ctx.fillText(r.headline, w / 2, 138);
  panel(ctx, w / 2 - 420, 176, 840, 430, 0.94);
  ctx.font = "600 29px system-ui"; let y = 238;
  for (const [label, value] of r.lines) {
    ctx.textAlign = "left"; ctx.fillStyle = "#bfe8df"; ctx.fillText(label, w / 2 - 370, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#fff"; ctx.fillText(value, w / 2 + 370, y);
    y += 52;
  }
  ctx.textAlign = "center"; ctx.fillStyle = COL.amber; ctx.font = "900 58px system-ui";
  ctx.fillText(`SCORE ${r.score}   GRADE ${r.grade}`, w / 2, y + 26);
  ctx.fillStyle = "#e8f6f2"; ctx.font = "600 25px system-ui";
  ctx.fillText(r.next, w / 2, 690);
  const chips = ["BELLY TANK 8,137 L ✓", "FOAM +45% ✓", "PROPS STALL 74 ✓", "TWIN PROBES +60% ✓"];
  chips.forEach((c, i) => {
    const x = 46 + i * ((w - 92) / 4);
    panel(ctx, x, 716, (w - 92) / 4 - 14, 56, 0.94);
    ctx.fillStyle = COL.good; ctx.font = "800 21px system-ui"; ctx.textAlign = "center";
    ctx.fillText(c, x + ((w - 92) / 4 - 14) / 2, 752);
  });
}
export function drawRefits(ctx, state, w, h) {
  drawWorld(ctx, state, w, h, performance.now(), false);
  ctx.fillStyle = "rgba(6,20,28,.72)"; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "900 64px system-ui";
  ctx.fillText("CONTRACT DONE — REFIT?", w / 2, 116);
  ctx.fillStyle = COL.amber; ctx.font = "700 30px system-ui";
  ctx.fillText(`Cash $${state.cash} · press 1–4 to buy, ENTER to fly on`, w / 2, 164);
  GAME.refits.forEach((r, i) => {
    const x = 70 + i * ((w - 140) / 4), owned = state.refits.has(r.id);
    panel(ctx, x, 220, (w - 140) / 4 - 18, 300, 0.94);
    ctx.fillStyle = owned ? COL.good : "#fff"; ctx.font = "900 27px system-ui";
    wrapText(ctx, `${i + 1}. ${r.name}`, x + ((w - 140) / 4 - 18) / 2, 286, (w - 140) / 4 - 50, 34);
    ctx.fillStyle = "#bfe8df"; ctx.font = "600 22px system-ui";
    wrapText(ctx, r.note, x + ((w - 140) / 4 - 18) / 2, 392, (w - 140) / 4 - 50, 30);
    ctx.fillStyle = owned ? COL.good : COL.amber; ctx.font = "900 34px system-ui";
    ctx.fillText(owned ? "FITTED" : `$${r.cost}`, x + ((w - 140) / 4 - 18) / 2, 486);
  });
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(" "); let line = "", yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, yy); yy += lh; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, x, yy);
}
