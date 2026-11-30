import type { SpeakerId } from '@/data/characters';
import { lineId } from '@/core/lineId';
import manifest from '@/data/voice/manifest.json';

/**
 * Hindi speech.
 *  1. Recorded / generated audio file for the line, if one exists
 *     (public/assets/audio/voice/hi/<lineId>.mp3, listed in src/data/voice/manifest.json).
 *  2. Otherwise the browser's built-in Hindi text-to-speech (Web Speech API).
 * See docs/VOICE.md.
 *
 * Quality depends on the browser: Microsoft Edge has natural Hindi voices (Madhur = male,
 * Swara = female); Chrome has "Google हिन्दी" (female); Safari/macOS has "Lekha".
 */

interface Profile {
  gender: 'm' | 'f';
  pitch: number;
  rate: number;
}

const CLIPS = manifest as Record<string, number>;
const CLIP_DIR = 'assets/audio/voice/hi/';
let current: HTMLAudioElement | null = null;

const PROFILES: Record<SpeakerId, Profile> = {
  arjun: { gender: 'm', pitch: 1.0, rate: 1.0 },
  arjunThought: { gender: 'm', pitch: 0.95, rate: 0.95 },
  anita: { gender: 'f', pitch: 1.05, rate: 0.95 },
  kabir: { gender: 'm', pitch: 1.15, rate: 1.12 },
  stranger: { gender: 'm', pitch: 0.75, rate: 0.85 },
  caller: { gender: 'm', pitch: 0.6, rate: 0.82 },
  tv: { gender: 'f', pitch: 1.0, rate: 1.15 },
  chaiwala: { gender: 'm', pitch: 1.2, rate: 1.05 },
  passerby: { gender: 'm', pitch: 1.05, rate: 1.15 },
  passerbyF: { gender: 'f', pitch: 1.1, rate: 1.15 },
  vo: { gender: 'm', pitch: 0.85, rate: 0.88 },
  note: { gender: 'm', pitch: 0.9, rate: 0.85 },
};

const MALE_HINTS = ['madhur', 'hemant', 'male', 'aarav', 'kunal', 'prabhat', 'rishi', 'arjun', 'aditya'];
const FEMALE_HINTS = ['swara', 'kalpana', 'lekha', 'female', 'google', 'ananya', 'aditi', 'kajal', 'heera', 'neerja'];

let hindiVoices: SpeechSynthesisVoice[] = [];
let ready = false;

function synth(): SpeechSynthesis | null {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  } catch {
    return null;
  }
}

function refresh(): void {
  const s = synth();
  if (!s) return;
  hindiVoices = s.getVoices().filter((v) => v.lang.toLowerCase().startsWith('hi'));
  // Prefer high-quality "natural/online" voices first.
  hindiVoices.sort((a, b) => Number(/natural|online|neural/i.test(b.name)) - Number(/natural|online|neural/i.test(a.name)));
  ready = true;
}

{
  const s = synth();
  if (s) {
    refresh();
    s.addEventListener?.('voiceschanged', refresh);
  }
}

function pick(gender: 'm' | 'f'): SpeechSynthesisVoice | undefined {
  const hints = gender === 'm' ? MALE_HINTS : FEMALE_HINTS;
  return hindiVoices.find((v) => hints.some((h) => v.name.toLowerCase().includes(h))) ?? hindiVoices[0];
}

function hasRealGender(gender: 'm' | 'f'): boolean {
  const hints = gender === 'm' ? MALE_HINTS : FEMALE_HINTS;
  return hindiVoices.some((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
}

export interface Speech {
  done: Promise<void>;
  cancel: () => void;
}

const SILENT: Speech = { done: Promise.resolve(), cancel: () => {} };

function playClip(id: string): Speech {
  const audio = new Audio(CLIP_DIR + id + '.mp3');
  current?.pause();
  current = audio;
  let finish: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    let settled = false;
    finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    audio.onended = finish;
    audio.onerror = finish;
    const timer = setTimeout(finish, (CLIPS[id] ?? 4000) + 1500);
  });
  audio.play().catch(finish);
  return {
    done,
    cancel: () => {
      audio.pause();
      finish();
    },
  };
}

function clean(text: string): string {
  return text.replace(/\([^)]*\)/g, '').trim();
}

export const Voice = {
  /** Number of recorded / generated Hindi clips bundled with the game. */
  get clipCount(): number {
    return Object.keys(CLIPS).length;
  },

  /** True if this line has a recorded clip. */
  hasClip(text: string, who: SpeakerId): boolean {
    return lineId(who, clean(text)) in CLIPS;
  },

  /** True if this browser offers at least one Hindi text-to-speech voice (fallback). */
  get available(): boolean {
    if (!ready) refresh();
    return hindiVoices.length > 0;
  },

  voiceNames(): string[] {
    return hindiVoices.map((v) => v.name);
  },

  /** Speak Hindi text as a character. Resolves when finished (or cancelled / timed out). */
  speak(text: string, who: SpeakerId): Speech {
    const line = clean(text);
    if (!line) return SILENT;
    const id = lineId(who, line);
    if (id in CLIPS) return playClip(id);

    const s = synth();
    if (!s || !this.available) return SILENT;

    const prof = PROFILES[who];
    const voice = pick(prof.gender);
    const u = new SpeechSynthesisUtterance(line);
    u.lang = 'hi-IN';
    if (voice) u.voice = voice;
    u.rate = prof.rate;
    // If there is no voice of the right gender, push pitch further to suggest it.
    let pitch = prof.pitch;
    if (prof.gender === 'm' && !hasRealGender('m')) pitch *= 0.72;
    u.pitch = Math.max(0.1, Math.min(2, pitch));

    let finish: () => void = () => {};
    const done = new Promise<void>((resolve) => {
      let settled = false;
      finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;
      // Safety net: some browsers never fire onend.
      const timer = setTimeout(finish, 2500 + line.length * 140);
    });

    // Chrome can drop an utterance queued in the same tick as cancel(); give it a moment.
    s.cancel();
    setTimeout(() => s.speak(u), 60);
    return {
      done,
      cancel: () => {
        s.cancel();
        finish();
      },
    };
  },

  stop(): void {
    current?.pause();
    synth()?.cancel();
  },
};
