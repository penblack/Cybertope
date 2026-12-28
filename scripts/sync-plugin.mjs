#!/usr/bin/env node
// Copies the engine and the attack library into packages/plugin/vendor, so the
// plugin works on its own when Claude Code installs just that folder.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = resolve(root, 'packages/plugin/vendor');
rmSync(vendor, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
cpSync(resolve(root, 'packages/engine/src'), resolve(vendor, 'packages/engine/src'), { recursive: true });
cpSync(resolve(root, 'attacks/library'), resolve(vendor, 'attacks/library'), { recursive: true });
console.log('Synced engine and attack library into packages/plugin/vendor');
