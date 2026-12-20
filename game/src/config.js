// WETLINE 6,137 — every drop lands downwind of where you let go.
// A noon water-bomber sortie: scoop the lake low and slow, haul six
// tonnes uphill, lead the wind, and hold the fireline off eight cabins.
export const GAME = {
  title: "WETLINE 6,137",
  tagline: "Don't drop on the fire — wet the line ahead of it.",
  mapSize: 6400,            // metres, square valley
  lake: { x: -1500, z: 300, rx: 1250, rz: 1750 },
  strip: { x: -300, z: 2450, heading: 0, length: 620 }, // dirt strip, south shore
  cabinCount: 8,
  tankLitres: 6137,
  fuelMax: 100,
  scoop: { maxAltFt: 95, minKt: 68, maxKt: 115, fillPerSec: 1500 },
  drop: { fallRate: 26, radius: 430 },        // plume fall m/s, wet radius m
  stallKt: { empty: 62, full: 84 },           // six tonnes raises the stall
  contracts: [
    { name: "First smoke",   goal: 0.25, windKt: 6,  windFrom: 250, pay: 900,  note: "Knock the head fire down to 75%" },
    { name: "Cabin row",     goal: 0.40, windKt: 9,  windFrom: 235, pay: 1400, note: "Fire under 60% — cabins untouched" },
    { name: "Spot fires",    goal: 0.52, windKt: 11, windFrom: 265, pay: 1900, note: "Embers jump the line. Chase them" },
    { name: "The long haul", goal: 0.62, windKt: 13, windFrom: 220, pay: 2500, note: "Fuel gets tight. Use the strip" },
    { name: "Red flag day",  goal: 0.72, windKt: 16, windFrom: 245, pay: 3400, note: "Gusts. Lead every drop further" },
    { name: "Hold the lake", goal: 0.82, windKt: 18, windFrom: 230, pay: 4800, note: "82% out or the valley burns" },
  ],
  refits: [
    { id: "tank",  name: "Belly tank +2000 L", cost: 1600, note: "8,137 L a load — and a heavier stall" },
    { id: "foam",  name: "Foam concentrate",   cost: 1400, note: "Wet radius +45%, fire stays out" },
    { id: "props", name: "High-lift props",    cost: 1200, note: "Full-tank stall 84 → 74 kt" },
    { id: "scoop", name: "Twin scoop probes",  cost: 1000, note: "Fill 60% faster on the step" },
  ],
};
export const COL = {
  skyTop: "#2e7fd6", skyMid: "#7fc3ee", horizon: "#dceef7",
  lake: "#1b9aaa", lakeDeep: "#0f6f8f", shore: "#e8d9a8",
  pine: "#1e5c3a", pineDark: "#14402a", meadow: "#7fae4c", rock: "#8b8d90",
  fire: "#ff6a00", fireHot: "#ffc400", smoke: "rgba(70,64,60,",
  plane: "#e63b2e", planeTrim: "#ffffff", ink: "#10222e",
  hud: "#0b1c26", hudLine: "#35d0ba", amber: "#ffb300", good: "#2ee66b",
};
