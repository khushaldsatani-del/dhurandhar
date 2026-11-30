/** Speaker registry: display names + name-tag colors. Full bios live in STORYLINE.md. */
export interface Speaker {
  name: string;
  color: string;
  /** Voice-over / narration lines render in italics without a name box. */
  italic?: boolean;
}

export const SPEAKERS = {
  arjun: { name: 'Arjun', color: '#e8c873' },
  arjunThought: { name: 'Arjun (thinking)', color: '#c9b37a', italic: true },
  anita: { name: 'Maa', color: '#e58fa6' },
  kabir: { name: 'Kabir', color: '#f0a050' },
  stranger: { name: 'Stranger', color: '#a0a6ad' },
  caller: { name: 'Unknown Number', color: '#d55050' },
  tv: { name: 'TV Anchor', color: '#7fb3e0' },
  chaiwala: { name: 'Chaiwala', color: '#c7a27a' },
  passerby: { name: 'Passer-by', color: '#b0b0b0' },
  passerbyF: { name: 'Passer-by', color: '#d0b0c0' },
  vo: { name: '', color: '#ffffff', italic: true },
  note: { name: '', color: '#ffffff', italic: true },
} satisfies Record<string, Speaker>;

export type SpeakerId = keyof typeof SPEAKERS;
