import type { SpeakerId } from '@/data/characters';
import type { FlagValue } from '@/core/GameState';
import { Settings } from '@/core/Settings';

/** Uncensored (18+) version of a line, used when Adult language is ON. */
export interface AdultVariant {
  text: string;
  hi: string;
}

export interface Line {
  who: SpeakerId;
  /** English subtitle. */
  text: string;
  /** Hindi (Devanagari): what is spoken aloud. */
  hi?: string;
  adult?: AdultVariant;
}

export interface Choice {
  text: string;
  hi?: string;
  adult?: AdultVariant;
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

/** The version of a line to use right now (adult or clean). */
export function resolveLine<T extends { text: string; hi?: string; adult?: AdultVariant }>(l: T): T {
  return Settings.adult && l.adult ? { ...l, text: l.adult.text, hi: l.adult.hi } : l;
}

/** Clean line: L('hamza', 'Bhai, where are you?', 'भाई, कहाँ है तू?') */
export const L = (who: SpeakerId, text: string, hi?: string): Line => ({ who, text, hi });

/** Line with an 18+ variant: G('hamza', clean, cleanHi, adult, adultHi) */
export const G = (who: SpeakerId, text: string, hi: string, adultText: string, adultHi: string): Line => ({
  who,
  text,
  hi,
  adult: { text: adultText, hi: adultHi },
});
