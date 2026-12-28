import { NextResponse } from 'next/server';
// Plain JS module shared with the decoys
import { publicLine } from '@/lib/intel/summarize.mjs';

// Public, read-only feed for the live attack map. It returns only country, type, minute
// and a short summary, at least 2 minutes old (see intel/0004_public_feed.sql). Every
// line is cleaned again here before it leaves the site.

export const revalidate = 30;

type FeedEvent = { at: string; country: string | null; kind: 'prompt' | 'tool' | 'chat' | 'probe'; summary: string };
const KINDS = new Set(['prompt', 'tool', 'chat', 'probe']);

function clean(raw: unknown): FeedEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const at = new Date(String(r.at ?? ''));
  if (Number.isNaN(at.getTime())) return null;
  at.setUTCSeconds(0, 0);
  const country = typeof r.country === 'string' && /^[A-Z]{2}$/.test(r.country) ? r.country : null;
  const kind = KINDS.has(String(r.kind)) ? (String(r.kind) as FeedEvent['kind']) : 'probe';
  const summary = publicLine(String(r.summary ?? '')) as string;
  if (!summary) return null;
  return { at: at.toISOString(), country, kind, summary };
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const headers = { 'cache-control': 'public, s-maxage=30, stale-while-revalidate=60' };
  if (!url || !key) return NextResponse.json({ status: 'unavailable', events: [] }, { headers });
  try {
    const res = await fetch(`${url}/rest/v1/rpc/attack_feed`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: '{}',
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return NextResponse.json({ status: 'unavailable', events: [] }, { headers });
    const data = (await res.json()) as { totals?: Record<string, unknown>; events?: unknown[] } | null;
    const events = (Array.isArray(data?.events) ? data!.events : []).map(clean).filter(Boolean).slice(0, 80) as FeedEvent[];
    const t = data?.totals ?? {};
    const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
    return NextResponse.json(
      {
        status: 'live',
        totals: { day: num(t.day), prompts: num(t.prompts), countries: num(t.countries) },
        events,
      },
      { headers },
    );
  } catch {
    return NextResponse.json({ status: 'unavailable', events: [] }, { headers });
  }
}
