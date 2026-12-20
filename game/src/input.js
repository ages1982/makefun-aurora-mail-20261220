// Keyboard and mouse: arrows/WASD pitch and bank, Q/E throttle,
// Shift boost, Space air-brake, F parcel drop, C camera, P pause,
// R restart, M mute, Enter start. Holding the mouse steers toward it.
export function createInput(canvas) {
  const keys = new Set();
  const input = { keys, mouseSteer: null, pressed: new Set() };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) input.pressed.add(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseSteer = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.mouseSteer)
      input.mouseSteer = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 };
  });
  addEventListener('pointerup', () => { input.mouseSteer = null; });
  input.axis = () => {
    let pitch = 0, bank = 0;
    if (keys.has('arrowup') || keys.has('w')) pitch -= 1;    // push: nose down
    if (keys.has('arrowdown') || keys.has('s')) pitch += 1;  // pull: nose up
    if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
    if (keys.has('arrowright') || keys.has('d')) bank += 1;
    if (input.mouseSteer) {
      bank += input.mouseSteer.x * 2.4;
      pitch += -input.mouseSteer.y * 2.2;
    }
    return { pitch: Math.max(-1, Math.min(1, pitch)),
             bank: Math.max(-1, Math.min(1, bank)) };
  };
  input.takePressed = () => { const p = new Set(input.pressed); input.pressed.clear(); return p; };
  return input;
}
