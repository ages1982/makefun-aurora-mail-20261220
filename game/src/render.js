// Rendering: a painter's-projection twilight archipelago — aurora sky,
// island terrain grid over a glittering sea, runway 36 with edge lights,
// lighthouse beams, glowing mail rings, and the coral seaplane herself
// in chase view (or her lit instrument panel in cockpit view).
import { COLORS, OBJECTIVES, WORLD } from './config.js';
import { terrainHeight, groundKind, pinesNear, cloudsNear, STARS, LIGHTHOUSES, hash2 } from './world.js';

export function makeCamera(state, w, h) {
  const p = state.plane;
  const fwd = { x: Math.sin(p.heading), z: Math.cos(p.heading) };
  const right = { x: Math.cos(p.heading), z: -Math.sin(p.heading) };
  const chase = state.view === 'chase';
  const cam = chase
    ? { x: p.x - fwd.x * 62, y: p.y + 17, z: p.z - fwd.z * 62 }
    : { x: p.x + fwd.x * 4, y: p.y + 3.2, z: p.z + fwd.z * 4 };
  const pitch = p.pitch * (chase ? 0.5 : 0.92) - (chase ? 0.045 : 0);
  const roll = p.roll * (chase ? 0.38 : 0.92);
  const focal = h * 0.92, cx = w / 2, cy = h * (chase ? 0.46 : 0.5);
  const cosR = Math.cos(-roll), sinR = Math.sin(-roll);
  return {
    cam, fwd, right, chase,
    project(x, y, z) {
      const rx = x - cam.x, rz = z - cam.z;
      const depth = rx * fwd.x + rz * fwd.z;
      if (depth < 6) return null;
      const side = rx * right.x + rz * right.z;
      const up = (y - cam.y) - depth * Math.tan(pitch);
      let sx = cx + (side / depth) * focal;
      let sy = cy - (up / depth) * focal;
      const dx = sx - cx, dy = sy - cy;
      sx = cx + dx * cosR - dy * sinR;
      sy = cy + dx * sinR + dy * cosR;
      return { x: sx, y: sy, depth, scale: focal / depth };
    },
  };
}
function poly(ctx, pts, fill) {
  if (pts.some((pt) => !pt)) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f),
        b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
