// WebAudio, all synthesized: a puttering radial engine that follows the
// throttle, ring chimes, a stall warble, parcel splash, touchdown thump
// and a small fanfare. No audio files, nothing loaded.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth';
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    engine(throttle, speed, flying) {
      if (!ctx || muted) return;
      const putter = 46 + throttle * 74 + speed * 0.22;
      engine.frequency.setTargetAtTime(putter, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, ctx.currentTime, 0.12);
    },
    ring() { tone(880, 0.35, 'sine', 0.18); tone(1318, 0.5, 'sine', 0.14, null, 0.09); },
    dropHit() { tone(523, 0.3, 'triangle', 0.2); tone(784, 0.45, 'triangle', 0.18, null, 0.1); },
    splash() { tone(300, 0.4, 'sine', 0.12, 90); },
    stall() { tone(1180, 0.16, 'square', 0.045); },
    thump(hard) { tone(hard ? 70 : 95, 0.35, 'sine', hard ? 0.34 : 0.2, 42); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.18, null, i * 0.14)); },
  };
}
