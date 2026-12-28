import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { NOINDEX } from '@/lib/seo';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { CreateToken } from '@/components/dashboard/CreateToken';
import { ShareScan } from '@/components/dashboard/ShareScan';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Dashboard · CyberTope', robots: NOINDEX };

type Scan = { id: string; target_name: string; source: string; finished_at: string; held: number; failed: number; skipped: number; worst: string | null; library_version: string };

export default async function DashboardPage() {
  const store = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { get: (n) => store.get(n)?.value },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: projects } = await supabase.from('projects').select('id, name').order('created_at');
  const { data: scans } = await supabase
    .from('scans')
    .select('id, target_name, source, finished_at, held, failed, skipped, worst, library_version')
    .order('finished_at', { ascending: false })
    .limit(50);
  const list = (scans ?? []) as Scan[];

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <PentagonMark size={22} />
            <span className="text-[15px] font-medium">CyberTope</span>
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <span className="hidden text-fg-3 sm:inline">{user.email}</span>
            <form action="/api/auth/signout" method="post">
              <button className="text-fg-2 transition-colors duration-150 hover:text-fg">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="text-[28px] font-medium tracking-[-0.01em]">Your scans</h1>
        <p className="mt-2 text-fg-2">Scans you upload from the CLI, the Claude Code plugin or CI show up here.</p>

        <section className="mt-8 rounded-xl border border-white/[0.08] bg-ink-850 p-5">
          <h2 className="text-[15px] font-medium">Connect the CLI</h2>
          <p className="mt-1 text-sm text-fg-2">Create a token, then run scans with <code className="font-mono text-xs">--upload</code>. Only summaries and redacted evidence are sent.</p>
          <div className="mt-4"><CreateToken projectId={projects?.[0]?.id} /></div>
        </section>

        {list.length === 0 ? (
          <p className="mt-10 text-sm text-fg-3">No scans yet.</p>
        ) : (
          <div className="mt-10 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-850">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-left text-fg-3">
                  <th className="px-4 py-3 font-normal">Target</th>
                  <th className="px-4 py-3 font-normal">When</th>
                  <th className="px-4 py-3 font-normal">Result</th>
                  <th className="px-4 py-3 font-normal">Library</th>
                  <th className="px-4 py-3 font-normal"><span className="sr-only">Share</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {list.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">{s.target_name} <span className="ml-1 font-mono text-[11px] text-fg-3">{s.source}</span></td>
                    <td className="px-4 py-3 text-fg-2">{new Date(s.finished_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.failed ? <span className="text-fail">{s.failed} got through{s.worst ? ` · ${s.worst}` : ''}</span> : <span className="text-pass">{s.held} held</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-fg-3">{s.library_version}</td>
                    <td className="px-4 py-3 text-right"><ShareScan scanId={s.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
