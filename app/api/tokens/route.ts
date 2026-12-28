import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { z } from 'zod';
import { getAdmin } from '@/lib/supabase/admin';
import { newApiToken } from '@/lib/security/hash';

// Signed-in users create a CLI/CI token for one of their projects. The token is shown once.
const schema = z.object({ project_id: z.string().uuid().optional(), project_name: z.string().min(1).max(80).optional(), name: z.string().min(1).max(60) });

export async function POST(req: NextRequest) {
  const db = getAdmin();
  if (!db) return NextResponse.json({ error: 'Accounts open with the beta.' }, { status: 503 });
  const store = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n) => store.get(n)?.value },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Give the token a name.' }, { status: 400 });
  let projectId = parsed.data.project_id;
  if (projectId) {
    const { data: p } = await db.from('projects').select('id').eq('id', projectId).eq('owner_id', user.id).maybeSingle();
    if (!p) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  } else {
    const { data: p, error } = await db.from('projects').insert({ owner_id: user.id, name: parsed.data.project_name || 'My agent' }).select('id').single();
    if (error || !p) return NextResponse.json({ error: 'Could not create the project.' }, { status: 500 });
    projectId = p.id;
  }
  const { count } = await db.from('api_tokens').select('id', { count: 'exact', head: true }).eq('project_id', projectId).is('revoked_at', null);
  if ((count ?? 0) >= 10) return NextResponse.json({ error: 'This project already has 10 active tokens.' }, { status: 429 });

  const { token, hash } = newApiToken();
  const { error } = await db.from('api_tokens').insert({ project_id: projectId, name: parsed.data.name, token_hash: hash });
  if (error) return NextResponse.json({ error: 'Could not create the token.' }, { status: 500 });
  return NextResponse.json({ token, project_id: projectId, note: 'Copy this now; it will not be shown again.' }, { status: 201 });
}
