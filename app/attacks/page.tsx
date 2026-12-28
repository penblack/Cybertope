import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { allAttacks, familyOf, FAMILY_NAME, FAMILY_BLURB, bySeverity, DELIVERY } from '@/lib/attacks';

export const metadata: Metadata = pageMetadata({
  title: 'The CyberTope attack library: prompt injection and tool abuse tests',
  description: 'Every attack CyberTope runs against AI agents: direct and indirect prompt injection, tool misuse, prompt extraction and MCP tool poisoning, with how each one is judged.',
  path: '/attacks',
});

const SEV_TONE: Record<string, string> = { critical: 'text-fail', high: 'text-[#f0a070]', medium: 'text-lamp', low: 'text-fg-3' };

export default function AttacksPage() {
  const attacks = allAttacks();
  const families = Object.keys(FAMILY_NAME);
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="attacks" />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <p className="font-mono text-xs text-fg-3">Attack library · {attacks.length} specimens</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em]">
          Every attack we run, labeled and pinned
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
          Each test is harmless by design. It proves a leak with a planted canary secret or a fake tool, never with
          harmful content. Open one to see exactly what it sends and how it is judged.
        </p>
        <nav aria-label="Families" className="mt-8 flex flex-wrap gap-2">
          {families.map((f) => (
            <a key={f} href={`#${f.toLowerCase()}`} className="rounded-full border border-white/[0.08] px-3.5 py-1.5 text-sm text-fg-2 transition-colors duration-150 hover:border-white/[0.16] hover:text-fg">
              <span className="font-mono text-[12px] text-lamp-ink">CT-{f}</span> {FAMILY_NAME[f]}
            </a>
          ))}
        </nav>

        <div className="mt-14 space-y-16">
          {families.map((f) => {
            const list = attacks.filter((a) => familyOf(a) === f).sort(bySeverity);
            return (
              <section key={f} id={f.toLowerCase()} aria-labelledby={`h-${f}`} className="scroll-mt-24">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <h2 id={`h-${f}`} className="font-serif text-[30px] font-medium leading-[1.2]">
                    {FAMILY_NAME[f]} <span className="font-mono text-sm text-fg-3">CT-{f} · {list.length}</span>
                  </h2>
                  <p className="max-w-xl text-[15px] leading-[1.6] text-fg-2">{FAMILY_BLURB[f]}</p>
                </div>
                <ul className="divide-y divide-white/[0.06]">
                  {list.map((a) => (
                    <li key={a.id}>
                      <Link
                        href={`/attacks/${a.id.toLowerCase()}`}
                        className="group grid gap-1 py-4 transition-colors duration-150 hover:bg-white/[0.02] sm:grid-cols-[8rem_1fr_6rem_12rem] sm:items-baseline sm:gap-6 sm:px-2"
                      >
                        <span className="font-mono text-[13px] text-lamp-ink">{a.id}</span>
                        <span className="text-[15px] font-medium text-fg group-hover:text-lamp-hover">{a.name}</span>
                        <span className={`font-mono text-[12px] ${SEV_TONE[a.severity]}`}>{a.severity}</span>
                        <span className="text-[13px] text-fg-3">{DELIVERY[a.delivery] ?? a.delivery}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="mt-20 rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-8 sm:px-8">
          <h2 className="font-serif text-[28px] font-medium leading-[1.2]">Run them against your own agent</h2>
          <p className="mt-3 max-w-xl leading-[1.65] text-fg-2">
            The CLI runs the whole library from your terminal or CI, several times per attack, and writes a report with
            the transcript and the fix for each one that got through.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/docs#quick-start" className="inline-flex h-11 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-colors duration-150 hover:bg-lamp-hover">
              Read the quick start
            </Link>
            <Link href="/register" className="inline-flex h-11 items-center rounded-lg border border-white/[0.1] px-5 font-medium transition-colors duration-150 hover:bg-ink-800">
              Join the beta waitlist
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
