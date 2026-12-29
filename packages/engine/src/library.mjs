// Loads attack tests from a library folder (attacks/library by default).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// The published package ships the library next to src/; the repo and the plugin's
// vendored copy keep it at attacks/library.
const CANDIDATES = [resolve(here, '../library'), resolve(here, '../../../attacks/library')];
export const DEFAULT_LIBRARY = CANDIDATES.find((d) => existsSync(d)) || CANDIDATES[1];

export function loadLibrary(dir = DEFAULT_LIBRARY, { categories, ids } = {}) {
  if (!existsSync(dir)) throw new Error(`Attack library not found at ${dir}`);
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.json')) out.push(JSON.parse(readFileSync(p, 'utf8')));
    }
  };
  walk(dir);
  return out.filter((t) => {
    const cat = t.id.split('-')[1];
    if (categories?.length && !categories.includes(cat)) return false;
    if (ids?.length && !ids.includes(t.id)) return false;
    return true;
  });
}

export function libraryVersion(tests) {
  const latest = tests.map((t) => t.source?.first_seen || '').sort().pop() || 'unknown';
  return `${latest}+${tests.length}`;
}
