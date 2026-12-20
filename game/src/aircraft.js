// The flight model: throttle and pitch trade speed for altitude, banked
// turns bleed energy, slow flight stalls, boost drinks fuel, and arrivals
// are judged — a gentle runway touchdown, a hard one that bends the hull,
// or a crash. Wind gusts push her sideways over the water.
import { PLANE, WORLD } from './config.js';
import { terrainHeight, onRunway } from './world.js';

export function newPlane() {
  return { x: 0, y: 300, z: -1500, heading: 0, pitch: 0.02, roll: 0,
           speed: 62, throttle: 0.66, fuel: PLANE.startFuel,
           hull: PLANE.startHull, verticalSpeed: 0, stalled: false,
           grounded: false, propAngle: 0 };
}
export function windAt(time, y) {
  // A slow veering breeze, stronger up high, gusting in waves.
  const gust = Math.sin(time * 0.23) + Math.sin(time * 0.071 + 1.7) * 0.7;
  return { east: 3.2 + gust * 1.6 + y * 0.004, north: -1.4 + Math.cos(time * 0.11) * 1.2 };
}
// Advances the plane; returns events: 'touchdown' | 'hard' | 'crash' | null.
export function stepPlane(p, axis, input, dt, time) {
  const keys = input.keys;
  if (keys.has('e')) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (keys.has('q')) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  const boost = keys.has('shift') && p.fuel > 0;
  const brake = keys.has(' ');
  const authority = Math.min(1, p.speed / 46);          // controls go soft when slow
  p.pitch += axis.pitch * dt * 0.62 * authority;
  p.pitch += (0 - p.pitch) * dt * 0.12;                 // gentle self-level
  p.pitch = Math.max(-0.62, Math.min(0.58, p.pitch));
  const targetRoll = axis.bank * 1.05;
  p.roll += (targetRoll - p.roll) * Math.min(1, dt * 3.4);
  p.stalled = p.speed < PLANE.stallSpeed && !p.grounded;
  if (p.stalled) p.pitch -= dt * 0.55;                  // nose drops in the stall
  const thrust = p.fuel > 0 ? p.throttle * (boost ? 15.5 : 10.5) : 0;
  const drag = 0.0016 * p.speed * p.speed + Math.abs(p.roll) * 2.2 + (brake ? 7 : 0);
  p.speed += (thrust - drag - Math.sin(p.pitch) * 9.8) * dt;
  p.speed = Math.max(9, Math.min(PLANE.maxSpeed, p.speed));
  if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - dt * (0.32 + p.throttle * 0.85) * (boost ? 2.2 : 1));
  const turnRate = Math.sin(p.roll) * 9.8 / Math.max(24, p.speed) * 1.55;
  p.heading += turnRate * dt;
  const wind = windAt(time, p.y);
  const climb = Math.sin(p.pitch) * p.speed * (p.stalled ? 0.25 : 1);
  p.verticalSpeed = climb - (p.stalled ? 7.5 : 0) - Math.max(0, 30 - p.speed) * 0.12;
  p.x += (Math.sin(p.heading) * p.speed + wind.east) * dt;
  p.z += (Math.cos(p.heading) * p.speed + wind.north) * dt;
  p.y += p.verticalSpeed * dt;
  p.propAngle += dt * (6 + p.throttle * 46);
  const ground = Math.max(terrainHeight(p.x, p.z), WORLD.seaLevel);
  if (p.y <= ground + 5) {
    p.y = ground + 5;
    const gentle = p.verticalSpeed > -6.5 && Math.abs(p.roll) < 0.4;
    if (onRunway(p.x, p.z) && gentle && p.speed < 52) {
      if (!p.grounded) { p.grounded = true; return 'touchdown'; }
      p.speed = Math.max(0, p.speed - dt * (p.throttle > 0.7 ? -6 : 9));
      p.pitch *= 0.9; p.roll *= 0.9;
      if (p.speed > 44 && p.throttle > 0.75) { p.grounded = false; p.y += 6; }
      return null;
    }
    if (gentle && p.speed < 40 && ground <= 1) {        // a floatplane ditching, survivable
      p.hull -= 18; p.speed = 24; p.y = ground + 26; p.pitch = 0.08;
      return 'hard';
    }
    p.hull -= p.verticalSpeed < -13 || Math.abs(p.roll) > 0.8 ? 100 : 34;
    if (p.hull <= 0) return 'crash';
    p.speed = Math.max(30, p.speed * 0.55); p.y = ground + 42;
    p.pitch = 0.1; p.roll *= 0.4;
    return 'hard';
  }
  if (p.y > ground + 14) p.grounded = false;
  return null;
}
