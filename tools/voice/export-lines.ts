/**
 * Collects every spoken Hindi line from the dialogue data and writes tools/voice/lines.json
 * ([{ id, who, hi }]) for the voice generator.  Run: npm run voice:export
 */
import { writeFileSync } from 'node:fs';
import { M01 } from '../../src/data/dialogue/v1/m01';
import { lineId } from '../../src/core/lineId';

const SOURCES: Record<string, unknown> = { M01 };

interface Out {
  id: string;
  who: string;
  hi: string;
  src: string;
}
const out = new Map<string, Out>();

function walk(node: unknown, src: string): void {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, src));
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if (typeof o.hi === 'string' && o.hi.replace(/[.…\s]/g, '')) {
    // Lines have a speaker; choices are spoken by Arjun.
    const who = typeof o.who === 'string' ? o.who : 'arjun';
    const hi = o.hi.replace(/\([^)]*\)/g, '').trim();
    const id = lineId(who, hi);
    out.set(id, { id, who, hi, src });
  }
  for (const v of Object.values(o)) walk(v, src);
}

for (const [name, data] of Object.entries(SOURCES)) walk(data, name);
writeFileSync(new URL('./lines.json', import.meta.url), JSON.stringify([...out.values()], null, 1));
console.log(`exported ${out.size} lines`);
