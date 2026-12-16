import { audioCtx, noiseBuffer } from '@/core/audioCtx';
import { Settings } from '@/core/Settings';
import { SelfRadio, type Song } from '@/core/SelfRadio';

/**
 * In-vehicle radio (GTA-style). Three original stations are generated live with Web Audio —
 * no recordings, no licensed music — plus Self Radio, which plays the player's own files.
 *   R next station · Q previous station · N next song
 */
export interface StationInfo {
  id: 'off' | 'bhangra' | 'lofi' | 'spy' | 'self';
  name: string;
  tag: string;
}

export const STATIONS: StationInfo[] = [
  { id: 'bhangra', name: 'DHURANDHAR FM 98.3', tag: 'Punjabi beats, non-stop' },
  { id: 'lofi', name: 'CHAI LO-FI 91.1', tag: 'Slow traffic, slow beats' },
  { id: 'spy', name: 'DARK MODE 104.5', tag: 'Thriller score' },
  { id: 'self', name: 'SELF RADIO', tag: 'Your songs' },
  { id: 'off', name: 'RADIO OFF', tag: '' },
];

const SONGS: Record<string, string[]> = {
  bhangra: ['Ring Road Raja', 'Chandni Chowk Drill', 'Raat Di Ride', 'Paratha Bass', 'Metro Pe Mehfil', 'Kaali Thar', 'Dhol Te Drill', 'Seedha Dilli'],
  lofi: ['Cutting Chai at 2 AM', 'Monsoon Window', 'Rooftop Pigeons', 'Last Metro Home', 'Old Radio, Old Songs'],
  spy: ['Deep Cover', 'The Envelope', 'Border Line', 'Unknown Number', 'Sector 9'],
};

const NOTE = (n: number): number => 440 * 2 ** ((n - 69) / 12); // MIDI → Hz

type Listener = (station: StationInfo, song: string) => void;

class RadioImpl {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private idx = 0;
  private on = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private songStart = 0;
  private seed = 1;
  private root = 48;
  private song = '';
  private selfSongs: Song[] = [];
  private selfIdx = 0;
  private selfEl: HTMLAudioElement | null = null;
  private selfGain: GainNode | null = null;
  private selfTimer: ReturnType<typeof setTimeout> | null = null;
  onChange?: Listener;

  get station(): StationInfo {
    return STATIONS[this.idx];
  }

  get songName(): string {
    return this.song;
  }

  /** Turn the radio on (getting on a vehicle). */
  start(): void {
    if (this.on) return;
    this.ctx = audioCtx();
    if (!this.ctx) return;
    this.on = true;
    this.out = this.ctx.createGain();
    this.out.gain.value = 0;
    const comp = this.ctx.createDynamicsCompressor();
    this.out.connect(comp).connect(this.ctx.destination);
    this.out.gain.linearRampToValueAtTime(Settings.musicVolume * 0.55, this.ctx.currentTime + 1.2);
    this.tune();
  }

  /** Turn off (getting off the vehicle / scene change). */
  stop(): void {
    this.on = false;
    this.clearGen();
    this.stopSelf();
    if (this.out && this.ctx) {
      const o = this.out;
      o.gain.cancelScheduledValues(this.ctx.currentTime);
      o.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
      setTimeout(() => o.disconnect(), 600);
    }
    this.out = null;
  }

  next(): void {
    this.idx = (this.idx + 1) % STATIONS.length;
    if (this.on) this.tune();
  }

  prev(): void {
    this.idx = (this.idx + STATIONS.length - 1) % STATIONS.length;
    if (this.on) this.tune();
  }

  nextSong(): void {
    if (!this.on) return;
    if (this.station.id === 'self') this.playSelf(this.selfIdx + 1);
    else if (this.station.id !== 'off') this.newSong();
  }

  /** Duck the music under dialogue. */
  duck(on: boolean): void {
    if (!this.out || !this.ctx) return;
    this.out.gain.setTargetAtTime(Settings.musicVolume * (on ? 0.18 : 0.55), this.ctx.currentTime, 0.3);
  }

