// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// The context is created on the first user gesture so browsers allow it.

let context = null;
let master = null;

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  return context;
}

function tone(frequency, startOffset, duration, type, volume, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export function playFind(foundIndex) {
  const note = PENTATONIC[Math.min(foundIndex, PENTATONIC.length - 1)];
  tone(note, 0, 0.34, 'sine', 0.32);
  tone(note * 2, 0.02, 0.22, 'triangle', 0.12);
  tone(note * 1.5, 0.07, 0.3, 'sine', 0.16);
}

export function playMistake() {
  tone(196, 0, 0.22, 'triangle', 0.26, 147);
  tone(98, 0, 0.26, 'sine', 0.22, 82);
}

export function playHint() {
  tone(1567.98, 0, 0.4, 'sine', 0.14);
  tone(2093.0, 0.1, 0.45, 'sine', 0.11);
  tone(2637.0, 0.2, 0.5, 'sine', 0.08);
}

export function playLevelComplete() {
  [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
    tone(note, index * 0.11, 0.5, 'triangle', 0.26);
    tone(note * 2, index * 0.11, 0.34, 'sine', 0.1);
  });
}

export function playWin() {
  [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51].forEach((note, index) => {
    tone(note, index * 0.13, 0.62, 'triangle', 0.27);
  });
  tone(261.63, 0, 1.1, 'sine', 0.16);
  tone(392.0, 0.13, 1.0, 'sine', 0.13);
}

export function playClick() {
  tone(880, 0, 0.08, 'triangle', 0.12);
}
