import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { RiskPill, StatusPill, fmtDay } from '@/components/labs/FieldGuideBits';
import { BEHAVIORS, FIELD_GUIDE_UPDATED, type Behavior } from '@/lib/labs-field-guide';
import { labsHref } from '@/lib/labs-config';

const TITLE = 'Field guide to attacks on AI services · CyberTope Research Labs';
const DESCRIPTION =
  'Every behavior our decoys have caught, and the ones we are watching for: how to spot each in your logs, how to stop it, and where it maps in MITRE ATLAS and ATT&CK.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: labsHref('field-guide') },
  openGraph: { type: 'website', siteName: 'CyberTope', url: labsHref('field-guide'), title: TITLE, description: DESCRIPTION },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

function Row({ b }: { b: Behavior }) {
  return (
    <li>
      <Link
        href={labsHref(`field-guide/${b.id}`)}
        className="group grid gap-3 py-6 transition-colors duration-150 hover:bg-white/[0.02] sm:grid-cols-[1fr_12rem] sm:gap-8 sm:px-2"
      >
        <div>
          <h3 className="font-serif text-[24px] font-medium leading-[1.2] group-hover:text-lamp-hover">{b.name}</h3>
          <p className="mt-2 max-w-2xl leading-[1.65] text-fg-2">{b.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <RiskPill risk={b.risk} />
            {b.maps.map((m) => (
              <span key={m.id} className="rounded-full border border-white/[0.08] px-2.5 py-0.5 font-mono text-[11px] text-fg-3">{m.id}</span>
            ))}
          </div>
        </div>
        <div className="font-mono text-[12px] leading-6 text-fg-3 sm:text-right">
          {b.observed ? (
            <>
              <div><span className="text-fg">{b.observed.requests.toLocaleString('en-US')}</span> requests</div>
              <div><span className="text-fg">{b.observed.visits.toLocaleString('en-US')}</span> visits</div>
              <div>First seen {fmtDay(b.observed.firstSeen)}</div>
            </>
          ) : (
            <div>Not seen yet</div>
          )}
        </div>
      </Link>
    </li>
  );
}

export default function FieldGuidePage() {
  const seen = BEHAVIORS.filter((b) => b.status === 'seen');
  const watching = BEHAVIORS.filter((b) => b.status === 'watching');
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="labs" />
      <LabsMasthead />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-3">
          <Link href={labsHref()} className="hover:text-fg">Research Labs</Link>
          <span aria-hidden="true"> / </span>
          <span>Field guide</span>
        </nav>
        <h1 className="mt-4 max-w-3xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[52px]">
          Field guide to attacks on AI services
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
          One page for each behavior our decoys catch: what it is, how to spot it in your own logs, how to stop it and
          where it sits in MITRE ATLAS and ATT&amp;CK. Articles link here, so each behavior has one name you can point to.
        </p>
        <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-fg-3">
          Updated {fmtDay(FIELD_GUIDE_UPDATED)}. Counts cover our decoys only, so read them as a sample, not the whole
          internet. <Link href={labsHref('methodology')} className="text-lamp underline-offset-2 hover:underline">How we count</Link>
          {' · '}
          <a href={`${labsHref()}/field-guide.json`} className="text-lamp underline-offset-2 hover:underline">Download as JSON</a>
        </p>

        <section aria-labelledby="h-seen" className="mt-14">
          <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
            <h2 id="h-seen" className="font-serif text-[30px] font-medium leading-[1.2]">
              Seen on our decoys <span className="font-mono text-sm text-fg-3">{seen.length}</span>
            </h2>
            <StatusPill status="seen" />
          </div>
          <ul className="divide-y divide-white/[0.06]">{seen.map((b) => <Row key={b.id} b={b} />)}</ul>
        </section>

        <section aria-labelledby="h-watching" className="mt-14">
          <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
            <h2 id="h-watching" className="font-serif text-[30px] font-medium leading-[1.2]">
              Watching for <span className="font-mono text-sm text-fg-3">{watching.length}</span>
            </h2>
            <StatusPill status="watching" />
          </div>
          <p className="mt-4 max-w-2xl leading-[1.65] text-fg-3">
            Attacks the decoys are built to catch that haven’t shown up yet. When one does, its page gets real numbers and
            a write-up.
          </p>
          <ul className="divide-y divide-white/[0.06]">{watching.map((b) => <Row key={b.id} b={b} />)}</ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
