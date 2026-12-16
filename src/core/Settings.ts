/**
 * Player settings, persisted per browser.
 * voice: speak dialogue aloud in Hindi.  subtitles: English subtitles on/off.
 */
export type SubtitleMode = 'off' | 'en';
export type VoiceLang = 'hi' | 'en';
export type Graphics = 'high' | 'medium' | 'low';

interface SettingsData {
  voice: boolean;
  /** Spoken dialogue language. */
  voiceLang: VoiceLang;
  graphics: Graphics;
  musicVolume: number;
  subtitles: SubtitleMode;
  /** 18+ language (gaali). Only possible after the age check. */
  adult: boolean;
  ageConfirmed: boolean;
  ageAsked: boolean;
}

const KEY = 'op-dhurandhar-settings-v2';
const DEFAULTS: SettingsData = { voice: true, voiceLang: 'hi', graphics: 'medium', musicVolume: 0.7, subtitles: 'en', adult: false, ageConfirmed: false, ageAsked: false };

function load(): SettingsData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = { ...DEFAULTS, ...(JSON.parse(raw) as Partial<SettingsData>) };
      if (d.subtitles !== 'off' && d.subtitles !== 'en') d.subtitles = 'en';
      return d;
    }
  } catch {
    /* storage unavailable */
  }
  return { ...DEFAULTS };
}

const data = load();

function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable */
  }
}

export const Settings = {
  get voice(): boolean {
    return data.voice;
  },
  get subtitles(): SubtitleMode {
    return data.subtitles;
  },
  get adult(): boolean {
    return data.adult && data.ageConfirmed;
  },
  get ageConfirmed(): boolean {
    return data.ageConfirmed;
  },
  /** Answer to "Are you 18 or older?" */
  get ageAsked(): boolean {
    return data.ageAsked;
  },
  confirmAge(isAdult: boolean): void {
    data.ageAsked = true;
    data.ageConfirmed = isAdult;
    data.adult = isAdult;
    persist();
  },
  /** Returns the new state; stays false until the age check is passed. */
  toggleAdult(): boolean {
    if (!data.ageConfirmed) return false;
    data.adult = !data.adult;
    persist();
    return data.adult;
  },
  get graphics(): Graphics {
    return data.graphics;
  },
  /** Cycles High → Medium → Low. Takes effect on the next scene (or reload). */
  cycleGraphics(): Graphics {
    data.graphics = data.graphics === 'high' ? 'low' : data.graphics === 'medium' ? 'high' : 'medium';
    persist();
    return data.graphics;
  },
  get musicVolume(): number {
    return data.musicVolume;
  },
  setMusicVolume(v: number): void {
    data.musicVolume = Math.max(0, Math.min(1, v));
    persist();
  },
  get voiceLang(): VoiceLang {
    return data.voiceLang;
  },
  toggleVoiceLang(): VoiceLang {
    data.voiceLang = data.voiceLang === 'hi' ? 'en' : 'hi';
    persist();
    return data.voiceLang;
  },
  voiceLangLabel(): string {
    return data.voiceLang === 'hi' ? 'हिन्दी Hindi' : 'English';
  },
  toggleVoice(): boolean {
    data.voice = !data.voice;
    persist();
    return data.voice;
  },
  cycleSubtitles(): SubtitleMode {
    data.subtitles = data.subtitles === 'en' ? 'off' : 'en';
    persist();
    return data.subtitles;
  },
  subtitleLabel(mode: SubtitleMode = data.subtitles): string {
    return mode === 'en' ? 'ON' : 'OFF';
  },
};
