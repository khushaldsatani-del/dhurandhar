/** Speaker registry: display names + name-tag colors. Full bios live in STORYLINE.md. */
export interface Speaker {
  name: string;
  color: string;
  /** Voice-over / narration lines render in italics without a name box. */
  italic?: boolean;
  /** Portrait file in public/assets/portraits/ (without .svg). */
  portrait?: string;
}

export const SPEAKERS = {
  arjun: { name: 'Arjun', color: '#e8c873', portrait: 'arjun' },
  arjunThought: { name: 'Arjun (thinking)', color: '#c9b37a', italic: true, portrait: 'arjun' },
  anita: { name: 'Maa', color: '#e58fa6', portrait: 'anita' },
  hamza: { name: 'Hamza', color: '#f0a050', portrait: 'hamza' },
  stranger: { name: 'Stranger', color: '#a0a6ad', portrait: 'stranger' },
  caller: { name: 'Unknown Number', color: '#d55050', portrait: 'caller' },
  tv: { name: 'TV Anchor', color: '#7fb3e0', portrait: 'tv' },
  chaiwala: { name: 'Chaiwala', color: '#c7a27a', portrait: 'chaiwala' },
  passerby: { name: 'Passer-by', color: '#b0b0b0', portrait: 'passerby' },
  snatcher: { name: 'Snatcher', color: '#c07a50', portrait: 'passerby' },
  aunty: { name: 'Aunty', color: '#d0b0c0', portrait: 'passerbyF' },
  passerbyF: { name: 'Passer-by', color: '#d0b0c0', portrait: 'passerbyF' },
  vo: { name: '', color: '#ffffff', italic: true },
  note: { name: '', color: '#ffffff', italic: true },
} satisfies Record<string, Speaker>;

export type SpeakerId = keyof typeof SPEAKERS;

/** Every portrait file to preload. */
export const PORTRAITS = [...new Set(Object.values(SPEAKERS as Record<string, Speaker>).map((s) => s.portrait).filter((p): p is string => !!p))];
