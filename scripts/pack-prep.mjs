#!/usr/bin/env node
// Runs before `npm pack` / `npm publish` in a package folder: copies the licence in, and
// for the engine, the attack library. `--clean` removes the copies again afterwards.
import { cpSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [pkg, flag] = process.argv.slice(2);
const dir = resolve(root, 'packages', pkg || '');
if (!pkg || !existsSync(resolve(dir, 'package.json'))) {
  console.error('usage: pack-prep.mjs <engine|cli|alias> [--clean]');
  process.exit(1);
}
const copies = [[resolve(root, 'LICENSE'), resolve(dir, 'LICENSE')]];
if (pkg === 'engine') copies.push([resolve(root, 'attacks/library'), resolve(dir, 'library')]);

for (const [from, to] of copies) {
  rmSync(to, { recursive: true, force: true });
  if (flag !== '--clean') cpSync(from, to, { recursive: true });
}
