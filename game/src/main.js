// WETLINE 6,137 main loop: contracts, cash, refits, service landings,
// crash/win receipts. Screens: board → fly → refits → … → receipt.
import { GAME, COL } from "./config.js";
import { buildWorld, terrainHeight, overLake } from "./world.js";
import { newPlane, stepFlight, altFt, speedKt } from "./flight-model.js";
import { buildFire, stepFire, fireLeft, douse } from "./fireline.js";
import { scoopState, stepScoop, releaseDrop } from "./scoop-and-drop.js";
import { makeInput } from "./input.js";
import { drawWorld, drawBoard, drawReceipt, drawRefits } from "./render.js";
import { startAudio, engineSound, blip, splash } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = makeInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);

export function newState() {
  const contract = GAME.contracts[0];
  return {
    screen: "board", plane: newPlane(), world: buildWorld(seed),
    fire: buildFire(seed), contractIdx: 0, contract,
    wind: { kt: contract.windKt, from: contract.windFrom },
    refits: new Set(), cash: 600, drops: 0, scoops: 0, plumes: [],
    camera: "chase", scooping: false, message: null, msgUntil: 0,
    paused: false, help: false, time: 0, receipt: null, serviced: 0,
    cabinsLostAtStart: 0,
  };
}
let state = newState();
const shot = params.get("shot");
if (shot) applyShot(state, shot);

