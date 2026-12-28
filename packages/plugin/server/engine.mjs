// Finds the CyberTope engine: the published package if installed, then the copy
// vendored into the plugin, then the engine in this repo (for development).
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export async function loadEngine() {
  try {
    return await import('@cybertope/engine');
  } catch {
    /* not installed */
  }
  for (const p of [resolve(here, '../../engine/src/index.mjs'), resolve(here, '../vendor/packages/engine/src/index.mjs')]) {
    if (existsSync(p)) return import(pathToFileURL(p).href);
  }
  throw new Error('CyberTope engine not found. Run scripts/sync-plugin.mjs in the CyberTope repo.');
}
