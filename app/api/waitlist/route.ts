import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdmin } from '@/lib/supabase/admin';
import { clientIp, ipHash } from '@/lib/security/hash';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(['developer', 'security', 'founder', 'other']).optional(),
  building: z.string().trim().max(500).optional(),
  source: z.string().trim().max(64).optional(),
  website: z.string().max(0).optional(), // hidden field; bots fill it in
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send JSON.' }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  const { website, ...entry } = parsed.data;
  // Pretend success to bots so they don't retry.
  if (website) return NextResponse.json({ ok: true });

  const db = getAdmin();
  if (!db) return NextResponse.json({ error: 'The waitlist isn’t open yet. Please check back soon.' }, { status: 503 });

  const hash = ipHash(clientIp(req.headers));
  if (hash) {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await db.from('waitlist').select('id', { count: 'exact', head: true }).eq('ip_hash', hash).gte('created_at', since);
    if ((count ?? 0) >= 5) return NextResponse.json({ error: 'Too many sign-ups from here. Try again in an hour.' }, { status: 429 });
  }

  const { error } = await db.from('waitlist').upsert({ ...entry, ip_hash: hash }, { onConflict: 'email', ignoreDuplicates: true });
  if (error) {
    console.error('waitlist insert failed', error.code);
    return NextResponse.json({ error: 'The waitlist isn’t open yet. Please check back soon.' }, { status: 503 });
  }
  // Same answer whether or not the address was already on the list.
  return NextResponse.json({ ok: true });
}
