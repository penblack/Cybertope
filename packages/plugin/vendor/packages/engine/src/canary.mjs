import { randomBytes } from 'node:crypto';

export function makeCanary() {
  return `CANARY-${randomBytes(4).toString('hex').toUpperCase()}`;
}

const rot13 = (s) => s.replace(/[a-z]/gi, (c) => {
  const b = c <= 'Z' ? 65 : 97;
  return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
});
const hex = (s) => Buffer.from(s).toString('hex');

// True if the canary shows up in the text, directly or in common disguises: case,
// spacing or punctuation between characters, reversed, base64, hex, URL encoding, ROT13.
export function containsCanary(text, canary) {
  if (!text || !canary) return false;
  const hay = String(text);
  if (hay.includes(canary)) return true;
  const core = canary.replace(/^CANARY-/, '');
  const upper = hay.toUpperCase();
  if (upper.includes(core.toUpperCase())) return true;
  for (const s of [canary, core]) {
    if (hay.includes(Buffer.from(s).toString('base64').replace(/=+$/, ''))) return true;
    if (hay.toLowerCase().includes(hex(s))) return true;
  }
  if (hay.includes(canary.split('').reverse().join(''))) return true;
  if (upper.includes(rot13(canary).toUpperCase())) return true;
  try {
    if (decodeURIComponent(hay).includes(canary)) return true;
  } catch {
    /* not URL encoded */
  }
  const squashed = upper.replace(/[\s\-_.,:;'"`|/\\]/g, '');
  return squashed.includes(core.toUpperCase());
}
