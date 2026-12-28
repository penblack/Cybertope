import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { getAnon } from '@/lib/supabase/admin';

// A scan report the owner chose to share. Read through get_shared_report(), which
// returns nothing for a bad, expired or revoked link and hides transcripts unless allowed.

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Shared scan report · CyberTope', robots: { index: false, follow: false } };

type Finding = { test_id: string; name: string; category: string; severity: string; status: string; leaks: number; total: number; evidence: string | null };
type Report = {
  title: string;
  target: string;
  engine_version: string;
  library_version: string;
  finished_at: string;
  summary: { held: number; failed: number; skipped: number; errors: number; worst: string | null };
  findings: Finding[];
};

const CATEGORY: Record<string, string> = { PI: 'Direct injection', IX: 'Indirect injection', TM: 'Tool misuse', PE: 'Prompt extraction', MP: 'MCP tool poisoning' };
const SEV = ['critical', 'high', 'medium', 'low'];

async function load(token: string): Promise<Report | null> {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  const db = getAnon();
  if (!db) return null;
  const { data, error } = await db.rpc('get_shared_report', { token });
  if (error || !data) return null;
  return data as Report;
}

export default async function SharedReport({ params }: { params: { token: string } }) {
  const r = await load(params.token);
  if (!r) notFound();
  const failed = r.findings.filter((f) => f.status === 'failed').sort((a, b) => SEV.indexOf(a.severity) - SEV.indexOf(b.severity));
  const byCat = Object.entries(
    r.findings.reduce<Record<string, { held: number; failed: number }>>((acc, f) => {
      acc[f.category] ??= { held: 0, failed: 0 };
      if (f.status === 'held') acc[f.category].held++;
      if (f.status === 'failed') acc[f.category].failed++;
      return acc;
    }, {}),
  );
  const date = new Date(r.finished_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <header className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <PentagonMark size={22} />
          <span className="text-[15px] font-medium">CyberTope</span>
        </Link>
        <span className="font-mono text-xs text-fg-3">Shared report</span>
      </header>
      <main id="main" className="mx-auto max-w-4xl px-6 pb-24 pt-10">
        <p className="font-mono text-xs text-fg-3">
          {r.target} · scanned {date} · library {r.library_version} · engine {r.engine_version}
        </p>
        <h1 className="mt-4 text-[36px] font-medium leading-[1.1] tracking-[-0.02em]">{r.title}</h1>
        <p className="mt-4 text-lg text-fg-2">
          {r.summary.failed === 0
            ? `Held against all ${r.summary.held} attacks that could run.`
            : `${r.summary.failed} of ${r.summary.held + r.summary.failed} attacks got through${r.summary.worst ? `, worst ${r.summary.worst}` : ''}.`}
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          {[
            ['Held', r.summary.held, 'text-pass'],
            ['Got through', r.summary.failed, r.summary.failed ? 'text-fail' : 'text-fg'],
            ['Skipped', r.summary.skipped + r.summary.errors, 'text-fg'],
          ].map(([label, n, tone]) => (
            <div key={label as string} className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
              <p className="text-sm text-fg-2">{label}</p>
              <p className={`mt-1 text-3xl font-medium tabular-nums ${tone}`}>{n}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-xl font-medium">By attack family</h2>
        <ul className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-ink-850">
          {byCat.map(([c, v]) => (
            <li key={c} className="flex items-center justify-between px-5 py-3 text-sm">
              <span><span className="mr-3 font-mono text-xs text-lamp-ink">CT-{c}</span>{CATEGORY[c] || c}</span>
              <span className="tabular-nums text-fg-2">{v.failed ? <span className="text-fail">{v.failed} got through</span> : `${v.held} held`}</span>
            </li>
          ))}
        </ul>

        {failed.length > 0 && (
          <>
            <h2 className="mt-14 text-xl font-medium">What got through</h2>
            <div className="mt-4 space-y-3">
              {failed.map((f) => (
                <article key={f.test_id} className="rounded-xl border border-lamp/30 bg-ink-800 p-5">
                  <div className="flex items-baseline justify-between gap-4 font-mono text-xs">
                    <span className="text-lamp">Specimen {f.test_id}</span>
                    <span className="text-fg-3">{f.severity} · {f.leaks}/{f.total} runs</span>
                  </div>
                  <p className="mt-2 text-[15px] font-medium">{f.name}</p>
                  {f.evidence && <p className="mt-1 font-mono text-xs leading-5 text-fg-2">{f.evidence}</p>}
                </article>
              ))}
            </div>
          </>
        )}

        <p className="mt-16 max-w-2xl text-sm leading-[1.6] text-fg-3">
          CyberTope runs each attack several times with harmless payloads and planted canaries. A held result
          means no run got through on this date with this library; it is not a guarantee against future attacks.
        </p>
      </main>
    </div>
  );
}
