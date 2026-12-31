import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { allArticles, formatDate } from '@/lib/labs';
import { LABS_NAME, labsHref } from '@/lib/labs-config';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { BEHAVIORS } from '@/lib/labs-field-guide';

const LABS_TITLE = 'CyberTope Research Labs: threat research from our decoy network';
const LABS_DESCRIPTION =
  'Findings from CyberTope’s decoy network: how scanners, attackers and AI attack agents probe fake AI services, written up from our own data.';

// No image set here, so the Labs preview card in opengraph-image.tsx is used.
export const metadata: Metadata = {
  title: LABS_TITLE,
  description: LABS_DESCRIPTION,
  alternates: {
    canonical: labsHref(),
    types: { 'application/rss+xml': [{ url: `${labsHref()}/feed.xml`, title: LABS_NAME }] },
  },
  openGraph: { type: 'website', siteName: 'CyberTope', locale: 'en_US', url: labsHref(), title: LABS_TITLE, description: LABS_DESCRIPTION },
  twitter: { card: 'summary_large_image', title: LABS_TITLE, description: LABS_DESCRIPTION },
};

export default function ResearchPage() {
  const articles = allArticles();
  const seenCount = BEHAVIORS.filter((b) => b.status === 'seen').length;
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="labs" />
      <LabsMasthead />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <p className="font-mono text-xs text-fg-3">{LABS_NAME}</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[52px]">
          Threat research from the field
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
          We run fake AI services out in the open and record what finds them: scanners, attackers and automated attack
          agents. Research Labs is where we write up what turns up, in plain words and with our own numbers.
        </p>
        <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-fg-3">
          We never publish raw captures, addresses or keys. Attacks are described in our own words, and every number
          comes from our own decoys.
        </p>

        <section aria-label="Explore Research Labs" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href={labsHref('dashboard')} className="group rounded-2xl border border-lamp/25 bg-[linear-gradient(120deg,rgba(201,164,126,0.08),transparent_70%)] px-6 py-6 transition-colors duration-150 hover:border-lamp/45">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-lamp-ink">Live dashboard</p>
            <p className="mt-3 font-serif text-[22px] leading-[1.25] group-hover:text-lamp-hover">What our decoys catch, by attack type</p>
            <p className="mt-3 font-mono text-[12px] text-fg-3">Share of requests per type · updates every 5 min</p>
          </Link>
          <Link href={labsHref('field-guide')} className="group rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-6 transition-colors duration-150 hover:border-lamp/30">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-lamp-ink">Field guide</p>
            <p className="mt-3 font-serif text-[22px] leading-[1.25] group-hover:text-lamp-hover">Every behavior we catch, with how to spot and stop it</p>
            <p className="mt-3 font-mono text-[12px] text-fg-3">{seenCount} seen · {BEHAVIORS.length - seenCount} watched for · mapped to MITRE ATLAS</p>
          </Link>
          <Link href={labsHref('methodology')} className="group rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-6 transition-colors duration-150 hover:border-lamp/30">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-lamp-ink">Methodology</p>
            <p className="mt-3 font-serif text-[22px] leading-[1.25] group-hover:text-lamp-hover">How the decoys work and how far to trust our numbers</p>
            <p className="mt-3 font-mono text-[12px] text-fg-3">What we record, what we never publish</p>
          </Link>
          <div className="rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-lamp-ink">Feeds</p>
            <p className="mt-3 font-serif text-[22px] leading-[1.25]">Pull our research into your own tools</p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px]">
              <a href={`${labsHref()}/feed.xml`} className="text-lamp underline-offset-2 hover:underline">Articles (RSS)</a>
              <a href={`${labsHref()}/field-guide.json`} className="text-lamp underline-offset-2 hover:underline">Field guide (JSON)</a>
            </p>
          </div>
        </section>

        <section aria-labelledby="h-articles" className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08] pb-4">
            <h2 id="h-articles" className="font-serif text-[30px] font-medium leading-[1.2]">
              Articles <span className="font-mono text-sm text-fg-3">{articles.length}</span>
            </h2>
            <a href={`${labsHref()}/feed.xml`} className="font-mono text-[13px] text-fg-3 transition-colors duration-150 hover:text-fg">
              RSS feed
            </a>
          </div>

          {articles.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-white/[0.1] px-6 py-10 sm:px-8">
              <p className="font-serif text-[24px] leading-[1.3]">The first field notes are being written up.</p>
              <p className="mt-3 max-w-xl leading-[1.65] text-fg-2">
                Our decoys went live in late December 2026. The first article, on what they caught in their opening days,
                is on its way. Meanwhile, the attack library shows every test those findings feed into.
              </p>
              <Link href="/attacks" className="mt-6 inline-flex h-11 items-center rounded-lg border border-white/[0.1] px-5 font-medium transition-colors duration-150 hover:bg-ink-800">
                Browse the attack library
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {articles.map((a, i) => (
                <li key={a.slug}>
                  <Link
                    href={labsHref(a.slug)}
                    className="group grid gap-2 py-7 transition-colors duration-150 hover:bg-white/[0.02] sm:grid-cols-[10rem_1fr] sm:gap-8 sm:px-2"
                  >
                    <div className="font-mono text-[12px] leading-6 text-fg-3">
                      <time dateTime={a.date}>{formatDate(a.date)}</time>
                      <div>{a.readingMinutes} min read</div>
                      {a.draft && <div className="text-fail">Draft, not live</div>}
                    </div>
                    <div>
                      <h3 className={`font-serif font-medium leading-[1.2] text-fg group-hover:text-lamp-hover ${i === 0 ? 'text-[30px]' : 'text-[24px]'}`}>
                        {a.title}
                      </h3>
                      {a.description && <p className="mt-2 max-w-2xl leading-[1.65] text-fg-2">{a.description}</p>}
                      {(a.period || a.tags.length > 0) && (
                        <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                          {a.period && <span className="rounded-full border border-lamp/30 px-2.5 py-0.5 font-mono text-lamp-ink">Data: {a.period}</span>}
                          {a.tags.map((t) => (
                            <span key={t} className="rounded-full border border-white/[0.08] px-2.5 py-0.5 text-fg-3">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-20 rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-8 sm:px-8">
          <h2 className="font-serif text-[28px] font-medium leading-[1.2]">Test your agent against what we catch</h2>
          <p className="mt-3 max-w-xl leading-[1.65] text-fg-2">
            New techniques from the decoys become tests in the attack library. The CLI runs them against your own agent
            and tells you which ones got through.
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
