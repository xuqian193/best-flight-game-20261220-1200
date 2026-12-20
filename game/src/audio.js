// Synthesised engine + water + radio blips. No audio files, no network.
let ctx = null, engine = null, engineGain = null;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
    engine.connect(filt).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}
export function engineSound(throttle, stalled) {
  if (!ctx || !engine) return;
  engine.frequency.value = 55 + throttle * 75 + (stalled ? Math.sin(performance.now() / 60) * 9 : 0);
  engineGain.gain.value = 0.015 + throttle * 0.035;
}
export function blip(freq = 880, dur = 0.09, type = "sine", vol = 0.05) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export function splash() {
  if (!ctx) return;
  const len = ctx.sampleRate * 0.7, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900;
  const g = ctx.createGain(); g.gain.value = 0.16;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