export function drawSky(ctx, w, h, state) {
  const t = state.time;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, COLORS.skyTop); grad.addColorStop(0.42, COLORS.skyMid);
  grad.addColorStop(0.62, '#7a5a7d'); grad.addColorStop(0.72, COLORS.skyGlow);
  grad.addColorStop(0.78, '#2c4a6b'); grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  for (const s of STARS) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.fillStyle = `rgba(235,245,255,${a})`;
    ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, 6.29); ctx.fill();
  }
  // Aurora ribbons: three translucent curtains waving over the north.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const y = h * (0.07 + band * 0.055) + Math.sin(x * 0.004 + t * 0.24 + band * 1.9) * 26
              + Math.sin(x * 0.011 - t * 0.13) * 9;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 24) {
      const y = h * (0.17 + band * 0.055) + Math.sin(x * 0.004 + t * 0.24 + band * 1.9) * 30;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = ['rgba(64,255,170,0.20)', 'rgba(64,210,255,0.15)', 'rgba(170,110,255,0.12)'][band];
    ctx.fill();
  }
  // Moon with a halo, low sunset ember on the west horizon.
  const mx = w * 0.82, my = h * 0.15;
  const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
  halo.addColorStop(0, 'rgba(240,248,255,0.5)'); halo.addColorStop(1, 'rgba(240,248,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(mx - 90, my - 90, 180, 180);
  ctx.fillStyle = '#eef4fb'; ctx.beginPath(); ctx.arc(mx, my, 21, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(190,205,225,0.8)';
  ctx.beginPath(); ctx.arc(mx - 7, my - 4, 4, 0, 6.29); ctx.arc(mx + 6, my + 8, 3, 0, 6.29); ctx.fill();
  const ember = ctx.createRadialGradient(w * 0.1, h * 0.7, 8, w * 0.1, h * 0.7, w * 0.42);
  ember.addColorStop(0, 'rgba(255,150,80,0.34)'); ember.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = ember; ctx.fillRect(0, h * 0.3, w * 0.62, h * 0.55);
}
export function drawTerrain(ctx, w, h, state, camera) {
  const p = state.plane, step = 160, range = 2560;
  const gx = Math.round(p.x / step) * step, gz = Math.round(p.z / step) * step;
  const cells = [];
  for (let ix = -range; ix < range; ix += step) for (let iz = -range; iz < range; iz += step) {
    const x = gx + ix, z = gz + iz;
    const corners = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      .map(([cx, cz]) => ({ x: cx, z: cz, h: Math.max(terrainHeight(cx, cz), 0) }));
    const midH = corners.reduce((a, c) => a + c.h, 0) / 4;
    const pts = corners.map((c) => camera.project(c.x, c.h, c.z));
    if (pts.some((pt) => !pt)) continue;
    const depth = pts.reduce((a, pt) => a + pt.depth, 0) / 4;
    if (depth > WORLD.viewDistance) continue;
    cells.push({ corners, pts, depth, midH, x, z });
  }
  cells.sort((a, b) => b.depth - a.depth);
  const kindColor = { sea: COLORS.seaDeep, sand: COLORS.sand, grass: COLORS.grass,
                      forest: COLORS.forest, rock: COLORS.rock, snow: COLORS.snow };
  for (const cell of cells) {
    const kind = groundKind(cell.x + step / 2, cell.z + step / 2,
                            terrainHeight(cell.x + step / 2, cell.z + step / 2));
    const fog = Math.max(0.45, 1 - cell.depth / 6200);
    const vary = 0.96 + hash2(cell.x / step, cell.z / step) * 0.08;
    let color = shade(kindColor[kind], fog * vary);
    if (kind === 'sea' && cell.midH <= 0.1)
      color = shade(hash2(cell.x, cell.z) > 0.5 ? COLORS.seaDeep : COLORS.seaShallow, fog * vary);
    poly(ctx, cell.pts, color);
    if (kind === 'sea' && cell.depth < 2400) {          // sunset glints on the water
      ctx.strokeStyle = `rgba(255,190,130,${0.24 * fog})`; ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const r = hash2(cell.x + i * 37, cell.z - i * 53);
        const gx2 = cell.pts[0].x + (cell.pts[1].x - cell.pts[0].x) * r;
        const gy2 = cell.pts[0].y + (cell.pts[3].y - cell.pts[0].y) * hash2(cell.z, cell.x + i);
        ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2 + 9 + r * 14, gy2); ctx.stroke();
      }
    }
  }
  // Pines as dark triangles with snowy tips on the high islands.
  for (const pine of pinesNear(p.x, p.z, 2100)) {
    const base = camera.project(pine.x, pine.h, pine.z);
    if (!base || base.depth > 3400) continue;
    const s = Math.max(2, 30 * pine.s * base.scale);
    ctx.fillStyle = shade('#173d2a', Math.max(0.5, 1 - base.depth / 5200));
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - s); ctx.lineTo(base.x - s * 0.34, base.y);
    ctx.lineTo(base.x + s * 0.34, base.y); ctx.closePath(); ctx.fill();
  }
}
export function drawRunway(ctx, state, camera) {
  const p = state.plane;
  if (Math.hypot(p.x, p.z) > 4600) return;
  const y = WORLD.airfieldY + 0.6, hw = WORLD.runwayHalfWidth, hl = WORLD.runwayHalfLength;
  const seg = 8;
  for (let i = 0; i < seg; i++) {
    const z0 = -hl + (2 * hl * i) / seg, z1 = -hl + (2 * hl * (i + 1)) / seg;
    poly(ctx, [camera.project(-hw, y, z0), camera.project(hw, y, z0),
               camera.project(hw, y, z1), camera.project(-hw, y, z1)],
         i % 2 ? '#39424f' : '#414c5b');
  }
  ctx.strokeStyle = 'rgba(246,234,210,0.95)'; ctx.lineWidth = 2.4;
  for (let z = -hl + 60; z < hl - 40; z += 95) {        // centreline dashes
    const a = camera.project(0, y + 0.3, z), b = camera.project(0, y + 0.3, z + 46);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (const side of [-1, 1]) for (let i = -4; i <= 4; i++) {   // threshold piano keys
    const x = side * (6 + Math.abs(i) * 0 + (i + 4) * 0) + i * 6.4;
    poly(ctx, [camera.project(x - 1.7, y + 0.3, -hl + 8), camera.project(x + 1.7, y + 0.3, -hl + 8),
               camera.project(x + 1.7, y + 0.3, -hl + 62), camera.project(x - 1.7, y + 0.3, -hl + 62)],
         '#f6ead2');
    if (side > 0) break;
  }
  const num = camera.project(0, y + 1, -hl + 130);
  if (num && num.depth < 2600) {
    ctx.fillStyle = 'rgba(246,234,210,0.96)';
    ctx.font = `700 ${Math.max(9, 44 * num.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('36', num.x, num.y);
  }
  for (let z = -hl; z <= hl; z += 78) for (const side of [-1, 1]) {  // edge lights
    const pt = camera.project(side * (hw + 7), y + 1.6, z);
    if (!pt) continue;
    const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, Math.max(3, 9 * pt.scale));
    glow.addColorStop(0, 'rgba(255,215,130,0.95)'); glow.addColorStop(1, 'rgba(255,215,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(3, 9 * pt.scale), 0, 6.29); ctx.fill();
  }
  drawBuilding(ctx, camera, -150, -260, 95, 34, 120, '#8a4a3a', '#5d3128');   // hangar
  drawBuilding(ctx, camera, -185, 60, 60, 26, 80, '#7a6a55', '#4c4132');
  drawBuilding(ctx, camera, 215, -80, 30, 58, 30, '#cfd8de', '#31506b');      // tower
  const cab = camera.project(215, WORLD.airfieldY + 63, -80);
  if (cab) { ctx.fillStyle = 'rgba(160,230,255,0.9)';
    ctx.fillRect(cab.x - 13 * cab.scale, cab.y - 8 * cab.scale, 26 * cab.scale, 13 * cab.scale); }
}
function drawBuilding(ctx, camera, x, z, wdt, hgt, dep, wall, roof) {
  const y = WORLD.airfieldY;
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
    camera.project(x + sx * wdt / 2, y, z + sz * dep / 2));
  const t = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
    camera.project(x + sx * wdt / 2, y + hgt, z + sz * dep / 2));
  for (let i = 0; i < 4; i++) poly(ctx, [c[i], c[(i + 1) % 4], t[(i + 1) % 4], t[i]], shade(wall, 0.82 + i * 0.07));
  poly(ctx, t, roof);
}
export function drawObjectives(ctx, state, camera) {
  const t = state.time, s = state.sortie;
  OBJECTIVES.forEach((o, i) => {
    const done = i < s.objective, active = i === s.objective;
    if (o.kind === 'drop') {
      const base = camera.project(o.x, 3, o.z);
      if (!base || base.depth > 5200) return;
      const r = Math.max(4, 150 * base.scale);
      ctx.strokeStyle = done ? 'rgba(94,224,138,0.5)' : active ? 'rgba(255,201,77,0.95)' : 'rgba(200,220,235,0.45)';
      ctx.lineWidth = active ? 3 : 1.6;
      ctx.beginPath(); ctx.ellipse(base.x, base.y, r, r * 0.3, 0, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(base.x - 3 * base.scale, base.y - 26 * base.scale, 6 * base.scale, 26 * base.scale);
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath(); ctx.moveTo(base.x, base.y - 26 * base.scale);
      ctx.lineTo(base.x + 20 * base.scale, base.y - 20 * base.scale);
      ctx.lineTo(base.x, base.y - 14 * base.scale); ctx.closePath(); ctx.fill();
      if (active) label(ctx, base, 'DROP ZONE', -34 * base.scale);
      return;
    }
    const c = camera.project(o.x, o.y, o.z);
    if (!c || c.depth > 6200) return;
    const r = Math.max(5, WORLD.ringRadius * c.scale * (active ? 1 + Math.sin(t * 3.2) * 0.03 : 1));
    if (active) {                                        // beacon pillar of light
      const top = camera.project(o.x, o.y + 560, o.z), bot = camera.project(o.x, 0, o.z);
      if (top && bot) {
        const grad = ctx.createLinearGradient(0, top.y, 0, bot.y);
        grad.addColorStop(0, 'rgba(255,201,77,0)'); grad.addColorStop(1, 'rgba(255,201,77,0.28)');
        ctx.fillStyle = grad;
        ctx.fillRect(c.x - r * 0.16, top.y, r * 0.32, bot.y - top.y);
      }
    }
    ctx.lineWidth = Math.max(2, (active ? 7 : 4) * c.scale);
    ctx.strokeStyle = done ? 'rgba(94,224,138,0.55)' : active ? COLORS.gold : 'rgba(190,220,240,0.6)';
    ctx.shadowColor = active ? 'rgba(255,180,60,0.9)' : 'transparent';
    ctx.shadowBlur = active ? 18 : 0;
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 6.29); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, 1.6 * c.scale);
    ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.86, 0, 6.29); ctx.stroke();
    for (let k = 0; k < 8; k++) {                        // bulbs around the ring
      const a = (k / 8) * 6.283 + t * (active ? 0.7 : 0.12);
      ctx.fillStyle = done ? '#5ee08a' : '#ffe9b0';
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, Math.max(1.4, 3.4 * c.scale), 0, 6.29);
      ctx.fill();
    }
    if (active || c.depth < 2600) label(ctx, c, o.name.split('·')[0].trim().toUpperCase(), -r - 12);
  });
  for (const parcel of s.parcels) {                      // falling parcel + parachute
    const pt = camera.project(parcel.x, parcel.y, parcel.z);
    if (!pt) continue;
    const sc = Math.max(2, 9 * pt.scale);
    ctx.fillStyle = COLORS.coral;
    ctx.beginPath(); ctx.arc(pt.x, pt.y - sc * 1.5, sc * 1.15, 3.14, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(240,248,255,0.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pt.x - sc, pt.y - sc * 1.4); ctx.lineTo(pt.x, pt.y);
    ctx.moveTo(pt.x + sc, pt.y - sc * 1.4); ctx.lineTo(pt.x, pt.y); ctx.stroke();
    ctx.fillStyle = '#b07a45'; ctx.fillRect(pt.x - sc * 0.55, pt.y, sc * 1.1, sc * 0.9);
  }
}
function label(ctx, pt, text, dy) {
  ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,16,30,0.62)';
  const wdt = ctx.measureText(text).width + 14;
  ctx.fillRect(pt.x - wdt / 2, pt.y + dy - 12, wdt, 19);
  ctx.fillStyle = '#ffe9b0'; ctx.fillText(text, pt.x, pt.y + dy + 2);
}
export function drawLighthouses(ctx, state, camera) {
  const t = state.time;
  for (const [i, lh] of LIGHTHOUSES.entries()) {
    const ground = Math.max(terrainHeight(lh.x, lh.z), 0);
    const base = camera.project(lh.x, ground, lh.z);
    const top = camera.project(lh.x, ground + 88, lh.z);
    if (!base || !top || base.depth > 5200) continue;
    const wdt = Math.max(2, 15 * base.scale);
    for (let band = 0; band < 4; band++) {
      const y0 = base.y + (top.y - base.y) * (band / 4);
      const y1 = base.y + (top.y - base.y) * ((band + 1) / 4);
      ctx.fillStyle = band % 2 ? '#e8e2d4' : '#c94f3d';
      ctx.fillRect(base.x - wdt / 2, y1, wdt, y0 - y1);
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(2, 6 * base.scale), 0, 6.29); ctx.fill();
    const ang = t * 0.45 + i * 1.7;                       // rotating beam
    const beamLen = Math.max(30, 420 * base.scale);
    const grad = ctx.createLinearGradient(top.x, top.y, top.x + Math.cos(ang) * beamLen, top.y + Math.sin(ang) * beamLen * 0.22);
    grad.addColorStop(0, 'rgba(255,233,168,0.34)'); grad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + Math.cos(ang) * beamLen, top.y + Math.sin(ang) * beamLen * 0.22 - 13 * base.scale);
    ctx.lineTo(top.x + Math.cos(ang) * beamLen, top.y + Math.sin(ang) * beamLen * 0.22 + 13 * base.scale);
    ctx.closePath(); ctx.fill();
  }
}
export function drawClouds(ctx, state, camera) {
  for (const cloud of cloudsNear(state.plane.x, state.plane.z)) {
    const pt = camera.project(cloud.x, cloud.y, cloud.z);
    if (!pt || pt.depth > 5600) continue;
    const r = cloud.s * pt.scale;
    ctx.fillStyle = 'rgba(226,222,240,0.13)';
    for (const [dx, dy, s] of [[0, 0, 1], [-0.55, 0.1, 0.68], [0.55, 0.08, 0.74], [0.1, -0.24, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(pt.x + dx * r, pt.y + dy * r * 0.4, r * s, r * s * 0.3, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,170,120,0.08)';
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y + r * 0.16, r * 0.92, r * 0.2, 0, 0, 6.29); ctx.fill();
  }
}
// The seaplane in chase view: coral high wing, cream fuselage, twin
// floats, spinning prop, lit canopy instruments, red/green nav lights.
export function drawPlaneChase(ctx, w, h, state) {
  const p = state.plane, t = state.time;
  const cx = w / 2, cy = h * 0.60, s = Math.min(w, h) / 500;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.roll * 0.82);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,22,38,0.35)';                  // soft shadow blob below
  ctx.beginPath(); ctx.ellipse(0, 118, 128, 17, 0, 0, 6.29); ctx.fill();
  for (const side of [-1, 1]) {                           // floats + struts
    ctx.strokeStyle = '#31506b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 26, 22); ctx.lineTo(side * 44, 62);
    ctx.moveTo(side * 10, 30); ctx.lineTo(side * 44, 62); ctx.stroke();
    ctx.fillStyle = COLORS.teal;
    ctx.beginPath(); ctx.ellipse(side * 44, 68, 34, 9, side * 0.05, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(side * 44, 64, 29, 4, side * 0.05, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = COLORS.coral;                           // tailplane + fin
  ctx.beginPath(); ctx.moveTo(-84, 30); ctx.lineTo(84, 30); ctx.lineTo(64, 46); ctx.lineTo(-64, 46);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-7, 14); ctx.lineTo(0, -44); ctx.lineTo(11, 14); ctx.closePath();
  ctx.fillStyle = COLORS.teal; ctx.fill();
  ctx.fillStyle = COLORS.gold; ctx.beginPath(); ctx.arc(1, -30, 6, 0, 6.29); ctx.fill();
  const body = ctx.createLinearGradient(0, -46, 0, 44);   // fuselage
  body.addColorStop(0, '#fff6e0'); body.addColorStop(0.55, COLORS.cream); body.addColorStop(1, '#cbb490');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 2, 27, 47, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath(); ctx.ellipse(0, 34, 19, 11, 0, 0, 6.29); ctx.fill();   // coral belly stripe
  for (const side of [-1, 1]) {                           // high wing, slight dihedral
    const grad = ctx.createLinearGradient(side * 18, 0, side * 205, 0);
    grad.addColorStop(0, '#ff7d5c'); grad.addColorStop(1, '#e04e33');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 16, -34); ctx.lineTo(side * 208, -52); ctx.lineTo(side * 214, -34);
    ctx.lineTo(side * 20, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.cream;
    ctx.beginPath(); ctx.moveTo(side * 168, -49); ctx.lineTo(side * 208, -52);
    ctx.lineTo(side * 214, -34); ctx.lineTo(side * 172, -31); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,20,0.5)'; ctx.lineWidth = 2;   // aileron line
    ctx.beginPath(); ctx.moveTo(side * 120, -27); ctx.lineTo(side * 206, -40); ctx.stroke();
    const light = side < 0 ? '#ff4040' : '#3dff7a';             // nav lights
    const glow = ctx.createRadialGradient(side * 212, -43, 0, side * 212, -43, 17);
    glow.addColorStop(0, light); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(side * 212, -43, 17, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#31506b'; ctx.lineWidth = 4;          // wing struts
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 14, 18); ctx.lineTo(side * 96, -30); ctx.stroke();
  }
  const canopy = ctx.createLinearGradient(0, -52, 0, -8);  // canopy + lit instruments
  canopy.addColorStop(0, 'rgba(170,230,255,0.95)'); canopy.addColorStop(1, 'rgba(40,90,130,0.95)');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -30, 17, 25, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#12283e'; ctx.fillRect(-13, -22, 26, 13);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#5ee08a', '#ffc94d', '#6fd3ff', '#ff8a70'][i];
    ctx.beginPath(); ctx.arc(-9 + i * 6, -15.5, 2.1, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-6, -42, 5, 12, -0.4, 0, 6.29); ctx.fill();
  // Propeller: translucent disc + two blades at the nose (top of frame).
  ctx.save(); ctx.translate(0, -58);
  ctx.fillStyle = 'rgba(220,235,245,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 46, 10, 0, 0, 6.29); ctx.fill();
  ctx.rotate(Math.sin(p.propAngle) * 0.5);
  ctx.fillStyle = 'rgba(40,32,28,0.88)';
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 4.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.ellipse(-41, 0, 4.5, 4.5, 0, 0, 6.29);
  ctx.ellipse(41, 0, 4.5, 4.5, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#31506b'; ctx.beginPath(); ctx.arc(0, -56, 7, 0, 6.29); ctx.fill();
  if (state.sortie.objective < OBJECTIVES.length) {        // mail sack in the open hatch
    ctx.fillStyle = '#b07a45'; ctx.beginPath(); ctx.ellipse(0, 16, 11, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff6e0'; ctx.font = '700 8px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('MAIL', 0, 19);
  }
  ctx.restore();
  void t;
}
// Cockpit view: windshield frame, nose and prop ahead, and a dashboard
// of six lit gauges with a yoke that turns with your bank.
export function drawCockpit(ctx, w, h, state) {
  const p = state.plane;
  ctx.fillStyle = 'rgba(16,28,44,0.96)';
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.66);
  ctx.quadraticCurveTo(w / 2, h * 0.56, w, h * 0.66); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0a1626'; ctx.lineWidth = Math.max(10, w * 0.016);
  ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.7); ctx.lineTo(w * 0.2, 0);
  ctx.moveTo(w * 0.94, h * 0.7); ctx.lineTo(w * 0.8, 0); ctx.stroke();
  // Nose + prop disc centre-frame.
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.665, w * 0.038, h * 0.052, 0, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(220,235,245,0.15)';
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.585, w * 0.11, h * 0.028, 0, 0, 6.29); ctx.fill();
  ctx.save(); ctx.translate(w / 2, h * 0.585); ctx.rotate(Math.sin(p.propAngle) * 0.45);
  ctx.fillStyle = 'rgba(40,32,28,0.9)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.105, h * 0.011, 0, 0, 6.29); ctx.fill(); ctx.restore();
  const gauges = [
    ['SPEED', p.speed * 1.944 / 160], ['ALT', (p.y * 3.281 % 1000) / 1000],
    ['CLIMB', 0.5 + p.verticalSpeed / 40], ['HDG', ((p.heading * 57.3) % 360 + 360) % 360 / 360],
    ['FUEL', p.fuel / 100], ['RPM', p.throttle],
  ];
  gauges.forEach(([name, frac], i) => {
    const gx = w * (0.3 + i * 0.08), gy = h * 0.8, r = Math.min(w, h) * 0.042;
    ctx.fillStyle = '#0d1d30'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(140,220,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.29); ctx.stroke();
    for (let k = 0; k <= 8; k++) {
      const a = 2.35 + k * 0.58;
      ctx.strokeStyle = 'rgba(200,230,250,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * r * 0.78, gy + Math.sin(a) * r * 0.78);
      ctx.lineTo(gx + Math.cos(a) * r * 0.92, gy + Math.sin(a) * r * 0.92); ctx.stroke();
    }
    const a = 2.35 + Math.max(0, Math.min(1, frac)) * 4.64;
    ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(a) * r * 0.8, gy + Math.sin(a) * r * 0.8); ctx.stroke();
    ctx.fillStyle = '#eaf6ff'; ctx.font = `700 ${Math.max(9, r * 0.34)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText(name, gx, gy + r * 0.52);
  });
  ctx.save(); ctx.translate(w / 2, h * 0.95); ctx.rotate(p.roll * 0.9);   // yoke
  ctx.strokeStyle = '#26394f'; ctx.lineWidth = Math.min(w, h) * 0.018;
  ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) * 0.085, 3.4, 6.0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, Math.min(w, h) * 0.09); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = p.stalled ? '#ff5252' : '#5ee08a';                        // warning lamp
  ctx.beginPath(); ctx.arc(w * 0.5, h * 0.695, Math.min(w, h) * 0.012, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#eaf6ff'; ctx.font = `700 ${Math.max(10, h * 0.016)}px system-ui`;
  ctx.textAlign = 'center'; ctx.fillText(p.stalled ? 'STALL' : 'MAIL ABOARD', w / 2, h * 0.715);
}
