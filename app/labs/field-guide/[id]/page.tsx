import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { RiskPill, StatusPill, fmtDay } from '@/components/labs/FieldGuideBits';
import { BEHAVIORS, findBehavior } from '@/lib/labs-field-guide';
import { findArticle } from '@/lib/labs';
import { labsHref, labsUrl } from '@/lib/labs-config';
import { SITE_URL } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return BEHAVIORS.map((b) => ({ id: b.id }));
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const b = findBehavior(params.id);
  if (!b) return {};
  const path = labsHref(`field-guide/${b.id}`);
  const title = `${b.name} · Field guide · CyberTope Research Labs`;
  return {
    title,
    description: b.summary,
    alternates: { canonical: path },
    openGraph: { type: 'article', siteName: 'CyberTope', url: path, title, description: b.summary },
    twitter: { card: 'summary_large_image', title, description: b.summary },
  };
}

export default function BehaviorPage({ params }: { params: { id: string } }) {
  const b = findBehavior(params.id);
  if (!b) notFound();
  const articles = b.articles.map(findArticle).filter((a): a is NonNullable<typeof a> => !!a && !a.draft);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: b.name,
    description: b.summary,
    url: labsUrl(`field-guide/${b.id}`),
    inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'CyberTope Research Labs field guide', url: labsUrl('field-guide') },
    publisher: { '@id': `${SITE_URL}/#org` },
  };

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader current="labs" />
      <LabsMasthead />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-3">
          <Link href={labsHref()} className="hover:text-fg">Research Labs</Link>
          <span aria-hidden="true"> / </span>
          <Link href={labsHref('field-guide')} className="hover:text-fg">Field guide</Link>
        </nav>

        <header className="mt-6 max-w-3xl">
          <div className="flex flex-wrap gap-2">
            <StatusPill status={b.status} />
            <RiskPill risk={b.risk} />
          </div>
          <h1 className="mt-5 font-serif text-[40px] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[52px] text-balance">{b.name}</h1>
          <p className="mt-5 text-lg leading-[1.65] text-fg-2">{b.summary}</p>
        </header>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="labs-prose max-w-3xl [&>h2:first-child]:mt-0">
            <h2 id="why">Why it matters</h2>
            <p>{b.why}</p>
            <h2 id="spot">How to spot it</h2>
            <ul>{b.spot.map((s) => <li key={s}>{s}</li>)}</ul>
            <h2 id="stop">How to stop it</h2>
            <ul>{b.stop.map((s) => <li key={s}>{s}</li>)}</ul>
            {b.library && (
              <>
                <h2 id="test">Test for it</h2>
                <p>
                  The CyberTope attack library has {b.library.label.toLowerCase()} that check how your agent behaves once
                  someone gets this far. <Link href="/attacks">Browse the attack library</Link>.
                </p>
              </>
            )}
            {articles.length > 0 && (
              <>
                <h2 id="research">Research on it</h2>
                <ul>
                  {articles.map((a) => (
                    <li key={a.slug}><Link href={labsHref(a.slug)}>{a.title}</Link></li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="space-y-8 text-sm">
            <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3">On our decoys</p>
              {b.observed ? (
                <dl className="mt-3 space-y-2 font-mono text-[13px]">
                  <div className="flex justify-between gap-4"><dt className="text-fg-3">Requests</dt><dd>{b.observed.requests.toLocaleString('en-US')}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-fg-3">Visits</dt><dd>{b.observed.visits.toLocaleString('en-US')}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-fg-3">First seen</dt><dd>{fmtDay(b.observed.firstSeen)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-fg-3">Last seen</dt><dd>{fmtDay(b.observed.lastSeen)}</dd></div>
                  <p className="pt-2 font-sans text-[12px] leading-5 text-fg-3">Data: {b.observed.window}.</p>
                </dl>
              ) : (
                <p className="mt-3 leading-6 text-fg-2">Not seen yet. The decoys are set up to catch it.</p>
              )}
            </div>
            <div className="rounded-xl border border-white/[0.08] p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3">Maps to</p>
              <ul className="mt-3 space-y-3">
                {b.maps.map((m) => (
                  <li key={m.id}>
                    <a href={m.url} rel="noopener" className="font-mono text-[13px] text-lamp underline-offset-2 hover:underline">{m.id}</a>
                    <div className="text-fg-2">{m.name}</div>
                    <div className="text-[12px] text-fg-3">{m.framework}</div>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        <p className="mt-16 max-w-3xl text-[14px] leading-[1.65] text-fg-3">
          Numbers come from CyberTope’s own decoys. We never publish addresses, keys or captured text.{' '}
          <Link href={labsHref('methodology')} className="text-lamp underline-offset-2 hover:underline">How we collect and count</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
