// The HUD: compass tape with heading, speed and altitude tapes, mission
// card, throttle/fuel/hull gauges, attitude ball, vertical speed, wind,
// a live minimap of the archipelago, and title / pause / end screens.
import { COLORS, OBJECTIVES, ISLANDS } from './config.js';
import { currentObjective, objectiveDistance, finalScore } from './missions.js';
import { windAt } from './aircraft.js';

function panel(ctx, x, y, w, h, r = 10) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.strokeStyle = COLORS.panelLine; ctx.lineWidth = 1.2; ctx.stroke();
}
function text(ctx, str, x, y, size, color = COLORS.hudText, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(str, x, y);
}
export function headingDeg(p) { return ((p.heading * 57.2958) % 360 + 360) % 360; }
export function drawHud(ctx, w, h, state) {
  const p = state.plane, s = state.sortie, t = state.time;
  const hdg = headingDeg(p);
  // Compass tape across the top.
  panel(ctx, w / 2 - 215, 14, 430, 44);
  ctx.save(); ctx.beginPath(); ctx.roundRect(w / 2 - 215, 14, 430, 44, 10); ctx.clip();
  for (let d = -60; d <= 60; d += 5) {
    const deg = Math.round((hdg + d) / 5) * 5;
    const x = w / 2 + (deg - hdg) * 3.4;
    const norm = ((deg % 360) + 360) % 360;
    ctx.strokeStyle = 'rgba(200,230,250,0.8)'; ctx.lineWidth = norm % 30 === 0 ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, norm % 30 === 0 ? 32 : 38); ctx.stroke();
    if (norm % 30 === 0) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[norm] || String(norm / 10).padStart(2, '0');
      text(ctx, label, x, 30, 13, norm === 0 ? COLORS.gold : COLORS.hudText, 'center', 700);
    }
  }
  ctx.restore();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.moveTo(w / 2 - 7, 58); ctx.lineTo(w / 2 + 7, 58); ctx.lineTo(w / 2, 68);
  ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(hdg)).padStart(3, '0')}°`, w / 2, 86, 15, COLORS.hudText, 'center', 700);
  // Speed tape (knots) left, altitude tape (feet) right.
  tape(ctx, 22, h * 0.3, h * 0.4, p.speed * 1.944, 10, 'SPEED', 'kt');
  tape(ctx, w - 104, h * 0.3, h * 0.4, p.y * 3.281, 100, 'ALTITUDE', 'ft');
  // Mission card top-left.
  panel(ctx, 22, 14, 300, 104);
  const o = currentObjective(s);
  text(ctx, 'AURORA MAIL RUN', 38, 40, 15, COLORS.gold, 'left', 800);
  text(ctx, o ? o.name : 'Land on runway 36', 38, 64, 16, COLORS.hudText, 'left', 700);
  const dist = objectiveDistance(p, s);
  text(ctx, `${s.objective}/${OBJECTIVES.length} delivered · ${(dist / 1000).toFixed(1)} km · ${s.dropsLeft} parcels`,
       38, 86, 13, COLORS.hudDim);
  const mm = String(Math.floor(s.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(s.time % 60)).padStart(2, '0');
  text(ctx, `Score ${s.score} · ${mm}:${ss}`, 38, 106, 13, COLORS.hudDim);
  // Gauges bottom-left.
  panel(ctx, 22, h - 148, 252, 128);
  gauge(ctx, 38, h - 118, 196, 'THROTTLE', p.throttle, COLORS.teal);
  gauge(ctx, 38, h - 86, 196, 'FUEL', p.fuel / 100, p.fuel < 22 ? COLORS.warn : COLORS.gold);
  gauge(ctx, 38, h - 54, 196, 'HULL', p.hull / 100, p.hull < 35 ? COLORS.warn : COLORS.good);
  // Attitude ball + vertical speed, bottom centre-left.
  const ax = 330, ay = h - 92, ar = 46;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 6.29); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-p.roll);
  const pitchPx = p.pitch * 90;
  ctx.fillStyle = '#2a5d8f'; ctx.fillRect(-ar, -ar + pitchPx, ar * 2, ar - pitchPx);
  ctx.fillStyle = '#7a5a3a'; ctx.fillRect(-ar, pitchPx, ar * 2, ar);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-ar, pitchPx); ctx.lineTo(ar, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = COLORS.panelLine; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ax - 24, ay); ctx.lineTo(ax - 7, ay); ctx.lineTo(ax, ay + 6);
  ctx.lineTo(ax + 7, ay); ctx.lineTo(ax + 24, ay); ctx.stroke();
  text(ctx, 'ATTITUDE', ax, ay + ar + 18, 11, COLORS.hudDim, 'center', 700);
  panel(ctx, ax + 62, ay - 34, 150, 62);
  const vs = Math.round(p.verticalSpeed * 196.85);
  text(ctx, `VS ${vs >= 0 ? '+' : ''}${vs} fpm`, ax + 78, ay - 8, 14,
       vs < -900 ? COLORS.warn : COLORS.hudText, 'left', 700);
  const wind = windAt(t, p.y);
  const windKt = Math.round(Math.hypot(wind.east, wind.north) * 1.944);
  text(ctx, `WIND ${windKt} kt`, ax + 78, ay + 16, 13, COLORS.hudDim);
  drawMinimap(ctx, w, h, state);
  // Flight-path marker + target arrow.
  const cx = w / 2, cy = h * 0.46;
  ctx.strokeStyle = 'rgba(160,255,190,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 6.29);
  ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 12, cy);
  ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy - 12); ctx.stroke();
  if (o) {
    const bearing = Math.atan2(o.x - p.x, o.z - p.z);
    let rel = bearing - p.heading;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const axp = cx + Math.sin(rel) * 74, ayp = cy - Math.cos(rel) * 74;
    ctx.save(); ctx.translate(axp, ayp); ctx.rotate(rel);
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 8); ctx.lineTo(0, 3); ctx.lineTo(-8, 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  if (s.messageT > 0 && s.message) {
    ctx.font = '700 19px system-ui, sans-serif';
    const tw = ctx.measureText(s.message).width + 36;
    panel(ctx, w / 2 - tw / 2, h * 0.16, tw, 42, 21);
    text(ctx, s.message, w / 2, h * 0.16 + 28, 19, '#ffe9b0', 'center', 700);
  }
  if (p.stalled && Math.sin(t * 9) > -0.2)
    text(ctx, '⚠ STALL — nose down, add throttle', w / 2, h * 0.26, 22, COLORS.warn, 'center', 800);
  else if (p.fuel < 18 && p.fuel > 0)
    text(ctx, '⚠ LOW FUEL — finish the route or land to refuel', w / 2, h * 0.26, 18, COLORS.gold, 'center', 800);
  else if (p.fuel <= 0)
    text(ctx, '⚠ ENGINE OUT — glide her home', w / 2, h * 0.26, 20, COLORS.warn, 'center', 800);
}
function tape(ctx, x, y, height, value, step, label, unit) {
  panel(ctx, x, y, 82, height);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, 82, height, 10); ctx.clip();
  const mid = y + height / 2, pxPer = height / (step * 6);
  for (let v = Math.floor((value - step * 3) / step) * step; v <= value + step * 3; v += step) {
    if (v < 0) continue;
    const ty = mid - (v - value) * pxPer;
    ctx.strokeStyle = 'rgba(200,230,250,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 52, ty); ctx.lineTo(x + 66, ty); ctx.stroke();
    text(ctx, String(v), x + 48, ty + 4, 12, COLORS.hudDim, 'right');
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,201,77,0.92)';
  ctx.beginPath(); ctx.roundRect(x + 6, mid - 15, 70, 30, 6); ctx.fill();
  text(ctx, `${Math.round(value)}`, x + 41, mid + 6, 17, COLORS.ink, 'center', 800);
  text(ctx, label, x + 41, y - 8, 11, COLORS.hudDim, 'center', 700);
  text(ctx, unit, x + 41, y + height + 18, 11, COLORS.hudDim, 'center', 700);
}
function gauge(ctx, x, y, wdt, label, frac, color) {
  text(ctx, label, x, y + 4, 11, COLORS.hudDim, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 74, y - 7, wdt - 74, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 74, y - 7, Math.max(4, (wdt - 74) * Math.max(0, Math.min(1, frac))), 13, 6); ctx.fill();
  text(ctx, `${Math.round(frac * 100)}%`, x + wdt + 4, y + 4, 11, COLORS.hudText);
}
function drawMinimap(ctx, w, h, state) {
  const p = state.plane, s = state.sortie;
  const size = 196, x = w - size - 22, y = h - size - 22;
  panel(ctx, x, y, size, size, 12);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, size, size, 12); ctx.clip();
  const scale = size / 9800, ox = x + size / 2, oy = y + size * 0.72;
  const plot = (wx, wz) => [ox + wx * scale, oy - wz * scale];
  for (const isl of ISLANDS) {
    const [ix, iy] = plot(isl.x, isl.z);
    ctx.fillStyle = isl.h <= 16 ? '#4d8a5f' : '#35684c';
    ctx.beginPath(); ctx.arc(ix, iy, Math.max(3, isl.r * scale * 0.72), 0, 6.29); ctx.fill();
  }
  const [rx, ry] = plot(0, 0);
  ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx, ry + 12); ctx.lineTo(rx, ry - 12); ctx.stroke();
  text(ctx, '36', rx + 7, ry + 4, 10, COLORS.hudText, 'left', 700);
  OBJECTIVES.forEach((o, i) => {
    const [oxp, oyp] = plot(o.x, o.z);
    ctx.fillStyle = i < s.objective ? COLORS.good : i === s.objective ? COLORS.gold : 'rgba(200,220,235,0.75)';
    ctx.beginPath(); ctx.arc(oxp, oyp, i === s.objective ? 5 : 3.4, 0, 6.29); ctx.fill();
    if (i === s.objective) { ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(oxp, oyp, 9 + Math.sin(state.time * 4) * 2, 0, 6.29); ctx.stroke(); }
  });
  const [px, py] = plot(p.x, p.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(p.heading);
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill(); ctx.restore();
  text(ctx, 'N ↑', x + 12, y + 20, 12, COLORS.gold, 'left', 800);
  text(ctx, 'MAIL ROUTE', x + size - 12, y + 20, 11, COLORS.hudDim, 'right', 700);
  ctx.restore();
}
export function drawTitle(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(6,14,28,0.42)'; ctx.fillRect(0, 0, w, h);
  text(ctx, 'AURORA MAIL RUN', w / 2, h * 0.24, Math.min(64, w * 0.055), '#fff6e0', 'center', 900);
  text(ctx, 'Twilight post over the archipelago — seven lighthouse rings, two parcel drops, one runway home.',
       w / 2, h * 0.24 + 42, 17, '#cfe8f7', 'center', 600);
  panel(ctx, w / 2 - 330, h * 0.38, 660, 218, 16);
  const lines = [
    ['Fly', 'Arrow keys / WASD pitch & bank · hold mouse to steer'],
    ['Throttle', 'Q / E · Shift boost (thirsty) · Space air-brake'],
    ['Deliver', 'Thread the gold ring · F drops a parcel — lead the buoy'],
    ['Views', 'C chase / cockpit · P pause · R restart · M mute'],
    ['Beware', 'Stalls below 52 kt · gusts over the water · hard arrivals bend the hull'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, w / 2 - 300, h * 0.38 + 44 + i * 36, 16, COLORS.gold, 'left', 800);
    text(ctx, v, w / 2 - 190, h * 0.38 + 44 + i * 36, 16, COLORS.hudText);
  });
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER to take off', w / 2, h * 0.38 + 268, 24, COLORS.gold, 'center', 800);
  ctx.globalAlpha = 1;
}
export function drawEnd(ctx, w, h, state) {
  const p = state.plane, s = state.sortie;
  ctx.fillStyle = 'rgba(6,14,28,0.55)'; ctx.fillRect(0, 0, w, h);
  const won = state.mode === 'complete';
  text(ctx, won ? 'MAIL DELIVERED!' : 'SHE\'S DOWN', w / 2, h * 0.3, 54,
       won ? COLORS.good : COLORS.warn, 'center', 900);
  text(ctx, won ? 'Every ring threaded, every parcel dropped, and a gentle arrival on runway 36.'
                : 'The archipelago keeps her this time. The mail, mostly, is dry.',
       w / 2, h * 0.3 + 44, 17, '#cfe8f7', 'center');
  panel(ctx, w / 2 - 240, h * 0.42, 480, 190, 16);
  const rows = [
    ['Delivered', `${s.objective} / ${OBJECTIVES.length}`],
    ['Flight time', `${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`],
    ['Fuel / hull left', `${Math.round(p.fuel)}% / ${Math.round(p.hull)}%`],
    ['Final score', String(won ? finalScore(s, p) : s.score)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, w / 2 - 200, h * 0.42 + 46 + i * 40, 17, COLORS.hudDim);
    text(ctx, v, w / 2 + 200, h * 0.42 + 46 + i * 40, 19, COLORS.hudText, 'right', 800);
  });
  text(ctx, 'Press R to fly the route again', w / 2, h * 0.42 + 238, 20, COLORS.gold, 'center', 800);
}
export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(6,14,28,0.45)'; ctx.fillRect(0, 0, w, h);
  text(ctx, 'PAUSED', w / 2, h / 2, 44, '#fff6e0', 'center', 900);
  text(ctx, 'P to resume · R to restart', w / 2, h / 2 + 42, 17, '#cfe8f7', 'center');
}
