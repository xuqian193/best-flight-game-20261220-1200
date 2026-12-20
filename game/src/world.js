// The valley: a turquoise lake in the west, pine ridges in the east,
// eight cabins along the shore road, one dirt strip on the south shore.
import { GAME } from "./config.js";
import { makeRng, clamp } from "./random.js";

export function terrainHeight(x, z) {
  const { lake } = GAME;
  const dLake = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz);
  if (dLake < 1) return -6;                                  // lake bed
  const east = clamp((x - 200) / 2600, 0, 1);                // ridges rise east
  const ridge = east * east * 620
    + Math.sin(z * 0.0016 + x * 0.0007) * 90 * east
    + Math.sin(x * 0.004 + z * 0.0021) * 26;
  const shoreBlend = clamp((dLake - 1) / 0.35, 0, 1);
  const south = clamp((z - 1900) / 900, 0, 1) * 60;          // strip bench
  return Math.max(0, ridge * shoreBlend + south * shoreBlend - 4);
}
export const overLake = (x, z) => {
  const { lake } = GAME;
  return Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz) < 0.94;
};

export function buildWorld(seed = 7) {
  const rng = makeRng(seed);
  const cabins = [];
  for (let i = 0; i < GAME.cabinCount; i++) {
    cabins.push({
      id: i + 1, x: 60 + rng.range(-40, 60), z: -1150 + i * 330 + rng.range(-50, 50),
      name: ["Alder", "Birch", "Cedar", "Dock", "Ember-free", "Ferry", "Gull", "Harbour"][i],
      alive: true, heat: 0,
    });
  }
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = rng.range(-300, 3100), z = rng.range(-3100, 3100);
    const h = terrainHeight(x, z);
    if (h > 4 && h < 560) trees.push({ x, z, h, s: rng.range(0.7, 1.5) });
  }
  const rocks = [];
  for (let i = 0; i < 90; i++) {
    const x = rng.range(900, 3100), z = rng.range(-3100, 3100);
    rocks.push({ x, z, h: terrainHeight(x, z), s: rng.range(0.6, 1.8) });
  }
  return { cabins, trees, rocks, seed };
}
