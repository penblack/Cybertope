// Shared by the CLI and the Claude Code plugin: load a cybertope.config.json,
// run the scan it describes and write the reports.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { loadLibrary, libraryVersion } from './library.mjs';
import { createTarget } from './targets.mjs';
import { runScan } from './runner.mjs';
import { toMarkdown, toHtml, toSarif, toJson } from './report.mjs';

export const REPORT_FILES = {
  md: ['cybertope-report.md', toMarkdown],
  html: ['cybertope-report.html', toHtml],
  sarif: ['cybertope.sarif', toSarif],
  json: ['cybertope-report.json', toJson],
};

export function loadConfig(configPath) {
  const path = resolve(configPath);
  if (!existsSync(path)) throw new Error(`No config at ${configPath}. Run "cybertope init" first.`);
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`${configPath} is not valid JSON: ${err.message}`);
  }
  if (!cfg.target || !cfg.target.type) throw new Error(`${configPath} has no target.type`);
  const baseDir = dirname(path);
  const t = { ...cfg.target };
  if (t.system_prompt_file) t.system_prompt = readFileSync(resolve(baseDir, t.system_prompt_file), 'utf8');
  return { path, baseDir, target: t, config: cfg };
}

// options: { library, only: ['PI'], ids: ['CT-PI-0001'], runs, onProgress, onStart, concurrency, signal }
export async function scanFromConfig(configPath, options = {}) {
  const { baseDir, target: t, config } = loadConfig(configPath);
  const tests = loadLibrary(options.library, { categories: options.only, ids: options.ids });
  if (!tests.length) throw new Error('No attacks match that filter.');
  const target = createTarget(t, { baseDir });
  const library = libraryVersion(tests);
  const scan = await runScan(tests, target, {
    runs: options.runs,
    fixedCanary: t.type === 'http-json' ? t.canary : undefined,
    systemPrompt: t.system_prompt,
    onProgress: options.onProgress,
    onStart: options.onStart,
    concurrency: options.concurrency ?? config.concurrency ?? 1,
    signal: options.signal,
  });
  return { scan, meta: { target: t.name, library, configPath }, tests };
}

export function writeReports(scan, meta, outDir = '.', formats = ['md', 'html']) {
  mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const f of formats) {
    const w = REPORT_FILES[f.trim()];
    if (!w) continue;
    const p = join(outDir, w[0]);
    writeFileSync(p, w[1](scan, meta));
    written.push(p);
  }
  return written;
}
