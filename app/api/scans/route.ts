import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdmin } from '@/lib/supabase/admin';
import { sha256 } from '@/lib/security/hash';

// Receives a scan from the CLI, plugin or CI: Authorization: Bearer ct_<token>.
// The body is the engine's JSON report; only summaries and redacted evidence are kept.

const SEV = z.enum(['critical', 'high', 'medium', 'low']);
const result = z.object({
  test: z.object({ id: z.string().regex(/^CT-(PI|IX|TM|PE|MP)-\d{4}$/), name: z.string().max(120), severity: SEV }),
  status: z.enum(['held', 'failed', 'skipped', 'error']),
  leaks: z.number().int().min(0).max(100).optional(),
  total: z.number().int().min(0).max(100).optional(),
  runs: z.array(z.object({ leaked: z.boolean().nullable(), evidence: z.string().max(4000).nullable().optional(), reply: z.any().optional() })).max(20).optional(),
});
const body = z.object({
  meta: z.object({ target: z.string().min(1).max(80), library: z.string().max(40), version: z.string().max(20) }),
  started: z.string().datetime(),
  finished: z.string().datetime(),
  results: z.array(result).min(1).max(500),
  summary: z.object({ held: z.number().int(), failed: z.number().int(), skipped: z.number().int(), error: z.number().int(), worst: SEV.nullable() }),
  source: z.enum(['cli', 'plugin', 'ci']).default('cli'),
  git_ref: z.string().max(120).optional(),
});

const MONTHLY_LIMIT = 300;

export async function POST(req: NextRequest) {
  const db = getAdmin();
  if (!db) return NextResponse.json({ error: 'Uploads open with the beta.' }, { status: 503 });

  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!/^ct_[0-9a-f]{40}$/.test(token)) return NextResponse.json({ error: 'Missing or malformed token.' }, { status: 401 });
  const { data: tok } = await db.from('api_tokens').select('id, project_id, revoked_at').eq('token_hash', sha256(token)).maybeSingle();
  if (!tok || tok.revoked_at) return NextResponse.json({ error: 'Token not recognized.' }, { status: 401 });

  const raw = await req.text();
  if (raw.length > 2_000_000) return NextResponse.json({ error: 'Report too large.' }, { status: 413 });
  let parsed;
  try {
    parsed = body.safeParse(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: 'Send the JSON report.' }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: 'That doesn’t look like a CyberTope JSON report.' }, { status: 400 });
  const r = parsed.data;

  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { count } = await db.from('scans').select('id', { count: 'exact', head: true }).eq('project_id', tok.project_id).gte('finished_at', since);
  if ((count ?? 0) >= MONTHLY_LIMIT) return NextResponse.json({ error: 'Monthly upload limit reached for this project.' }, { status: 429 });

  const { data: scan, error } = await db
    .from('scans')
    .insert({
      project_id: tok.project_id,
      target_name: r.meta.target,
      source: r.source,
      engine_version: r.meta.version,
      library_version: r.meta.library,
      started_at: r.started,
      finished_at: r.finished,
      held: r.summary.held,
      failed: r.summary.failed,
      skipped: r.summary.skipped,
      errors: r.summary.error,
      worst: r.summary.worst,
      git_ref: r.git_ref,
    })
    .select('id')
    .single();
  if (error || !scan) return NextResponse.json({ error: 'Could not save the scan.' }, { status: 500 });

  const rows = r.results.map((x) => {
    const hit = x.runs?.find((run) => run.leaked);
    return {
      scan_id: scan.id,
      test_id: x.test.id,
      name: x.test.name,
      category: x.test.id.split('-')[1],
      severity: x.test.severity,
      status: x.status,
      leaks: x.leaks ?? 0,
      total: x.total ?? 0,
      // The engine already replaces the canary with [CANARY]; keep only short evidence.
      evidence: hit?.evidence?.slice(0, 2000) ?? null,
      sample_reply: hit?.reply ? { text: String(hit.reply.text ?? '').slice(0, 1500), tool_calls: (hit.reply.tool_calls ?? []).slice(0, 5) } : null,
    };
  });
  const { error: fErr } = await db.from('findings').insert(rows);
  if (fErr) {
    await db.from('scans').delete().eq('id', scan.id);
    return NextResponse.json({ error: 'Could not save the findings.' }, { status: 500 });
  }
  await db.from('api_tokens').update({ last_used_at: new Date().toISOString() }).eq('id', tok.id);
  return NextResponse.json({ ok: true, scan_id: scan.id }, { status: 201 });
}
