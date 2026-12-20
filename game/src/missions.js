// The mail sortie: thread each lighthouse ring in order, drop parcels
// onto the buoys with F (they fall with your speed — lead the target),
// then bring her home to runway 36. Score rewards speed, fuel and hull.
import { OBJECTIVES, WORLD } from './config.js';

export function newSortie() {
  return { objective: 0, score: 0, time: 0, parcels: [], dropsLeft: 6,
           message: 'Thread Ring 1 — the gold circle over Home Light.',
           messageT: 8, finished: false };
}
export function currentObjective(s) { return OBJECTIVES[s.objective] || null; }
export function objectiveDistance(p, s) {
  const o = currentObjective(s);
  if (!o) return Math.hypot(p.x, p.z);
  return Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z);
}
function say(s, text) { s.message = text; s.messageT = 7; }
// Returns 'ring' | 'dropHit' | 'splash' | null for sound cues.
export function stepMissions(s, p, pressed, dt) {
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  let cue = null;
  const o = currentObjective(s);
  if (o && o.kind === 'ring') {
    const d = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z);
    if (d < WORLD.ringRadius) {
      const bonus = 300 + Math.round(Math.max(0, 240 - s.time)) ;
      s.score += bonus; s.objective++;
      const next = currentObjective(s);
      say(s, next ? `${o.name} threaded! +${bonus}. Next: ${next.name}.`
                  : `${o.name} threaded! +${bonus}. All mail delivered — land on runway 36.`);
      cue = 'ring';
    }
  }
  if (pressed.has('f') && s.dropsLeft > 0 && !p.grounded) {
    s.dropsLeft--;
    s.parcels.push({ x: p.x, y: p.y - 4, z: p.z,
      vx: Math.sin(p.heading) * p.speed, vz: Math.cos(p.heading) * p.speed, vy: 0 });
    say(s, `Parcel away! ${s.dropsLeft} left in the hold.`);
  }
  for (const parcel of s.parcels) {
    if (parcel.done) continue;
    parcel.vy -= 22 * dt;
    parcel.x += parcel.vx * dt; parcel.z += parcel.vz * dt; parcel.y += parcel.vy * dt;
    parcel.vx *= (1 - dt * 0.55); parcel.vz *= (1 - dt * 0.55);
    if (parcel.y <= 2) {
      parcel.done = true;
      const target = currentObjective(s);
      if (target && target.kind === 'drop' &&
          Math.hypot(parcel.x - target.x, parcel.z - target.z) < 150) {
        const bullseye = Math.hypot(parcel.x - target.x, parcel.z - target.z) < 55;
        const bonus = bullseye ? 520 : 340;
        s.score += bonus; s.objective++;
        const next = currentObjective(s);
        say(s, `${bullseye ? 'Bullseye!' : 'Parcel delivered!'} +${bonus}.` +
               (next ? ` Next: ${next.name}.` : ' All mail delivered — land on runway 36.'));
        cue = 'dropHit';
      } else { say(s, 'Splash — the parcel missed the buoy. Lead the target and drop lower.'); cue = 'splash'; }
    }
  }
  s.parcels = s.parcels.filter((parcel) => !parcel.done);
  return cue;
}
export function finalScore(s, p) {
  return s.score + Math.round(p.fuel * 4 + p.hull * 3 + Math.max(0, 900 - s.time));
}
