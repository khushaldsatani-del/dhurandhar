/**
 * Player settings, persisted per browser.
 * voice: speak dialogue aloud in Hindi.  subtitles: 'off' | 'hi' (Hindi text) | 'en' (English text).
 */
export type SubtitleMode = 'off' | 'hi' | 'en';

interface SettingsData {
  voice: boolean;
  subtitles: SubtitleMode;
}

const KEY = 'op-dhurandhar-settings-v1';
const DEFAULTS: SettingsData = { voice: true, subtitles: 'off' };

function load(): SettingsData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<SettingsData>) };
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

const SUB_LABEL: Record<SubtitleMode, string> = { off: 'OFF', hi: 'हिन्दी', en: 'English' };

export const Settings = {
  get voice(): boolean {
    return data.voice;
  },
  get subtitles(): SubtitleMode {
    return data.subtitles;
  },
  toggleVoice(): boolean {
    data.voice = !data.voice;
    persist();
    return data.voice;
  },
  cycleSubtitles(): SubtitleMode {
    const order: SubtitleMode[] = ['off', 'hi', 'en'];
    data.subtitles = order[(order.indexOf(data.subtitles) + 1) % order.length];
    persist();
    return data.subtitles;
  },
  subtitleLabel(mode: SubtitleMode = data.subtitles): string {
    return SUB_LABEL[mode];
  },
};
