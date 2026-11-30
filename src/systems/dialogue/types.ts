import type { SpeakerId } from '@/data/characters';
import type { FlagValue } from '@/core/GameState';

export interface Line {
  who: SpeakerId;
  text: string;
}

export interface Choice {
  text: string;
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

/** Shorthand for writing dialogue data: L('kabir', 'Bhai!') */
export const L = (who: SpeakerId, text: string): Line => ({ who, text });