  private tune(): void {
    this.clearGen();
    this.stopSelf();
    this.sweep();
    const st = this.station;
    if (st.id === 'off') {
      this.song = '';
      this.onChange?.(st, '');
      return;
    }
    if (st.id === 'self') {
      void SelfRadio.list().then((s) => {
        this.selfSongs = s;
        if (!s.length) {
          this.song = 'No songs yet: add yours from the title menu';
          this.onChange?.(st, this.song);
          return;
        }
        this.playSelf(Math.floor(Math.random() * s.length));
      });
      return;
    }
    this.newSong();
    const c = this.ctx!;
    this.nextTime = c.currentTime + 0.25;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  private newSong(): void {
    const list = SONGS[this.station.id] ?? ['Untitled'];
    this.seed = (Math.random() * 1e9) | 0;
    this.song = list[Math.floor(Math.random() * list.length)];
    this.root = this.station.id === 'bhangra' ? 48 + [0, 2, 3, 5][this.seed % 4] : this.station.id === 'lofi' ? 50 + (this.seed % 5) : 45 + (this.seed % 3);
    this.step = 0;
    this.songStart = this.ctx?.currentTime ?? 0;
    this.onChange?.(this.station, this.song);
  }

  private clearGen(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // ───────────── Self Radio ─────────────
  private playSelf(i: number): void {
    this.stopSelf();
    const c = this.ctx;
    if (!c || !this.out || !this.selfSongs.length) return;
    this.selfIdx = (i + this.selfSongs.length) % this.selfSongs.length;
    const s = this.selfSongs[this.selfIdx];
    const el = new Audio(URL.createObjectURL(s.blob));
    this.selfEl = el;
    const g = c.createGain();
    g.gain.value = 0;
    this.selfGain = g;
    c.createMediaElementSource(el).connect(g).connect(this.out);
    el.onloadedmetadata = () => {
      // Jump to the hook (roughly a third of the way in) and play ~45 s of it.
      const d = el.duration || 0;
      el.currentTime = d > 90 ? d * 0.32 : 0;
      void el.play();
      g.gain.linearRampToValueAtTime(1, c.currentTime + 1.5);
      const len = Math.min(45, d > 0 ? d - el.currentTime : 45);
      this.selfTimer = setTimeout(() => this.playSelf(this.selfIdx + 1), Math.max(5, len) * 1000);
    };
    this.song = s.name;
    this.onChange?.(this.station, s.name);
  }

  private stopSelf(): void {
    if (this.selfTimer) clearTimeout(this.selfTimer);
    this.selfTimer = null;
    if (this.selfEl) {
      const el = this.selfEl;
      const g = this.selfGain;
      if (g && this.ctx) g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3);
      setTimeout(() => {
        el.pause();
        URL.revokeObjectURL(el.src);
      }, 350);
    }
    this.selfEl = null;
  }

  // ───────────── Generated stations ─────────────
  private rnd(n: number): number {
    // deterministic per song + step → riffs repeat like a real track
    const x = Math.sin(this.seed * 0.0001 + n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  private schedule(): void {
    const c = this.ctx;
    if (!c || !this.on) return;
    const bpm = this.station.id === 'bhangra' ? 98 : this.station.id === 'lofi' ? 76 : 112;
    const s16 = 60 / bpm / 4;
    while (this.nextTime < c.currentTime + 0.15) {
      this.play(this.step, this.nextTime, s16);
      this.nextTime += s16;
      this.step++;
      if (c.currentTime - this.songStart > 75) {
        this.newSong();
        this.sweep();
      }
    }
  }

  private play(step: number, t: number, s16: number): void {
    const id = this.station.id;
    const st = step % 16;
    const bar = Math.floor(step / 16);
    const sec = Math.floor(bar / 8) % 4; // intro / verse / hook / break feel
    if (id === 'bhangra') {
      // dhol: dagga (low) + tilli (high slap) — classic chaal groove
      if ([0, 3, 6, 10, 12].includes(st) && !(sec === 0 && bar % 2)) this.dagga(t);
      if ([2, 5, 8, 11, 14, 15].includes(st)) this.tilli(t, st === 15 ? 0.5 : 1);
      if (sec > 0 && [0, 8].includes(st)) this.kick(t, 0.9);
      if (sec > 0 && [4, 12].includes(st)) this.clap(t);
      if (sec > 0 && st % 2 === 0) this.hat(t, st % 4 ? 0.4 : 0.7);
      // 808 bass on the one and the "and"
      if (sec > 0 && [0, 7, 10].includes(st)) this.bass(t, NOTE(this.root - 12 + (bar % 4 === 3 && st === 10 ? 3 : 0)), s16 * 5);
      // tumbi riff (repeats every 2 bars, varies per song)
      const scale = [0, 3, 5, 7, 10, 12, 15];
      const riffStep = (bar % 2) * 16 + st;
      if (sec !== 3 && this.rnd(riffStep) > (sec === 2 ? 0.35 : 0.55) && st % 2 === 0) {
        const n = scale[Math.floor(this.rnd(riffStep + 99) * scale.length)];
        this.tumbi(t, NOTE(this.root + 24 + n));
      }
      if (st === 0 && bar % 8 === 7) this.fx(t);
    } else if (id === 'lofi') {
      if ([0, 7, 10].includes(st)) this.kick(t, 0.55);
      if ([4, 12].includes(st)) this.snareSoft(t);
      if (st % 2 === 0) this.hat(t, 0.18 + (st % 4 ? 0 : 0.1));
      if (st === 0) {
        const prog = [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]][bar % 4];
        for (const p of prog) this.pad(t, NOTE(this.root + p), s16 * 15);
        this.bass(t, NOTE(this.root - 12 + prog[0]), s16 * 12, 0.25);
      }
      if (st === 6 || st === 14) if (this.rnd(step) > 0.5) this.keys(t, NOTE(this.root + 24 + [0, 2, 4, 7, 9][Math.floor(this.rnd(step + 5) * 5)]));
      if (this.rnd(step * 3) > 0.92) this.crackle(t);
    } else if (id === 'spy') {
      // pulsing minor ostinato + taiko hits + tense strings
      const ost = [0, 0, 12, 0, 3, 0, 12, 0, 7, 0, 12, 0, 3, 0, 15, 0];
      this.pluckBass(t, NOTE(this.root + ost[st] + (bar % 4 === 3 ? -2 : 0)));
      if (st === 0 || (st === 10 && bar % 2)) this.taiko(t);
      if (st === 0 && bar % 2 === 0) this.pad(t, NOTE(this.root + 12 + [0, 3, 7][bar % 3]), s16 * 30, 0.06, 'sawtooth');
      if (sec >= 2 && st % 4 === 2) this.hat(t, 0.25);
      if (st === 0 && bar % 8 === 7) this.fx(t);
    }
  }

  // ───────────── Instruments ─────────────
  private env(g: GainNode, t: number, peak: number, attack: number, decay: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number, peak: number, attack = 0.005, dest?: AudioNode): OscillatorNode {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    this.env(g, t, peak, attack, dur);
    o.connect(g).connect(dest ?? this.out!);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
    return o;
  }

  private noise(t: number, dur: number, peak: number, filter: BiquadFilterType, freq: number, q = 1): void {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    this.env(g, t, peak, 0.002, dur);
    src.connect(f).connect(g).connect(this.out!);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  private dagga(t: number): void {
    const o = this.osc('sine', 110, t, 0.28, 0.5);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.2);
    this.noise(t, 0.05, 0.12, 'lowpass', 600);
  }
  private tilli(t: number, v: number): void {
    this.noise(t, 0.07, 0.22 * v, 'bandpass', 2400, 2);
    this.osc('triangle', 520, t, 0.05, 0.08 * v);
  }
  private kick(t: number, v: number): void {
    const o = this.osc('sine', 150, t, 0.32, 0.7 * v);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  }
  private clap(t: number): void {
    for (let i = 0; i < 3; i++) this.noise(t + i * 0.012, 0.09, 0.18, 'bandpass', 1500, 0.8);
  }
  private snareSoft(t: number): void {
    this.noise(t, 0.16, 0.1, 'bandpass', 1800, 0.7);
  }
  private hat(t: number, v: number): void {
    this.noise(t, 0.035, 0.09 * v, 'highpass', 8000);
  }
  private bass(t: number, f: number, dur: number, v = 0.45): void {
    const o = this.osc('sine', f, t, dur, v, 0.01);
    o.frequency.exponentialRampToValueAtTime(f * 0.97, t + dur);
  }
  private tumbi(t: number, f: number): void {
    const c = this.ctx!;
    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(f * 3, t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.2);
    lp.Q.value = 4;
    lp.connect(this.out!);
    this.osc('sawtooth', f, t, 0.22, 0.18, 0.002, lp);
    this.osc('square', f * 2, t, 0.08, 0.04, 0.002, lp);
  }
  private pad(t: number, f: number, dur: number, v = 0.05, type: OscillatorType = 'triangle'): void {
    const c = this.ctx!;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.connect(this.out!);
    for (const d of [-4, 4]) {
      const o = this.osc(type, f, t, dur, v, 0.4, lp);
      o.detune.value = d;
    }
  }
  private keys(t: number, f: number): void {
    this.osc('sine', f, t, 0.6, 0.1, 0.005);
    this.osc('sine', f * 2, t, 0.3, 0.03, 0.005);
  }
  private crackle(t: number): void {
    this.noise(t, 0.01, 0.06, 'highpass', 3000);
  }
  private pluckBass(t: number, f: number): void {
    const c = this.ctx!;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(200, t + 0.12);
    lp.connect(this.out!);
    this.osc('sawtooth', f, t, 0.14, 0.22, 0.003, lp);
  }
  private taiko(t: number): void {
    const o = this.osc('sine', 90, t, 0.5, 0.6);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.3);
    this.noise(t, 0.12, 0.15, 'lowpass', 400);
  }
  private fx(t: number): void {
    this.noise(t, 0.9, 0.08, 'bandpass', 3000, 0.5);
  }
  /** Tuning sweep between stations. */
  private sweep(): void {
    const c = this.ctx;
    if (!c || !this.out) return;
    this.noise(c.currentTime, 0.35, 0.06, 'bandpass', 2500, 0.6);
  }
}

export const Radio = new RadioImpl();
