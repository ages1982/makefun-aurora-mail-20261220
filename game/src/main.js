// Aurora Mail Run — main loop and game modes. Title, flying, paused,
// crashed, complete. The world renders behind every screen so the title
// already shows the archipelago, the runway and the first ring.
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { newPlane, stepPlane } from './aircraft.js';
import { newSortie, stepMissions, currentObjective } from './missions.js';
import { makeCamera, drawSky, drawTerrain, drawRunway, drawObjectives,
         drawLighthouses, drawClouds, drawPlaneChase, drawCockpit } from './render.js';
import { drawHud, drawTitle, drawEnd, drawPaused } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const state = { mode: 'title', view: 'chase', time: 0,
                plane: newPlane(), sortie: newSortie() };
const shot = new URLSearchParams(location.search).get('shot');
const shotMode = shot ? applyShot(shot, state) : false;
if (state.mode === 'title') {  // title backdrop: posed over the home island
  Object.assign(state.plane, { x: -260, y: 290, z: -1650, heading: 0.1, roll: -0.18, speed: 60 });
}
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize); resize();
function restart() {
  state.plane = newPlane(); state.sortie = newSortie();
  state.mode = 'flying'; state.view = 'chase';
  status.textContent = 'New sortie. Thread Ring 1 over Home Light.';
}
let stallBeepAt = 0;
function update(dt) {
  const pressed = input.takePressed();
  if (pressed.has('m')) audio.toggleMute();
  if (state.mode === 'title') {
    state.time += dt;
    if (pressed.has('enter') || pressed.has(' ')) { audio.unlock(); restart(); }
    return;
  }
  if (pressed.has('r')) { audio.unlock(); restart(); return; }
  if (pressed.has('p') && (state.mode === 'flying' || state.mode === 'paused'))
    state.mode = state.mode === 'paused' ? 'flying' : 'paused';
  if (state.mode !== 'flying') return;
  if (pressed.has('c')) state.view = state.view === 'chase' ? 'cockpit' : 'chase';
  state.time += dt;
  const p = state.plane, s = state.sortie;
  const event = stepPlane(p, input.axis(), input, dt, state.time);
  const cue = stepMissions(s, p, pressed, dt);
  if (cue === 'ring') { audio.ring(); status.textContent = s.message; }
  if (cue === 'dropHit') status.textContent = s.message;
  if (cue === 'dropHit') audio.dropHit();
  if (cue === 'splash') audio.splash();
  if (p.stalled && state.time - stallBeepAt > 0.85) { stallBeepAt = state.time; audio.stall(); }
  if (event === 'touchdown') {
    audio.thump(false);
    if (!currentObjective(s)) {
      state.mode = 'complete'; audio.fanfare();
      status.textContent = 'Mail delivered and landed on runway 36.';
    } else {
      p.fuel = Math.min(100, p.fuel + 35);
      s.message = 'Touchdown! Refuelled +35 — throttle up (E) to take off again.';
      s.messageT = 7;
    }
  } else if (event === 'hard') {
    audio.thump(true);
    s.message = `Hard arrival — hull at ${Math.max(0, Math.round(p.hull))}%. Climb away and be gentle.`;
    s.messageT = 7;
  } else if (event === 'crash') {
    audio.thump(true); state.mode = 'crashed';
    status.textContent = 'Crashed. Press R to fly again.';
  }
  audio.engine(p.throttle, p.speed, state.mode === 'flying');
}
function draw() {
  const w = canvas.width, h = canvas.height;
  const camera = makeCamera(state, w, h);
  drawSky(ctx, w, h, state);
  drawTerrain(ctx, w, h, state, camera);
  drawRunway(ctx, state, camera);
  drawLighthouses(ctx, state, camera);
  drawObjectives(ctx, state, camera);
  drawClouds(ctx, state, camera);
  if (state.view === 'chase') drawPlaneChase(ctx, w, h, state);
  else drawCockpit(ctx, w, h, state);
  if (state.mode === 'flying' || state.mode === 'paused') drawHud(ctx, w, h, state);
  if (state.mode === 'title') { drawHud(ctx, w, h, state); drawTitle(ctx, w, h, state); }
  if (state.mode === 'complete' || state.mode === 'crashed') drawEnd(ctx, w, h, state);
  if (state.mode === 'paused') drawPaused(ctx, w, h);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shotMode) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
