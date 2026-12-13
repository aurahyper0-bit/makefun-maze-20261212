// Tiny WebAudio sound kit: every sound is synthesized, no audio files.
// The context is created on the first user gesture (browser autoplay rules).

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (typeof window === 'undefined') return null; // headless test runs
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.15, gain = 0.12, delay = 0, slideTo = null } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, { type: 'triangle', dur: 0.05, gain: 0.03 }); },
  bump() { tone(90, { type: 'square', dur: 0.08, gain: 0.05 }); },
  shard() {
    tone(880, { dur: 0.18, gain: 0.1 });
    tone(1318.5, { dur: 0.28, gain: 0.1, delay: 0.07 });
    tone(1760, { dur: 0.4, gain: 0.07, delay: 0.14 });
  },
  wisp() { tone(520, { type: 'sawtooth', dur: 0.35, gain: 0.06, slideTo: 140 }); },
  gate() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.5, gain: 0.11, delay: i * 0.11 }));
  },
  fanfare() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.65, gain: 0.12, delay: i * 0.13 }));
  },
  click() { tone(660, { type: 'triangle', dur: 0.06, gain: 0.06 }); },
};
