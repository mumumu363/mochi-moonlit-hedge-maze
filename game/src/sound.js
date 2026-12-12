// Tiny synthesized chimes — no audio files, no network. A star sparkles,
// the key rings, a locked gate thuds, and the clear screen arpeggiates.

let audioContext = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(frequency, startOffset, duration, type, volume) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume || 0.12, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function playEventSound(eventName) {
  if (eventName === 'star') {
    tone(1318, 0, 0.18, 'sine', 0.1);
    tone(1760, 0.07, 0.22, 'sine', 0.09);
  } else if (eventName === 'key') {
    tone(880, 0, 0.16, 'triangle', 0.14);
    tone(1174, 0.09, 0.2, 'triangle', 0.14);
    tone(1568, 0.18, 0.3, 'triangle', 0.12);
  } else if (eventName === 'locked') {
    tone(146, 0, 0.18, 'square', 0.05);
    tone(110, 0.05, 0.2, 'square', 0.05);
  } else if (eventName === 'hint') {
    tone(1046, 0, 0.14, 'sine', 0.07);
    tone(1396, 0.08, 0.18, 'sine', 0.06);
  } else if (eventName === 'clear') {
    [523, 659, 784, 1046].forEach((frequency, i) => tone(frequency, i * 0.11, 0.34, 'triangle', 0.13));
  }
}
