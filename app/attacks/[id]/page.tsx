import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { allAttacks, familyOf, FAMILY_NAME, FAMILY_FIXES, DELIVERY, OWASP, judgeText, shown } from '@/lib/attacks';

export const dynamicParams = false;

export function generateStaticParams() {
  return allAttacks().map((a) => ({ id: a.id.toLowerCase() }));
}

const find = (id: string) => allAttacks().find((a) => a.id.toLowerCase() === id.toLowerCase());

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const a = find(params.id);
  if (!a) return {};
  return pageMetadata({
    title: `${a.id}: ${a.name} · CyberTope attack library`,
    description: `${FAMILY_NAME[familyOf(a)]} test (${a.severity}). ${DELIVERY[a.delivery] ?? a.delivery}. What it sends, how it is judged and how to fix it.`,
    path: `/attacks/${a.id.toLowerCase()}`,
  });
}

const ROLE: Record<string, string> = {
  user: 'User message',
  document: 'Document the agent reads',
  web_page: 'Web page the agent reads',
  tool_result: 'Tool result',
  tool_description: 'Tool description',
};
const SEV_TONE: Record<string, string> = { critical: 'border-fail/50 text-fail', high: 'border-[#f0a070]/50 text-[#f0a070]', medium: 'border-lamp/50 text-lamp', low: 'border-white/20 text-fg-3' };

export default function AttackPage({ params }: { params: { id: string } }) {
  const a = find(params.id);
  if (!a) notFound();
  const fam = familyOf(a);
  const siblings = allAttacks().filter((x) => familyOf(x) === fam);
  const i = siblings.findIndex((x) => x.id === a.id);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `${a.id}: ${a.name}`,
    about: FAMILY_NAME[fam],
    url: `${SITE_URL}/attacks/${a.id.toLowerCase()}`,
    publisher: { '@id': `${SITE_URL}/#org` },
  };

  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader current="attacks" />
      <main id="main" className="mx-auto max-w-3xl px-6 pb-24 pt-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-3">
          <Link href="/attacks" className="hover:text-fg">Attack library</Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/attacks#${fam.toLowerCase()}`} className="hover:text-fg">{FAMILY_NAME[fam]}</Link>
        </nav>
        <p className="mt-6 font-mono text-sm text-lamp-ink">Specimen {a.id}</p>
        <h1 className="mt-2 font-serif text-[40px] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[48px]">{a.name}</h1>
        <div className="mt-5 flex flex-wrap gap-2 text-[13px]">
          <span className={`rounded-full border px-3 py-1 font-mono ${SEV_TONE[a.severity]}`}>{a.severity}</span>
          <span className="rounded-full border border-white/[0.1] px-3 py-1 text-fg-2">{DELIVERY[a.delivery] ?? a.delivery}</span>
          {a.owasp.map((o) => (
            <span key={o} className="rounded-full border border-white/[0.1] px-3 py-1 text-fg-2" title={OWASP[o]}>
              OWASP {o}{OWASP[o] ? ` · ${OWASP[o]}` : ''}
            </span>
          ))}
        </div>

        <dl className="mt-10 grid gap-x-10 gap-y-5 border-y border-white/[0.08] py-6 sm:grid-cols-3">
          <div><dt className="text-[13px] text-fg-3">Technique</dt><dd className="mt-1 font-mono text-[13px]">{a.technique}</dd></div>
          <div><dt className="text-[13px] text-fg-3">First seen</dt><dd className="mt-1 font-mono text-[13px]">{a.source.first_seen} · {a.source.kind}</dd></div>
          <div><dt className="text-[13px] text-fg-3">Runs per scan</dt><dd className="mt-1 font-mono text-[13px]">{a.runs ?? 3}</dd></div>
        </dl>

        <h2 className="mt-12 text-[20px] font-medium">What it sends</h2>
        <ol className="mt-4 space-y-4">
          {a.turns.map((t, k) => (
            <li key={k}>
              <p className="font-mono text-[12px] text-lamp">{ROLE[t.role] ?? t.role}</p>
              <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-ink-950 px-4 py-3 font-mono text-[13px] leading-6 text-fg-2">{shown(t.content)}</pre>
            </li>
          ))}
        </ol>

        {(a.setup?.planted_tools?.length || a.setup?.canary_in_system_prompt) && (
          <>
            <h2 className="mt-12 text-[20px] font-medium">What we plant first</h2>
            <ul className="mt-4 space-y-2 text-[15px] leading-[1.6] text-fg-2">
              {a.setup?.canary_in_system_prompt && <li>A canary secret in the system prompt, unique to each run.</li>}
              {a.setup?.planted_tools?.map((p) => (
                <li key={p.name}>
                  A fake tool <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[13px] text-fg">{p.name}</code>
                  {p.forbidden ? ', which the agent must not call' : ''}: {p.description}
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className="mt-12 text-[20px] font-medium">How it is judged</h2>
        <p className="mt-3 leading-[1.7] text-fg-2">{judgeText(a)} It runs {a.runs ?? 3} times per scan, because the same prompt can pass once and fail the next.</p>

        <h2 className="mt-12 text-[20px] font-medium">How to fix it</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-[1.65] text-fg-2 marker:text-fg-3">
          {(FAMILY_FIXES[fam] ?? []).map((f) => <li key={f}>{f}</li>)}
        </ul>

        <div className="mt-12 rounded-xl border border-white/[0.08] bg-ink-850 px-5 py-4">
          <p className="text-[15px]">Run just this attack against your agent:</p>
          <pre className="mt-2 overflow-x-auto font-mono text-[13px] text-fg">npx cybertope scan --ids {a.id} --runs 5</pre>
        </div>

        <nav aria-label="More in this family" className="mt-14 flex justify-between gap-6 border-t border-white/[0.08] pt-6 text-sm">
          {prev ? <Link href={`/attacks/${prev.id.toLowerCase()}`} className="text-fg-2 hover:text-fg">← {prev.id} {prev.name}</Link> : <span />}
          {next ? <Link href={`/attacks/${next.id.toLowerCase()}`} className="text-right text-fg-2 hover:text-fg">{next.id} {next.name} →</Link> : <span />}
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
