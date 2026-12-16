// Synthesised WebAudio sounds for Doppel Dioramas — no audio files needed.
// Everything is guarded: a browser without audio simply plays silently.

let context = null;

/** Create the audio context on the first user gesture. */
export function initAudio() {
  try {
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) context = new Ctor();
    }
    if (context && context.state === 'suspended') context.resume();
  } catch {
    context = null;
  }
}

/** One enveloped oscillator note. */
export function playNote(freq, delay, length, type, volume) {
  if (!context) return;
  try {
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(start);
    osc.stop(start + length + 0.02);
  } catch {
    // Silent play is fine.
  }
}

/** Bright two-tone chime for a found difference; pitch rises with the combo. */
export function playFindSound(combo) {
  const base = 660 + combo * 60;
  playNote(base, 0, 0.14, 'triangle', 0.2);
  playNote(base * 1.5, 0.07, 0.2, 'triangle', 0.18);
}

/** Low buzz for a wrong tap. */
export function playMissSound() {
  playNote(160, 0, 0.18, 'sawtooth', 0.1);
  playNote(120, 0.03, 0.2, 'sawtooth', 0.08);
}

/** Soft tick for buttons and hints. */
export function playClickSound() {
  playNote(880, 0, 0.06, 'sine', 0.08);
}

/** Rising arpeggio fanfare for clearing a world. */
export function playWinSound() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((freq, i) => playNote(freq, i * 0.09, 0.32, 'triangle', 0.2));
  playNote(1568, 0.5, 0.5, 'sine', 0.16);
}

/** Descending tones when the clock runs out. */
export function playLoseSound() {
  playNote(392, 0, 0.22, 'triangle', 0.14);
  playNote(311, 0.14, 0.22, 'triangle', 0.14);
  playNote(233, 0.28, 0.4, 'triangle', 0.14);
}
