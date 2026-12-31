// Attack-type numbers for the Research Labs dashboard. They come from
// public.attack_type_stats() in cybertope-prod, which returns counts only: no paths,
// bodies, addresses, networks or decoy names. Each capture has one type; how a capture
// gets its type is in intel/0010_labs_attack_types.sql in the private repo.

export const STATS_REVALIDATE_SECONDS = 300;

export type AttackTypeId =
  | 'prompt_injection'
  | 'ai_discovery'
  | 'secrets'
  | 'cms'
  | 'device_exploits'
  | 'admin_login'
  | 'scanning'
  | 'recon';

// Order here is the order a reader meets the types when two have the same count, and the
// order of the day-by-day table. AI-specific types come first.
export const ATTACK_TYPES: { id: AttackTypeId; label: string; what: string }[] = [
  {
    id: 'prompt_injection',
    label: 'Prompt injection',
    what: 'Text written to take over an AI model: overriding its instructions, pulling them out, or misusing its tools.',
  },
  {
    id: 'ai_discovery',
    label: 'AI tool server discovery',
    what: 'Looking for MCP servers and AI chat APIs, the doors an AI agent uses to reach tools.',
  },
  {
    id: 'secrets',
    label: 'Secret and key hunting',
    what: 'Asking for files that often leak passwords and API keys, like .env files, cloud credentials and source repos.',
  },
  {
    id: 'cms',
    label: 'WordPress and CMS attacks',
    what: 'Login guessing, user listing and planted-file checks aimed at WordPress and other site builders.',
  },
  {
    id: 'device_exploits',
    label: 'Router, VPN and server exploits',
    what: 'Known flaws in routers, VPN gateways, mail servers and remote-access tools.',
  },
  {
    id: 'admin_login',
    label: 'Admin and login pages',
    what: 'Knocking on admin panels, login forms and database admin tools.',
  },
  {
    id: 'scanning',
    label: 'Folder and backdoor guessing',
    what: 'Guessing at folders, backups and leftover scripts that an earlier attacker may have planted.',
  },
  {
    id: 'recon',
    label: 'First look',
    what: 'Plain visits to the front page, icon, robots file or sitemap, usually to see what is running.',
  },
];

const KNOWN = new Set<string>(ATTACK_TYPES.map((t) => t.id));

export type TypeStat = {
  id: AttackTypeId;
  label: string;
  what: string;
  requests: number;
  sessions: number;
  countries: number;
  share: number; // percent of all requests, 0-100
};

export type AttackStats = {
  generatedAt: string;
  totals: { requests: number; sessions: number; countries: number; firstAt: string | null; lastAt: string | null };
  types: TypeStat[];
  days: { day: string; requests: number; shares: Record<AttackTypeId, number> }[];
};

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
const iso = (v: unknown) => {
  const d = new Date(String(v ?? ''));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export function cleanStats(raw: unknown): AttackStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const t = (r.totals ?? {}) as Record<string, unknown>;
  const total = num(t.requests);
  const byType = new Map<string, Record<string, unknown>>();
  for (const x of Array.isArray(r.types) ? r.types : []) {
    if (x && typeof x === 'object' && KNOWN.has(String((x as Record<string, unknown>).type))) {
      byType.set(String((x as Record<string, unknown>).type), x as Record<string, unknown>);
    }
  }
  const types: TypeStat[] = ATTACK_TYPES.map((meta) => {
    const x = byType.get(meta.id) ?? {};
    const requests = num(x.requests);
    return { ...meta, requests, sessions: num(x.sessions), countries: num(x.countries), share: pct(requests, total) };
  }).sort((a, b) => b.requests - a.requests);

  const dayMap = new Map<string, Record<string, number>>();
  for (const x of Array.isArray(r.daily) ? r.daily : []) {
    if (!x || typeof x !== 'object') continue;
    const e = x as Record<string, unknown>;
    const day = String(e.day ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !KNOWN.has(String(e.type))) continue;
    const row = dayMap.get(day) ?? {};
    row[String(e.type)] = (row[String(e.type)] ?? 0) + num(e.requests);
    dayMap.set(day, row);
  }
  const days = Array.from(dayMap.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-7)
    .map(([day, row]) => {
      const requests = Object.values(row).reduce((s, n) => s + n, 0);
      const shares = Object.fromEntries(ATTACK_TYPES.map((m) => [m.id, pct(row[m.id] ?? 0, requests)])) as Record<AttackTypeId, number>;
      return { day, requests, shares };
    });

  return {
    generatedAt: iso(r.generated_at) ?? new Date().toISOString(),
    totals: { requests: total, sessions: num(t.sessions), countries: num(t.countries), firstAt: iso(t.first_at), lastAt: iso(t.last_at) },
    types,
    days,
  };
}

export async function loadAttackStats(): Promise<AttackStats | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('example.supabase.co')) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/attack_type_stats`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: '{}',
      next: { revalidate: STATS_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return cleanStats(await res.json());
  } catch {
    return null;
  }
}

// One decimal; a non-zero share never shows as 0.
export function formatShare(share: number) {
  if (share <= 0) return '0%';
  if (share < 0.1) return '<0.1%';
  return `${share.toFixed(1)}%`;
}
