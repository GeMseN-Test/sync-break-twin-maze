// Tiny WebAudio synth: no audio files, every sound is two oscillators
// and a gain envelope. A bump thuds, a key chimes, a win arpeggiates.
let context = null;
let enabled = true;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", volume = 0.12) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

export function playEvent(type) {
  if (!enabled) return;
  if (type === "step") tone(220, 0, 0.06, "triangle", 0.04);
  else if (type === "bump") tone(90, 0, 0.12, "square", 0.07);
  else if (type === "key") { tone(880, 0, 0.12); tone(1318, 0.09, 0.18); }
  else if (type === "charge") { tone(660, 0, 0.1); tone(990, 0.07, 0.14); }
  else if (type === "swap") { tone(520, 0, 0.1, "sawtooth", 0.05); tone(780, 0.08, 0.12, "sawtooth", 0.05); }
  else if (type === "phase") tone(1180, 0, 0.16, "sine", 0.09);
  else if (type === "collapse") tone(140, 0, 0.22, "square", 0.08);
  else if (type === "undo") tone(330, 0, 0.09, "triangle", 0.06);
  else if (type === "win") [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.13));
}

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}
