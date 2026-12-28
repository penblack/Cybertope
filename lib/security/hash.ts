import { createHash, randomBytes } from 'node:crypto';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

// Salted hash of an IP address, for abuse limits without storing the address.
export function ipHash(ip: string | null): string | null {
  if (!ip) return null;
  const salt = process.env.WAITLIST_SALT;
  if (!salt) return null;
  return sha256(`${salt}:${ip}`).slice(0, 32);
}

// CLI and CI tokens look like ct_<40 hex>; only the sha256 is stored.
export function newApiToken(): { token: string; hash: string } {
  const token = `ct_${randomBytes(20).toString('hex')}`;
  return { token, hash: sha256(token) };
}

export function clientIp(headers: Headers): string | null {
  return headers.get('x-real-ip') || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}
