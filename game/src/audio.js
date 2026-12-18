// audio.js — tiny WebAudio chimes, synthesized live. No audio files, no network.
// Sound starts only after a user gesture (browser rule); M toggles mute.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, length, type = "sine", gain = 0.08) {
  if (muted || !ensureContext()) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.05);
}

export const sfx = {
  play() { tone(660, 0, 0.18); tone(880, 0.07, 0.22); },
  strike() { tone(180, 0, 0.16, "triangle", 0.12); tone(120, 0.03, 0.2, "triangle", 0.1); },
  hurt() { tone(220, 0, 0.25, "sawtooth", 0.05); },
  heal() { tone(523, 0, 0.2); tone(784, 0.1, 0.28); },
  select() { tone(990, 0, 0.08, "sine", 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.4)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.45, "triangle")); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
