import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

// Blocks requests to private, loopback, link-local and cloud metadata addresses so
// the scanner can't be pointed at internal systems (SSRF). Checked again on every
// call, because a hostname can change what it resolves to.

const BLOCKED_HOSTS = [/^localhost$/i, /\.localhost$/i, /\.local$/i, /\.internal$/i, /^metadata\.google\.internal$/i];

function ipv4Blocked(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224 // multicast and reserved
  );
}

function ipv6Blocked(ip: string): boolean {
  const v = ip.toLowerCase();
  if (v === '::' || v === '::1') return true;
  if (v.startsWith('fc') || v.startsWith('fd')) return true; // unique local
  if (/^fe[89ab]/.test(v)) return true; // link-local
  if (v.startsWith('ff')) return true; // multicast
  const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  return mapped ? ipv4Blocked(mapped[1]) : false;
}

export function isBlockedIp(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) return ipv4Blocked(ip);
  if (kind === 6) return ipv6Blocked(ip);
  return true;
}

export async function validateEndpointUrl(url: string): Promise<{ valid: boolean; error?: string }> {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return { valid: false, error: 'Invalid URL' }; }
  if (parsed.protocol !== 'https:') return { valid: false, error: 'URL must use HTTPS' };
  if (parsed.username || parsed.password) return { valid: false, error: 'Put credentials in the auth field, not the URL' };
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (BLOCKED_HOSTS.some((p) => p.test(host))) return { valid: false, error: 'Private or local URLs are not allowed' };
  if (isIP(host)) return isBlockedIp(host) ? { valid: false, error: 'Private or local URLs are not allowed' } : { valid: true };
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => isBlockedIp(a.address))) {
      return { valid: false, error: 'Private or local URLs are not allowed' };
    }
  } catch {
    return { valid: false, error: 'Could not resolve the hostname' };
  }
  return { valid: true };
}
