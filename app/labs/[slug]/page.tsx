import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SITE_URL, SITE_NAME, NOINDEX, ORG_JSONLD, jsonLdString } from '@/lib/seo';
import { LABS_NAME, labsHref, labsUrl } from '@/lib/labs-config';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { allArticles, findArticle, formatDate } from '@/lib/labs';
import { findBehavior, RISK_LABEL } from '@/lib/labs-field-guide';

export const dynamicParams = false;

export function generateStaticParams() {
  return allArticles().map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = findArticle(params.slug);
  if (!a) return {};
  const path = labsHref(a.slug);
  // The link-preview image comes from opengraph-image.tsx next to this page.
  return {
    title: `${a.title} · ${LABS_NAME}`,
    description: a.description,
    alternates: {
      canonical: path,
      types: { 'application/rss+xml': [{ url: `${labsHref()}/feed.xml`, title: LABS_NAME }] },
    },
    robots: a.draft ? NOINDEX : undefined,
    authors: [{ name: a.author }],
    openGraph: {
      type: 'article',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: a.title,
      description: a.description,
      publishedTime: a.date,
      modifiedTime: a.updated ?? a.date,
      tags: a.tags,
    },
    twitter: { card: 'summary_large_image', title: a.title, description: a.description },
  };
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const a = findArticle(params.slug);
  if (!a) notFound();
  const all = allArticles();
  const i = all.findIndex((x) => x.slug === a.slug);
  const newer = all[i - 1];
  const older = all[i + 1];
  const toc = a.headings.filter((h) => h.level === 2);
  const behaviors = a.techniques.map((id) => {
    const b = findBehavior(id);
    if (!b) throw new Error(`content/labs/${a.slug}.md: unknown technique "${id}", see lib/labs-field-guide.ts`);
    return b;
  });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ORG_JSONLD,
      {
        '@type': 'Article',
        headline: a.title,
        description: a.description,
        datePublished: a.date,
        dateModified: a.updated ?? a.date,
        author: { '@type': 'Organization', name: a.author, url: labsUrl() },
        publisher: { '@id': `${SITE_URL}/#org` },
        mainEntityOfPage: labsUrl(a.slug),
        image: `${labsUrl(a.slug)}/opengraph-image`,
        keywords: a.tags.join(', '),
        isPartOf: { '@type': 'Blog', name: LABS_NAME, url: labsUrl() },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: LABS_NAME, item: labsUrl() },
          { '@type': 'ListItem', position: 3, name: a.title, item: labsUrl(a.slug) },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <SiteHeader current="labs" />
      <LabsMasthead />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-3">
          <Link href={labsHref()} className="hover:text-fg">Research Labs</Link>
          <span aria-hidden="true"> / </span>
          <span>{a.tags[0] ?? 'Field notes'}</span>
        </nav>

        {a.draft && (
          <p className="mt-6 rounded-lg border border-fail/40 bg-fail/[0.06] px-4 py-3 text-sm text-fail">
            Draft. This article only shows on preview builds and is not on the live site.
          </p>
        )}

        <header className="mt-6 max-w-3xl">
          <h1 className="font-serif text-[40px] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[52px] text-balance">{a.title}</h1>
          {a.description && <p className="mt-5 text-lg leading-[1.65] text-fg-2">{a.description}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[12px] text-fg-3">
            <span>{a.author}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={a.date}>{formatDate(a.date)}</time>
            {a.updated && (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated <time dateTime={a.updated}>{formatDate(a.updated)}</time></span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{a.readingMinutes} min read</span>
            {a.series && <span className="rounded-full border border-white/[0.1] px-2.5 py-0.5 text-fg-2">{a.series}</span>}
            {a.period && <span className="rounded-full border border-lamp/30 px-2.5 py-0.5 text-lamp-ink">Data: {a.period}</span>}
          </div>
        </header>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_14rem]">
          <article className="labs-prose max-w-3xl" dangerouslySetInnerHTML={{ __html: a.html }} />
          {toc.length > 1 && (
            <aside className="hidden lg:block">
              <nav aria-label="On this page" className="sticky top-8 border-l border-white/[0.08] pl-4 text-sm">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3">On this page</p>
                <ul className="mt-3 space-y-2">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-fg-2 transition-colors duration-150 hover:text-fg">{h.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          )}
        </div>

        {a.tags.length > 0 && (
          <div className="mt-12 flex max-w-3xl flex-wrap gap-2 text-[12px]">
            {a.tags.map((t) => (
              <span key={t} className="rounded-full border border-white/[0.08] px-2.5 py-0.5 text-fg-3">{t}</span>
            ))}
          </div>
        )}

        {behaviors.length > 0 && (
          <section aria-labelledby="h-behaviors" className="mt-12 max-w-3xl rounded-2xl border border-white/[0.08] px-6 py-6 sm:px-8">
            <h2 id="h-behaviors" className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3">Behaviors in this article</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {behaviors.map((b) => (
                <li key={b.id}>
                  <Link href={labsHref(`field-guide/${b.id}`)} className="group block">
                    <span className="font-serif text-[19px] leading-[1.3] group-hover:text-lamp-hover">{b.name}</span>
                    <span className="block font-mono text-[12px] text-fg-3">{RISK_LABEL[b.risk]} · {b.maps.map((m) => m.id).join(', ')}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={labsHref('field-guide')} className="mt-5 inline-block font-mono text-[12px] text-lamp underline-offset-2 hover:underline">
              Open the field guide
            </Link>
          </section>
        )}

        {(newer || older) && (
          <nav aria-label="More articles" className="mt-12 grid max-w-3xl gap-4 border-t border-white/[0.08] pt-8 sm:grid-cols-2">
            {older ? (
              <Link href={labsHref(older.slug)} className="group">
                <span className="font-mono text-[12px] text-fg-3">Older</span>
                <span className="mt-1 block font-serif text-[20px] leading-[1.3] group-hover:text-lamp-hover">{older.title}</span>
              </Link>
            ) : <span />}
            {newer && (
              <Link href={labsHref(newer.slug)} className="group sm:text-right">
                <span className="font-mono text-[12px] text-fg-3">Newer</span>
                <span className="mt-1 block font-serif text-[20px] leading-[1.3] group-hover:text-lamp-hover">{newer.title}</span>
              </Link>
            )}
          </nav>
        )}

        <div className="mt-16 max-w-3xl rounded-2xl border border-white/[0.08] bg-ink-850 px-6 py-8 sm:px-8">
          <h2 className="font-serif text-[26px] font-medium leading-[1.2]">Is your agent ready for these?</h2>
          <p className="mt-3 max-w-xl leading-[1.65] text-fg-2">
            What the decoys catch becomes tests in the attack library. Run them against your own agent from your terminal or CI.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/attacks" className="inline-flex h-11 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-colors duration-150 hover:bg-lamp-hover">
              Browse the attack library
            </Link>
            <Link href={labsHref()} className="inline-flex h-11 items-center rounded-lg border border-white/[0.1] px-5 font-medium transition-colors duration-150 hover:bg-ink-800">
              More from Research Labs
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
