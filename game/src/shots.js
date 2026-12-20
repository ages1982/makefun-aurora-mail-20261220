// Deterministic screenshot scenes (?shot=cover|rings|landing|cockpit):
// the same render path as play, posed so each frame shows the seaplane,
// a ring or the runway ahead, lit instruments and the full HUD.
export function applyShot(name, state) {
  const { plane, sortie } = state;
  if (name === 'title') { state.mode = 'title'; state.time = 12; return true; }
  state.mode = 'flying'; state.time = 26;
  if (name === 'cover') {
    // South of the airfield, runway 36 ahead below, Ring 1 beyond it.
    Object.assign(plane, { x: -170, y: 228, z: -540, heading: 0.09, pitch: 0.03,
      roll: -0.24, speed: 63, throttle: 0.68, fuel: 91, hull: 100, verticalSpeed: 2.4 });
    sortie.objective = 0; sortie.score = 0; sortie.time = 38;
    sortie.message = 'Thread Ring 1 — the gold circle over Home Light.'; sortie.messageT = 9;
  } else if (name === 'rings') {
    Object.assign(plane, { x: 820, y: 352, z: 5050, heading: 0.36, pitch: 0.07,
      roll: 0.42, speed: 72, throttle: 0.76, fuel: 63, hull: 92, verticalSpeed: 4.6 });
    sortie.objective = 3; sortie.score = 1540; sortie.time = 196; sortie.dropsLeft = 5;
    sortie.message = 'Ring 3 · Aurora Gate ahead — bank into the beacon.'; sortie.messageT = 9;
  } else if (name === 'landing') {
    Object.assign(plane, { x: 185, y: 98, z: -1120, heading: -0.1, pitch: -0.055,
      roll: 0.06, speed: 41, throttle: 0.33, fuel: 36, hull: 92, verticalSpeed: -2.8 });
    sortie.objective = 9; sortie.score = 3380; sortie.time = 402; sortie.dropsLeft = 3;
    sortie.message = 'All mail delivered — land on runway 36, slow and level.'; sortie.messageT = 9;
  } else if (name === 'cockpit') {
    Object.assign(plane, { x: 540, y: 298, z: 2180, heading: 0.5, pitch: 0.02,
      roll: -0.3, speed: 65, throttle: 0.66, fuel: 78, hull: 100, verticalSpeed: 1.8 });
    sortie.objective = 1; sortie.score = 520; sortie.time = 112;
    sortie.message = 'Cockpit view — instruments lit, Ring 2 ahead.'; sortie.messageT = 9;
    state.view = 'cockpit';
  } else return false;
  return true;
}
