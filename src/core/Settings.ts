/**
 * Player settings, persisted per browser.
 * voice: speak dialogue aloud in Hindi.  subtitles: English subtitles on/off.
 */
export type SubtitleMode = 'off' | 'en';

interface SettingsData {
  voice: boolean;
  subtitles: SubtitleMode;
}

const KEY = 'op-dhurandhar-settings-v2';
const DEFAULTS: SettingsData = { voice: true, subtitles: 'en' };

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
