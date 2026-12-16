import { audioCtx, noiseBuffer } from '@/core/audioCtx';

export type AmbienceKind = 'street' | 'interior' | 'night' | 'off';

/**
 * Background soundscape (synthesized): Delhi traffic rumble with distant horns + birds,
 * a fan hum indoors, crickets and far-off dogs at night.
 */
class AmbienceImpl {
  private nodes: AudioNode[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private out: GainNode | null = null;
  kind: AmbienceKind = 'off';

  set(kind: AmbienceKind, volume = 1): void {
    this.stop();
    this.kind = kind;
    if (kind === 'off') return;
    const c = audioCtx();
    if (!c) return;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.5 * volume, c.currentTime + 2);
    out.connect(c.destination);
    this.out = out;

    const bed = (freq: number, gain: number, type: BiquadFilterType = 'lowpass'): void => {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(out);
      src.start();
      this.nodes.push(src);
    };
    const tone = (f: number, t: number, dur: number, peak: number, type: OscillatorType = 'sine', slide = 1): void => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    };

    if (kind === 'street') {
      bed(380, 0.18);
      bed(1200, 0.025, 'bandpass');
      this.timer = setInterval(() => {
        const t = c.currentTime;
        if (Math.random() < 0.25) {
          // distant horn: two detuned squares through a lowpass feel (quiet)
          const f = 380 + Math.random() * 140;
          const d = 0.15 + Math.random() * 0.4;
          tone(f, t, d, 0.012, 'square');
          tone(f * 1.06, t, d, 0.01, 'square');
          if (Math.random() < 0.4) tone(f, t + d + 0.08, d * 0.6, 0.01, 'square');
        }
        if (Math.random() < 0.15) for (let i = 0; i < 3; i++) tone(2800 + Math.random() * 900, t + i * 0.09, 0.07, 0.006, 'sine', 1.3); // birds
      }, 700);
    } else if (kind === 'interior') {
      bed(160, 0.08); // muffled traffic
      const o = c.createOscillator();
      o.frequency.value = 50; // fan motor hum
      const g = c.createGain();
      g.gain.value = 0.015;
      o.connect(g).connect(out);
      o.start();
      this.nodes.push(o);
      bed(700, 0.012, 'bandpass'); // fan air
    } else if (kind === 'night') {
      bed(220, 0.05);
      this.timer = setInterval(() => {
        const t = c.currentTime;
        for (let i = 0; i < 4; i++) if (Math.random() < 0.6) tone(4200 + Math.random() * 300, t + i * 0.07, 0.04, 0.004); // crickets
        if (Math.random() < 0.03) for (let i = 0; i < 2; i++) tone(520, t + i * 0.3, 0.15, 0.006, 'sawtooth', 0.7); // far dog
      }, 350);
    }
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const c = audioCtx();
    if (this.out && c) {
      const o = this.out;
      o.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
      const nodes = this.nodes;
      setTimeout(() => {
        nodes.forEach((n) => {
          try {
            (n as AudioScheduledSourceNode).stop?.();
          } catch {
            /* already stopped */
          }
          n.disconnect();
        });
        o.disconnect();
      }, 700);
    }
    this.nodes = [];
    this.out = null;
    this.kind = 'off';
  }
}

export const Ambience = new AmbienceImpl();
