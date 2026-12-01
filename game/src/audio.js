// Tiny WebAudio synth: oscillator blips only, no audio files, no network. Every
// call is guarded — if the browser has no audio or the context is suspended, the
// game simply plays silent. Sounds are created on the first user gesture, so the
// autoplay policy never blocks the game.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx !== null) return ctx;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = ensure();
  if (ac === null || muted) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

export function unlockAudio() {
  ensure();
}

export function playCatch(combo) {
  const base = 540 + Math.min(combo, 30) * 18;
  tone(base, 0.09, 'sine', 0.05);
  tone(base * 1.5, 0.08, 'sine', 0.03, 0.04);
}

export function playGold() {
  tone(880, 0.1, 'sine', 0.06);
  tone(1174, 0.12, 'sine', 0.05, 0.07);
  tone(1568, 0.16, 'sine', 0.04, 0.14);
}

export function playGraze() {
  tone(1240, 0.07, 'triangle', 0.05);
}

export function playHit() {
  tone(110, 0.28, 'sawtooth', 0.08);
  tone(70, 0.3, 'sine', 0.09, 0.02);
}

export function playWave() {
  tone(523, 0.09, 'triangle', 0.05);
  tone(659, 0.09, 'triangle', 0.05, 0.08);
  tone(784, 0.14, 'triangle', 0.05, 0.16);
}

export function playOver() {
  tone(392, 0.16, 'triangle', 0.06);
  tone(311, 0.16, 'triangle', 0.06, 0.15);
  tone(233, 0.32, 'triangle', 0.06, 0.3);
}

export function setMuted(value) {
  muted = value;
}
