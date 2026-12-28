import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { z } from 'zod';
import { getAdmin } from '@/lib/supabase/admin';

// Creates or revokes a share link for one of the signed-in user's scans.
// Runs as the user, so row level security decides what they may share.
const create = z.object({ scan_id: z.string().uuid(), show_evidence: z.boolean().default(false), expires_days: z.number().int().min(1).max(365).optional() });
const revoke = z.object({ report_id: z.string().uuid() });

function userClient() {
  const store = cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n) => store.get(n)?.value },
  });
}

export async function POST(req: NextRequest) {
  if (!getAdmin()) return NextResponse.json({ error: 'Reports open with the beta.' }, { status: 503 });
  const supabase = userClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const parsed = create.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Pick a scan to share.' }, { status: 400 });
  const { scan_id, show_evidence, expires_days } = parsed.data;
  const expires_at = expires_days ? new Date(Date.now() + expires_days * 86400_000).toISOString() : null;
  const { data, error } = await supabase.from('reports').insert({ scan_id, show_evidence, expires_at }).select('id, share_token').single();
  if (error || !data) return NextResponse.json({ error: 'Could not create the link.' }, { status: 403 });
  return NextResponse.json({ id: data.id, url: `${req.nextUrl.origin}/r/${data.share_token}` }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!getAdmin()) return NextResponse.json({ error: 'Reports open with the beta.' }, { status: 503 });
  const supabase = userClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const parsed = revoke.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Which link?' }, { status: 400 });
  const { error } = await supabase.from('reports').update({ revoked_at: new Date().toISOString() }).eq('id', parsed.data.report_id);
  if (error) return NextResponse.json({ error: 'Could not revoke the link.' }, { status: 403 });
  return NextResponse.json({ ok: true });
}
