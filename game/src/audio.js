// Synthesized sound: no audio files, just a few oscillators shaped
// into footsteps, chimes and stings. Created lazily on first input
// so the browser never blocks it.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function wakeAudio() {
  const ac = ensureContext();
  if (ac && ac.state === "suspended") ac.resume();
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac || ac.state !== "running") return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playStep() {
  tone(150 + Math.random() * 40, 0.05, "triangle", 0.035);
}

export function playBump() {
  tone(82, 0.11, "sine", 0.09, 55);
}

export function playKey() {
  tone(880, 0.16, "sine", 0.07);
  setTimeout(() => tone(1318, 0.24, "sine", 0.07), 85);
}

export function playGateOpen() {
  tone(392, 0.3, "triangle", 0.08);
  setTimeout(() => tone(587, 0.3, "triangle", 0.08), 130);
  setTimeout(() => tone(784, 0.45, "triangle", 0.09), 260);
}

export function playFlare() {
  tone(320, 0.4, "sawtooth", 0.028, 1450);
}

export function playChalk() {
  tone(1900, 0.045, "square", 0.018, 1500);
}

export function playShadeSting() {
  tone(233, 0.5, "sawtooth", 0.07, 110);
  setTimeout(() => tone(116, 0.6, "triangle", 0.09, 73), 90);
}

export function playWin() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.42, "triangle", 0.085), i * 135));
}
