import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { LABS_NAME, labsHref } from '@/lib/labs-config';
import { allArticles } from '@/lib/labs';
import { ATTACK_TYPES, STATS_REVALIDATE_SECONDS, formatShare, loadAttackStats, type AttackStats } from '@/lib/labs-stats';

// Public dashboard: what share of the decoys' captures falls into each attack type.
// Aggregates only. The numbers are at least 2 minutes old and cached for 5 minutes.

export const revalidate = 300;

const TITLE = 'Attack types dashboard · CyberTope Research Labs';
const DESCRIPTION =
  'Live breakdown of what CyberTope’s decoy network catches: the share of requests that hunt for secrets, probe WordPress, exploit routers, look for AI tool servers or try prompt injection.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: labsHref('dashboard') },
  openGraph: { type: 'website', siteName: 'CyberTope', locale: 'en_US', url: labsHref('dashboard'), title: TITLE, description: DESCRIPTION },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const DAY_Y = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const STAMP = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const n = (v: number) => v.toLocaleString('en-US');
const dayLabel = (d: string) => DAY.format(new Date(`${d}T12:00:00Z`));

function range(s: AttackStats) {
  const { firstAt, lastAt } = s.totals;
  if (!firstAt || !lastAt) return null;
  const a = new Date(firstAt);
  const b = new Date(lastAt);
  return a.getUTCFullYear() === b.getUTCFullYear() ? `${DAY.format(a)} to ${DAY_Y.format(b)}` : `${DAY_Y.format(a)} to ${DAY_Y.format(b)}`;
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-ink-850 px-5 py-4">
      <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-fg-3">{label}</div>
      <div className="mt-2 font-serif text-[34px] font-medium leading-none tabular-nums text-fg">{value}</div>
      {note && <div className="mt-2 text-[13px] leading-[1.5] text-fg-3">{note}</div>}
    </div>
  );
}