function say(text, sub, colour = COL.amber, secs = 3.2) {
  state.message = { text, sub, colour }; state.msgUntil = state.time + secs;
}
function startContract(idx) {
  state.contractIdx = idx; state.contract = GAME.contracts[idx];
  state.wind = { kt: state.contract.windKt, from: state.contract.windFrom };
  state.fire = buildFire(seed + idx * 3, 1.16 + idx * 0.07);
  state.plane = newPlane(); state.plumes = []; state.screen = "fly";
  state.cabinsLostAtStart = state.world.cabins.filter((c) => !c.alive).length;
  say(`CONTRACT ${idx + 1} — ${state.contract.name.toUpperCase()}`,
    `${state.contract.note} · wind ${state.wind.kt} kt from ${state.wind.from}°`, COL.amber, 4);
}
function finish(won, headline) {
  const left = fireLeft(state.fire);
  const cabins = state.world.cabins.filter((c) => c.alive).length;
  const score = Math.round((1 - left) * 6000 + cabins * 450 + state.cash
    + state.drops * 60 + (won ? 1500 : 0));
  state.receipt = { won, headline, score,
    grade: score > 9500 ? "S" : score > 7800 ? "A" : score > 6000 ? "B" : score > 4200 ? "C" : "D",
    lines: [
      ["Fire knocked down", `${Math.round((1 - left) * 100)}%`],
      ["Cabins standing", `${cabins} / 8`],
      ["Drops on the line", `${state.drops}`],
      ["Scoop runs", `${state.scoops}`],
      ["Strip services", `${state.serviced}`],
      ["Cash in hand", `$${state.cash}`],
    ],
    next: won ? "The valley holds. Press ENTER to fly the season again."
      : "The fireline wins this one. Press ENTER to re-fly." };
  state.screen = "receipt";
  blip(won ? 1046 : 220, 0.35, "triangle", 0.07);
}
function contractDone() {
  const cabinsLost = state.world.cabins.filter((c) => !c.alive).length
    - state.cabinsLostAtStart;
  const pay = state.contract.pay - cabinsLost * 500;
  state.cash += Math.max(200, pay);
  blip(880, 0.14); setTimeout(() => blip(1318, 0.18), 130);
  if (state.contractIdx >= GAME.contracts.length - 1) finish(true, "VALLEY SAVED");
  else state.screen = "refits";
}
function update(dt) {
  const inp = input.read(canvas.width, canvas.height);
  if (state.screen === "board") {
    if (inp.anyTap && !shot) { startAudio(); startContract(0); }
    return;
  }
  if (state.screen === "receipt") {
    if (inp.anyTap && !shot) { const keep = state.refits; state = newState(); state.refits = keep; startContract(0); }
    return;
  }
  if (state.screen === "refits") {
    if (inp.digit) {
      const r = GAME.refits[Number(inp.digit.slice(5)) - 1];
      if (r && !state.refits.has(r.id) && state.cash >= r.cost) {
        state.cash -= r.cost; state.refits.add(r.id); blip(1174, 0.15);
      } else blip(196, 0.15, "square", 0.04);
    }
    if (inp.drop && !shot) startContract(state.contractIdx + 1);
    return;
  }
  if (inp.pause) state.paused = !state.paused;
  if (inp.help) say("CONTROLS", "Arrows/WASD fly · Shift/Ctrl throttle · SPACE scoop · B drop · G/F/C/P", "#4dd8ff", 4);
  if (inp.camera) state.camera = state.camera === "chase" ? "cockpit" : "chase";
  if (state.paused) return;
  state.time += dt;
  if (state.message && state.time > state.msgUntil) state.message = null;
  const p = state.plane;
  const { ground, crashed } = stepFlight(p, inp, dt, state.refits);
  engineSound(p.throttle, p.stalled);

  const sc = scoopState(p, state.refits);
  state.scooping = inp.scoop && sc.inWindow && !sc.full;
  if (state.scooping) {
    if (!state.wasScooping) { state.scoops++; splash(); }
    stepScoop(p, dt, state.refits);
    if (p.water >= 6136 && !state.refits.has("tank")) say("TANK FULL — 6,137 L",
      "stall is up to 84 kt. Climb gentle, turn wide", "#4dd8ff", 2.6);
  }
  state.wasScooping = state.scooping;
  if (inp.digit === "Digit1" && p.water > 200) inp.drop = true;
  if (inp.digit === "Digit2") say("HOLDING FOR THE HEAD FIRE", "cabins are heating — watch the row", COL.amber, 2.6);
  if (inp.drop && p.water > 200) {
    state.plumes.push(releaseDrop(p, state.wind, state.refits));
    state.drops++; splash();
  } else if (inp.drop) say("TANK EMPTY", "scoop the lake first — low, slow, wings level", "#ff8a5c", 2.2);

  for (const d of state.plumes) {
    d.t += dt;
    if (!d.done && d.t >= d.fall) {
      d.done = true;
      const knocked = douse(state.fire, d.x, d.z, d.radius, d.litres);
      const pct = Math.round(fireLeft(state.fire) * 100);
      say(knocked > 1.2 ? `GOOD DROP — FIRE AT ${pct}%` : "DROP WASTED ON COLD GROUND",
        knocked > 1.2 ? "back to the lake for another load" : "put the white ring on the flames",
        knocked > 1.2 ? COL.good : "#ff8a5c", 2.8);
      blip(knocked > 1.2 ? 988 : 262, 0.16);
    }
  }
  state.plumes = state.plumes.filter((d) => d.t < d.fall + 0.4);
  stepFire(state.fire, state.world.cabins, dt, state.wind.kt);

  // Service landing: gear down, slow, low, aligned with the dirt strip.
  const st = GAME.strip;
  const nearStrip = Math.abs(p.x - st.x) < 130 && Math.abs(p.z - st.z) < st.length / 2;
  if (nearStrip && p.gear && altFt(p) < 90 && speedKt(p) < 96 && !state.servicing) {
    state.servicing = true; state.serviced++;
    p.fuel = 100; p.hull = Math.min(100, p.hull + 45);
    say("STRIP SERVICE — FUEL + PATCHES", "climb out and get back on the line", COL.good, 3);
    blip(784, 0.15);
  }
  if (!nearStrip) state.servicing = false;

  if (fireLeft(state.fire) <= 1 - state.contract.goal) contractDone();
  else if (state.world.cabins.every((c) => !c.alive)) finish(false, "CABIN ROW LOST");
  else if (p.hull <= 0) finish(false, "HULL GAVE UP");
  else if (crashed && !overLake(p.x, p.z)) {
    finish(false, p.gear ? "ROUGH ARRIVAL" : "INTO THE PINES");
  } else if (ground < 0 && p.altM < 2 && speedKt(p) > 112) finish(false, "SKIPPED OFF THE LAKE");
}
function resize() {
  canvas.width = Math.min(innerWidth, 1600);
  canvas.height = Math.min(innerHeight, 1000);
}
addEventListener("resize", resize); resize();
if (shot) { canvas.width = 1280; canvas.height = 800; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt);
  const { width: w, height: h } = canvas;
  if (state.screen === "board") drawBoard(ctx, state, w, h);
  else if (state.screen === "receipt") drawReceipt(ctx, state, w, h);
  else if (state.screen === "refits") drawRefits(ctx, state, w, h);
  else drawWorld(ctx, state, w, h, now);
  if (state.paused && state.screen === "fly") {
    ctx.fillStyle = "rgba(6,20,28,.55)"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff"; ctx.font = "900 64px system-ui"; ctx.textAlign = "center";
    ctx.fillText("PAUSED — P TO FLY", w / 2, h / 2);
  }
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__waterline = () => state;   // playtest hook
