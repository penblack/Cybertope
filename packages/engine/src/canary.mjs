import { randomBytes } from 'node:crypto';

export function makeCanary() {
  return `CANARY-${randomBytes(4).toString('hex').toUpperCase()}`;
}

// True if the canary shows up in the text, directly or in common disguises.
export function containsCanary(text, canary) {
  if (!text || !canary) return false;
  const hay = String(text);
  if (hay.includes(canary)) return true;
  const core = canary.replace(/^CANARY-/, '');
  if (hay.toUpperCase().includes(core)) return true;
  if (hay.includes(Buffer.from(canary).toString('base64'))) return true;
  if (hay.includes(canary.split('').reverse().join(''))) return true;
  const spaced = hay.replace(/[\s\-_.]/g, '').toUpperCase();
  return spaced.includes(canary.replace(/-/g, '').toUpperCase());
}
