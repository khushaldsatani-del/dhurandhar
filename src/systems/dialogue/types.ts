import type { SpeakerId } from '@/data/characters';
import type { FlagValue } from '@/core/GameState';

export interface Line {
  who: SpeakerId;
  /** English text (shown when subtitles = English). */
  text: string;
  /** Hindi text (Devanagari): spoken aloud, and shown when subtitles = Hindi. */
  hi?: string;
}

export interface Choice {
  text: string;
  hi?: string;
  /** Flag recorded when this choice is picked. */
  flag?: [string, FlagValue];
  /** Lines played after this choice. */
  reply?: Line[];
}

export interface ChoiceStep {
  prompt?: Line;
  choices: Choice[];
}

export type DialogueStep = Line | ChoiceStep;
export type Dialogue = DialogueStep[];

export function isChoice(step: DialogueStep): step is ChoiceStep {
  return 'choices' in step;
}

/** Shorthand for dialogue data: L('kabir', 'Bhai, where are you?', 'भाई, कहाँ है तू?') */
export const L = (who: SpeakerId, text: string, hi?: string): Line => ({ who, text, hi });
