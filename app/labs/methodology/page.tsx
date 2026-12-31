import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { LabsMasthead } from '@/components/labs/LabsMasthead';
import { labsHref } from '@/lib/labs-config';

const TITLE = 'How we collect and count · CyberTope Research Labs';
const DESCRIPTION =
  'How CyberTope’s decoys work, what they record, what we never publish, how we sort traffic into behaviors and what our numbers can and can’t tell you.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: labsHref('methodology') },
  openGraph: { type: 'website', siteName: 'CyberTope', url: labsHref('methodology'), title: TITLE, description: DESCRIPTION },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const SECTIONS = [
  { id: 'decoys', title: 'What the decoys are' },
  { id: 'record', title: 'What they record' },
  { id: 'never', title: 'What we never publish' },
  { id: 'sort', title: 'How we sort the traffic' },
  { id: 'limits', title: 'What our numbers can’t tell you' },
  { id: 'ethics', title: 'What we don’t do' },
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="labs" />
      <LabsMasthead />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-3">
          <Link href={labsHref()} className="hover:text-fg">Research Labs</Link>
          <span aria-hidden="true"> / </span>
          <span>Methodology</span>
        </nav>
        <h1 className="mt-4 max-w-3xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[52px]">
          How we collect and count
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
          Every number in Research Labs comes from our own decoys. This page says how they work, what we keep, what we
          leave out and how far you can lean on what we report.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_14rem]">
          <article className="labs-prose max-w-3xl [&>h2:first-child]:mt-0">
            <h2 id="decoys">What the decoys are</h2>
            <p>
              Our decoys are small servers on the open internet that look like AI services: a web front page, a chat that
              answers, and the addresses where an MCP tool server usually lives. They hold no real data and no real tools.
              Nobody is told where they are, so anything that reaches them found them on its own.
            </p>
            <p>
              The network is small on purpose while it is in beta: two decoys in two regions, in separate locked-down
              networks, run by us. The decoys only answer. They never reach out to anyone.
            </p>

            <h2 id="record">What they record</h2>
            <ul>
              <li><strong>Each request:</strong> the time, the method, the address asked for and the request headers.</li>
              <li><strong>Where it came from, broadly:</strong> the country and the network owner, looked up at capture time.</li>
              <li><strong>Visits:</strong> requests from one visitor close together are grouped, with their order and the gaps between them.</li>
              <li><strong>What they tried:</strong> chat messages and MCP tool calls, if a visitor gets that far.</li>
            </ul>
            <p>
              We keep a one-way fingerprint of each address so we can group visits, not the address itself. Keys,
              passwords and tokens in a request are blanked out before anything is stored.
            </p>

            <h2 id="never">What we never publish</h2>
            <ul>
              <li>Addresses of visitors, or of the decoys.</li>
              <li>The names of networks or companies that traffic came from, in articles that could single someone out.</li>
              <li>Keys, passwords, tokens or anything that looks like one.</li>
              <li>Captured messages word for word. We describe attacks in our own words and quote no more than a few words.</li>
              <li>Working exploits or malware. We describe what happened and how to stop it, never how to repeat it.</li>
            </ul>
            <p>
              Public pages, the <Link href={labsHref('field-guide')}>field guide</Link> and its JSON feed show aggregates only: counts,
              dates and countries.
            </p>

            <h2 id="sort">How we sort the traffic</h2>
            <p>
              Each request is matched to a behavior in the field guide by what it asked for: an MCP address, a secrets file,
              a WordPress page and so on. Requests that match nothing are counted as general scanning. Visits that follow the
              same steps are grouped, which is how a scripted sweep shows up as one pattern rather than scattered hits.
            </p>
            <p>
              We also flag requests whose timing and headers look more like an AI agent than a fixed script. That flag is
              still too generous, so we don’t report agent traffic on its strength alone. A behavior is called agent-driven
              only when the steps themselves show it choosing what to do next.
            </p>

            <h2 id="limits">What our numbers can’t tell you</h2>
            <ul>
              <li><strong>A sample, not the internet.</strong> Two decoys see a sliver of what is out there. Read our counts as signs of what exists, not how common it is everywhere.</li>
              <li><strong>Attempts, not successes.</strong> A request for a secrets file is an attempt. The decoys have nothing to steal.</li>
              <li><strong>Uneven decoys.</strong> One decoy can draw most of the traffic in a given week. We say so when it skews a finding.</li>
              <li><strong>Gaps.</strong> If a decoy stops reporting, that stretch is missing, not quiet. Every article and field guide entry names the window its numbers cover.</li>
            </ul>

            <h2 id="ethics">What we don’t do</h2>
            <p>
              We don’t scan, probe or attack anyone’s systems for this research. We don’t try to identify the people behind
              the traffic. When we find a pattern worth sharing, we write up how defenders can spot and stop it, and turn it
              into a test in the <Link href="/attacks">attack library</Link> so builders can check their own agents.
            </p>
          </article>

          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-8 border-l border-white/[0.08] pl-4 text-sm">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3">On this page</p>
              <ul className="mt-3 space-y-2">
                {SECTIONS.map((s) => (
                  <li key={s.id}><a href={`#${s.id}`} className="text-fg-2 transition-colors duration-150 hover:text-fg">{s.title}</a></li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
