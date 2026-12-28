import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Encrypts customer credentials (endpoint API keys) before they are stored.
// CREDENTIALS_KEY must be 32 random bytes, base64 encoded:
//   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

const PREFIX = 'v1';

function key(): Buffer {
  const raw = process.env.CREDENTIALS_KEY;
  if (!raw) throw new Error('CREDENTIALS_KEY is not set');
  const k = Buffer.from(raw, 'base64');
  if (k.length !== 32) throw new Error('CREDENTIALS_KEY must be 32 bytes, base64 encoded');
  return k;
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PREFIX, iv.toString('base64'), tag.toString('base64'), ct.toString('base64')].join(':');
}

export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith(`${PREFIX}:`)) return stored; // legacy rows stored before encryption
  const [, iv, tag, ct] = stored.split(':');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64')), decipher.final()]).toString('utf8');
}
