// The archipelago: island heightfield over a twilight sea, the home
// airfield plateau, and deterministic dressing (pines, clouds, stars)
// seeded by position so every run — and every screenshot — matches.
import { WORLD, ISLANDS } from './config.js';

export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function ridge(x, z) {
  return Math.sin(x * 0.0016 + z * 0.0009) * 0.5
       + Math.sin(x * 0.0007 - z * 0.0019 + 2.1) * 0.35
       + Math.sin((x + z) * 0.0034) * 0.15;
}
export function terrainHeight(x, z) {
  let h = -26 + ridge(x, z) * 10;                       // sea floor
  for (const isl of ISLANDS) {
    const dx = x - isl.x, dz = z - isl.z;
    const d2 = (dx * dx + dz * dz) / (isl.r * isl.r);
    if (d2 < 4) {
      const dome = Math.exp(-d2 * 1.35);
      h = Math.max(h, isl.h * dome + ridge(x, z) * 26 * dome - 8);
    }
  }
  // Flatten the home island into an airfield plateau around the runway.
  const ax = Math.abs(x), az = Math.abs(z);
  if (ax < 420 && az < 900) {
    const t = Math.min(1, Math.max(0, (420 - ax) / 220)) *
              Math.min(1, Math.max(0, (900 - az) / 320));
    h = h * (1 - t) + WORLD.airfieldY * t;
  }
  return h;
}
export function groundKind(x, z, h) {
  if (h < 1.5) return 'sea';
  if (h < 7) return 'sand';
  if (h > 165) return 'snow';
  if (h > 118) return 'rock';
  const m = hash2(Math.floor(x / 260), Math.floor(z / 260));
  return m > 0.42 ? 'forest' : 'grass';
}
export function onRunway(x, z) {
  return Math.abs(x) <= WORLD.runwayHalfWidth + 6 &&
         Math.abs(z) <= WORLD.runwayHalfLength + 10;
}
// Pines scattered on forested ground near a centre point, hash-placed.
export function pinesNear(cx, cz, radius) {
  const out = [], cell = 190;
  const x0 = Math.floor((cx - radius) / cell), x1 = Math.floor((cx + radius) / cell);
  const z0 = Math.floor((cz - radius) / cell), z1 = Math.floor((cz + radius) / cell);
  for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
    const r = hash2(ix * 3 + 11, iz * 7 + 5);
    if (r < 0.45) continue;
    const x = ix * cell + r * cell, z = iz * cell + hash2(iz, ix) * cell;
    const h = terrainHeight(x, z);
    if (h > 8 && h < 125 && !onRunway(x, z)) out.push({ x, z, h, s: 0.8 + r * 0.9 });
  }
  return out;
}
export function cloudsNear(cx, cz) {
  const out = [], cell = 1500;
  for (let ix = -3; ix <= 3; ix++) for (let iz = -3; iz <= 3; iz++) {
    const gx = Math.floor(cx / cell) + ix, gz = Math.floor(cz / cell) + iz;
    const r = hash2(gx * 13, gz * 17);
    if (r < 0.35) continue;
    out.push({ x: gx * cell + r * cell, z: gz * cell + hash2(gz, gx) * cell,
               y: 650 + r * 280, s: 170 + r * 220 });
  }
  return out;
}
export const STARS = Array.from({ length: 170 }, (_, i) => ({
  x: hash2(i, 3), y: hash2(i, 7) * 0.62, r: 0.6 + hash2(i, 11) * 1.5,
  tw: hash2(i, 13) * 6.28,
}));
export const LIGHTHOUSES = [
  { x: 620, z: 980 }, { x: -820, z: 1450 }, { x: 1500, z: 3350 },
  { x: -1550, z: 4950 }, { x: 350, z: 7450 },
];
