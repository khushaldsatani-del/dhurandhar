import type { SpeakerId } from '@/data/characters';

/**
 * Stable ID for a spoken line: FNV-1a 32-bit hash of "speaker|hindi text" (UTF-8).
 * The same function exists in tools/voice/generate.py, so audio files are named
 * by content: if a line's text changes, its ID changes and the audio is regenerated.
 */
export function lineId(who: SpeakerId | string, hi: string): string {
  const bytes = new TextEncoder().encode(`${who}|${hi.trim()}`);
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
