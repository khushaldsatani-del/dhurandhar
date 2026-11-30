/**
 * Tiny synthesized sound effects (placeholders until real audio exists).
 * Uses its own AudioContext, created lazily after the first user gesture.
 */
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08): void {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const Sfx = {
  unlock(): void {
    ac();
  },
  blip(): void {
    tone(880, 0, 0.04, 'square', 0.015);
  },
  confirm(): void {
    tone(660, 0, 0.08, 'triangle', 0.06);
    tone(990, 0.06, 0.1, 'triangle', 0.05);
  },
  objective(): void {
    tone(523, 0, 0.15, 'sine', 0.06);
    tone(784, 0.12, 0.25, 'sine', 0.06);
  },
  vibrate(): void {
    for (let i = 0; i < 3; i++) tone(70, i * 0.13, 0.1, 'sawtooth', 0.05);
  },
  ring(): void {
    tone(1318, 0, 0.12, 'sine', 0.06);
    tone(1046, 0.14, 0.12, 'sine', 0.06);
    tone(1318, 0.28, 0.12, 'sine', 0.06);
  },
  hangup(): void {
    tone(480, 0, 0.15, 'square', 0.03);
    tone(480, 0.25, 0.15, 'square', 0.03);
    tone(480, 0.5, 0.15, 'square', 0.03);
  },
  bump(): void {
    tone(90, 0, 0.18, 'triangle', 0.12);
  },
  horn(): void {
    tone(415, 0, 0.25, 'square', 0.03);
    tone(440, 0, 0.25, 'square', 0.03);
  },
  moo(): void {
    tone(140, 0, 0.5, 'sawtooth', 0.04);
    tone(110, 0.35, 0.7, 'sawtooth', 0.04);
  },
  sting(): void {
    tone(110, 0, 1.6, 'sawtooth', 0.04);
    tone(116.5, 0, 1.6, 'sawtooth', 0.03);
  },
};
