/**
 * Synthesized motorcycle engine + tyre screech (placeholder until recorded engine audio exists).
 * Engine: two detuned oscillators through a low-pass filter; pitch follows RPM, which drops on
 * each gear change. Screech: filtered noise whose volume follows tyre slip.
 */
export class EngineAudio {
  private ctx: AudioContext | null = null;
  private master?: GainNode;
  private oscA?: OscillatorNode;
  private oscB?: OscillatorNode;
  private filter?: BiquadFilterNode;
  private engineGain?: GainNode;
  private screechGain?: GainNode;
  private noise?: AudioBufferSourceNode;

  start(): void {
    try {
      this.ctx = new AudioContext();
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(c.destination);

      this.filter = c.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 600;
      this.engineGain = c.createGain();
      this.engineGain.gain.value = 0.05;
      this.oscA = c.createOscillator();
      this.oscA.type = 'sawtooth';
      this.oscB = c.createOscillator();
      this.oscB.type = 'square';
      this.oscA.connect(this.filter);
      this.oscB.connect(this.filter);
      this.filter.connect(this.engineGain).connect(this.master);
      this.oscA.start();
      this.oscB.start();

      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = c.createBufferSource();
      this.noise.buffer = buf;
      this.noise.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2800;
      bp.Q.value = 3;
      this.screechGain = c.createGain();
      this.screechGain.gain.value = 0;
      this.noise.connect(bp).connect(this.screechGain).connect(this.master);
      this.noise.start();
    } catch {
      this.ctx = null;
    }
  }

  /** rpm01: 0..1 within the current gear. throttle: 0..1. slip: 0..1. */
  update(rpm01: number, throttle: number, slip: number, boost: boolean): void {
    const c = this.ctx;
    if (!c || !this.oscA || !this.oscB || !this.filter || !this.engineGain || !this.screechGain) return;
    const t = c.currentTime;
    const f = 38 + rpm01 * 95 + (boost ? 18 : 0);
    this.oscA.frequency.setTargetAtTime(f, t, 0.04);
    this.oscB.frequency.setTargetAtTime(f * 0.5 + 1.5, t, 0.04);
    this.filter.frequency.setTargetAtTime(380 + rpm01 * 1400 + throttle * 600, t, 0.05);
    this.engineGain.gain.setTargetAtTime(0.035 + throttle * 0.05 + rpm01 * 0.02, t, 0.05);
    this.screechGain.gain.setTargetAtTime(Math.min(0.12, slip * 0.14), t, 0.03);
  }

  stop(): void {
    try {
      void this.ctx?.close();
    } catch {
      /* ignore */
    }
    this.ctx = null;
  }
}