export default async function AttackDashboardPage() {
  const stats = await loadAttackStats();
  const article = allArticles().find((a) => !a.draft);

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="labs" />
      <LabsMasthead current="dashboard" />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <p className="font-mono text-xs text-fg-3">{LABS_NAME} · Live dashboard</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[52px]">
          What our decoys catch
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
          Every request that reaches our decoy AI services is sorted into one attack type. This page shows what share of
          all requests each type makes up, from our own captures.
        </p>

        {!stats || stats.totals.requests === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-white/[0.1] px-6 py-10 sm:px-8">
            <p className="font-serif text-[24px] leading-[1.3]">The numbers aren’t available right now.</p>
            <p className="mt-3 max-w-xl leading-[1.65] text-fg-2">
              The dashboard reads live from the decoy network and will show again shortly.
            </p>
          </div>
        ) : (
          <Dashboard stats={stats} />
        )}

        <section aria-labelledby="h-method" className="mt-20 grid gap-10 border-t border-white/[0.08] pt-10 md:grid-cols-[1fr_1fr]">
          <div>
            <h2 id="h-method" className="font-serif text-[26px] font-medium leading-[1.2]">How we count</h2>
            <ul className="mt-4 space-y-3 text-[15px] leading-[1.65] text-fg-2">
              <li>Each request gets exactly one type, so the shares add up to 100%. When a request fits more than one, the more specific type wins, with AI attacks checked first.</li>
              <li>A session is one visitor’s run of requests in a row. One scanner can send dozens of requests in a single session.</li>
              <li>Numbers are at least 2 minutes old and refresh every {Math.round(STATS_REVALIDATE_SECONDS / 60)} minutes. Our own test traffic is left out.</li>
              <li>We publish counts only: no addresses, networks, captured text or keys, and places only by country.</li>
            </ul>
            <Link href={labsHref('methodology')} className="mt-5 inline-block font-mono text-[13px] text-lamp underline-offset-2 hover:underline">
              How the decoys work →
            </Link>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-7">
            <h2 className="font-serif text-[24px] font-medium leading-[1.2]">The story behind the numbers</h2>
            <p className="mt-3 leading-[1.65] text-fg-2">
              Our articles look at single patterns in depth: who sent them, how they worked and how to stop them.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {article && (
                <Link href={labsHref(article.slug)} className="inline-flex h-11 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-colors duration-150 hover:bg-lamp-hover">
                  Read the latest article
                </Link>
              )}
              <Link href="/attacks" className="inline-flex h-11 items-center rounded-lg border border-white/[0.1] px-5 font-medium transition-colors duration-150 hover:bg-ink-800">
                Browse the attack library
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Dashboard({ stats }: { stats: AttackStats }) {
  const { totals, types, days } = stats;
  const top = types[0];
  const maxShare = Math.max(...types.map((t) => t.share), 1);
  const ai = types.filter((t) => t.id === 'prompt_injection' || t.id === 'ai_discovery');
  const aiShare = ai.reduce((s, t) => s + t.share, 0);
  const aiSessions = ai.reduce((s, t) => s + t.sessions, 0);
  const span = range(stats);
  const quietSince = totals.lastAt && Date.now() - new Date(totals.lastAt).getTime() > 12 * 3600 * 1000 ? totals.lastAt : null;

  return (
    <>
      <p className="mt-6 font-mono text-[12px] leading-6 text-fg-3">
        {span && <>Data from {span} · </>}Updated {STAMP.format(new Date(stats.generatedAt))} UTC
      </p>
      {quietSince && (
        <p className="mt-3 max-w-2xl rounded-lg border border-lamp/25 bg-lamp/[0.06] px-4 py-3 text-[14px] leading-[1.6] text-fg-2">
          No new captures since {STAMP.format(new Date(quietSince))} UTC. The numbers below update as soon as new ones arrive.
        </p>
      )}

      <section aria-label="Totals" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Requests caught" value={n(totals.requests)} />
        <Stat label="Sessions" value={n(totals.sessions)} note="Runs of requests from one visitor" />
        <Stat label="Countries" value={n(totals.countries)} />
        <Stat label="Biggest type" value={formatShare(top.share)} note={top.label} />
      </section>

      <section aria-labelledby="h-types" className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 id="h-types" className="font-serif text-[30px] font-medium leading-[1.2]">Share of requests by attack type</h2>
          <span className="font-mono text-[12px] text-fg-3">{n(totals.requests)} requests = 100%</span>
        </div>
        <ol className="divide-y divide-white/[0.06]">
          {types.map((t) => (
            <li key={t.id} className="group grid gap-3 py-5 sm:grid-cols-[17rem_1fr] sm:gap-8">
              <div>
                <div className="flex items-baseline justify-between gap-3 sm:block">
                  <h3 className="text-[17px] font-medium leading-[1.35] text-fg">{t.label}</h3>
                  <div className="font-mono text-[22px] tabular-nums text-fg sm:mt-1">{formatShare(t.share)}</div>
                </div>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-fg-3">{t.what}</p>
              </div>
              <div className="flex flex-col justify-center">
                <div
                  className="relative h-5 w-full rounded-[4px] bg-white/[0.04]"
                  role="img"
                  aria-label={`${t.label}: ${formatShare(t.share)} of requests, ${n(t.requests)} requests`}
                  title={`${t.label}: ${formatShare(t.share)} · ${n(t.requests)} requests · ${n(t.sessions)} sessions · ${n(t.countries)} countries`}
                >
                  {t.requests > 0 && (
                    <div
                      className="h-5 rounded-[4px] bg-lamp transition-colors duration-150 group-hover:bg-lamp-hover"
                      style={{ width: `${Math.max((t.share / maxShare) * 100, 0.8)}%` }}
                    />
                  )}
                </div>
                <div className="mt-2 font-mono text-[12px] text-fg-3">
                  {t.requests > 0
                    ? `${n(t.requests)} requests · ${n(t.sessions)} sessions · ${n(t.countries)} ${t.countries === 1 ? 'country' : 'countries'}`
                    : 'None caught yet'}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[13px] text-fg-3">Bars are scaled to the biggest type.</p>
      </section>

      <section aria-labelledby="h-ai" className="mt-12 rounded-2xl border border-lamp/25 bg-[linear-gradient(120deg,rgba(201,164,126,0.08),transparent_70%)] px-6 py-7 sm:px-8">
        <h2 id="h-ai" className="font-serif text-[26px] font-medium leading-[1.2]">AI-targeted traffic: {formatShare(aiShare)}</h2>
        <p className="mt-3 max-w-3xl leading-[1.65] text-fg-2">
          Most of what reaches an AI service is still ordinary internet scanning. The AI-specific part, people and agents
          looking for AI tool servers or trying prompt injection, came from {n(aiSessions)}{' '}
          {aiSessions === 1 ? 'session' : 'sessions'} so far.
          {ai.find((t) => t.id === 'prompt_injection')?.requests === 0 &&
            ' Nobody has tried prompt injection on the decoys yet; the first attempt will show here.'}
        </p>
      </section>

      {days.length > 1 && (
        <section aria-labelledby="h-days" className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08] pb-4">
            <h2 id="h-days" className="font-serif text-[30px] font-medium leading-[1.2]">Day by day</h2>
            <span className="font-mono text-[12px] text-fg-3">Share of each day’s requests, UTC days</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-[14px]">
              <thead>
                <tr className="font-mono text-[12px] text-fg-3">
                  <th scope="col" className="py-2 pr-4 font-normal">Attack type</th>
                  {days.map((d) => (
                    <th key={d.day} scope="col" className="px-3 py-2 text-right font-normal">
                      {dayLabel(d.day)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {ATTACK_TYPES.map((m) => (
                  <tr key={m.id}>
                    <th scope="row" className="py-2.5 pr-4 font-normal text-fg-2">{m.label}</th>
                    {days.map((d) => (
                      <td key={d.day} className="px-3 py-2.5 text-right font-mono tabular-nums text-fg">
                        {formatShare(d.shares[m.id])}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="py-2.5 pr-4 font-normal text-fg-3">Requests that day</th>
                  {days.map((d) => (
                    <td key={d.day} className="px-3 py-2.5 text-right font-mono tabular-nums text-fg-3">{n(d.requests)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
