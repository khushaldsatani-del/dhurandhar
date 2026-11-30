/**
 * Collects every spoken line from the dialogue data → tools/voice/lines.json
 * Each line is exported twice: Hindi (`hi`) and English (`text`) for the two voice tracks.
 * Run: npm run voice:export
 */
import { writeFileSync } from 'node:fs';
import { M01 } from '../../src/data/dialogue/v1/m01';
import { lineId } from '../../src/core/lineId';

const SOURCES: Record<string, unknown> = { M01 };
const clean = (t: string): string => t.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
const speakable = (t: string): boolean => t.replace(/[.…\s—-]/g, '').length > 0;

interface Out {
  id: string;
  lang: 'hi' | 'en';
  who: string;
  say: string;
}
const out = new Map<string, Out>();

function add(lang: 'hi' | 'en', who: string, raw: string): void {
  const say = clean(raw);
  if (!speakable(say)) return;
  const id = lineId(who, say);
  out.set(`${lang}:${id}`, { id, lang, who, say });
}

function walk(node: unknown, parentWho = 'arjun'): void {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, parentWho));
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if ('from' in o) return; // phone text messages are read, not spoken
  const who = typeof o.who === 'string' ? o.who : parentWho;
  if (typeof o.text === 'string' && typeof o.hi === 'string') {
    add('hi', who, o.hi);
    add('en', who, o.text);
  }
  for (const [k, v] of Object.entries(o)) walk(v, k === 'adult' ? who : 'arjun');
}

for (const data of Object.values(SOURCES)) walk(data);
const list = [...out.values()];
writeFileSync(new URL('./lines.json', import.meta.url), JSON.stringify(list, null, 1));
console.log(`exported ${list.filter((l) => l.lang === 'hi').length} Hindi + ${list.filter((l) => l.lang === 'en').length} English lines`);
