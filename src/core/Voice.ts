import type { SpeakerId } from '@/data/characters';
import { lineId } from '@/core/lineId';
import { Settings, type VoiceLang } from '@/core/Settings';
import manifest from '@/data/voice/manifest.json';

/**
 * Spoken dialogue in Hindi or English (Settings.voiceLang).
 *  1. Pre-generated audio file: public/assets/audio/voice/<lang>/<lineId>.mp3 (see docs/VOICE.md)
 *  2. Otherwise the browser's own text-to-speech in that language.
 */
const CLIPS = manifest as unknown as Record<VoiceLang, Record<string, number>>;
let current: HTMLAudioElement | null = null;

interface Profile {
  gender: 'm' | 'f';
  pitch: number;
  rate: number;
}
const PROFILES: Partial<Record<SpeakerId, Profile>> = {
  anita: { gender: 'f', pitch: 1.05, rate: 0.95 },
  tv: { gender: 'f', pitch: 1, rate: 1.15 },
  passerbyF: { gender: 'f', pitch: 1.1, rate: 1.15 },
  aunty: { gender: 'f', pitch: 1.15, rate: 1.2 },
  hamza: { gender: 'm', pitch: 1.15, rate: 1.12 },
  caller: { gender: 'm', pitch: 0.6, rate: 0.82 },
  stranger: { gender: 'm', pitch: 0.75, rate: 0.85 },
  vo: { gender: 'm', pitch: 0.85, rate: 0.88 },
};
const DEFAULT_PROFILE: Profile = { gender: 'm', pitch: 1, rate: 1 };

export interface Speech {
  done: Promise<void>;
  cancel: () => void;
}
const SILENT: Speech = { done: Promise.resolve(), cancel: () => {} };

export function cleanSpoken(text: string): string {
  return text.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

function synth(): SpeechSynthesis | null {
  try {
    return 'speechSynthesis' in window ? window.speechSynthesis : null;
  } catch {
    return null;
  }
}

function browserVoices(lang: VoiceLang): SpeechSynthesisVoice[] {
  const s = synth();
  if (!s) return [];
  const all = s.getVoices();
  return lang === 'hi' ? all.filter((v) => v.lang.toLowerCase().startsWith('hi')) : all.filter((v) => v.lang.toLowerCase() === 'en-in').concat(all.filter((v) => v.lang.toLowerCase().startsWith('en')));
}

function done(audioLike: { onDone: (f: () => void) => void; stop: () => void }, maxMs: number): Speech {
  let finish: () => void = () => {};
  const p = new Promise<void>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => finish(), maxMs);
    finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    audioLike.onDone(finish);
  });
  return {
    done: p,
    cancel: () => {
      audioLike.stop();
      finish();
    },
  };
}

export const Voice = {
  get clipCount(): number {
    return Object.keys(CLIPS[Settings.voiceLang] ?? {}).length;
  },

  /** The text that would be spoken for this line in the current voice language. */
  spokenText(line: { text: string; hi?: string }): string {
    return Settings.voiceLang === 'en' ? cleanSpoken(line.text) : line.hi ? cleanSpoken(line.hi) : '';
  },

  hasClip(spoken: string, who: SpeakerId): boolean {
    return lineId(who, spoken) in (CLIPS[Settings.voiceLang] ?? {});
  },

  get available(): boolean {
    return browserVoices(Settings.voiceLang).length > 0;
  },

  speak(line: { text: string; hi?: string; who: SpeakerId }): Speech {
    const lang = Settings.voiceLang;
    const spoken = this.spokenText(line);
    if (!spoken) return SILENT;
    const id = lineId(line.who, spoken);
    const clips = CLIPS[lang] ?? {};
    if (id in clips) {
      current?.pause();
      const a = new Audio(`assets/audio/voice/${lang}/${id}.mp3`);
      current = a;
      const sp = done(
        {
          onDone: (f) => {
            a.onended = f;
            a.onerror = f;
            a.play().catch(f);
          },
          stop: () => a.pause(),
        },
        clips[id] + 1500,
      );
      return sp;
    }
    const s = synth();
    const voices = browserVoices(lang);
    if (!s || voices.length === 0) return SILENT;
    const prof = PROFILES[line.who] ?? DEFAULT_PROFILE;
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    u.voice = voices[0];
    u.rate = prof.rate;
    u.pitch = prof.pitch;
    s.cancel();
    return done(
      {
        onDone: (f) => {
          u.onend = f;
          u.onerror = f;
          setTimeout(() => s.speak(u), 60);
        },
        stop: () => s.cancel(),
      },
      2500 + spoken.length * 140,
    );
  },

  stop(): void {
    current?.pause();
    synth()?.cancel();
  },
};
