import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';

export const metadata: Metadata = pageMetadata({
  title: 'About CyberTope: testing AI agents with attacks caught in the wild',
  description: 'Why CyberTope tests AI agents with attacks caught in the wild, and the rules it follows.',
  path: '/about',
});

const principles = [
  ['Attacks from the field, not a fixed list', 'Our decoys catch what attackers and AI attack agents actually try. New techniques become tests, so your agent faces this month’s attacks, not last year’s.'],
  ['A yes or no, never a vague score', 'Each attack either got through or it didn’t, with the transcript and the tool call that prove it.'],
  ['Harmless by design', 'Tests prove a leak with planted canaries and fake tools. No harmful content, no real data, no real side effects.'],
  ['Your keys and your data stay with you', 'Scans run on your machine or in your CI with your own model keys. Nothing is uploaded unless you choose to share a report.'],
  ['Only test what you run', 'The scanner is for your own agents. Hosted scans will check that you control the agent before they start.'],
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="about" />
      <main id="main" className="mx-auto max-w-6xl px-6 pb-24 pt-14">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-fg-3">About CyberTope</p>
          <h1 className="mt-5 font-serif text-[44px] font-medium leading-[1.04] tracking-[-0.015em] sm:text-[56px]">
            We set traps so your agent doesn’t walk into one
          </h1>
          <p className="mt-6 text-lg leading-[1.65] text-fg-2">
            AI agents now read email, open tickets, browse the web and call tools that send money or delete files.
            Every one of those inputs is a place where a stranger can slip in instructions. CyberTope tests your agent
            against those attacks before your users meet them.
          </p>
          <p className="mt-5 text-lg leading-[1.65] text-fg-2">
            Most scanners ship a list of attacks that ages from the day it’s written. Ours grows from decoys: fake AI
            services left out in the field, where attackers and automated attack agents find them on their own. What
            they try is recorded, labeled like a specimen, made harmless and added to the library.
          </p>
        </div>

        <section className="mt-20 grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-serif text-[32px] font-medium leading-[1.15]">How we work</h2>
          <dl className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-ink-850">
            {principles.map(([t, d]) => (
              <div key={t} className="px-5 py-5">
                <dt className="text-[15px] font-medium">{t}</dt>
                <dd className="mt-1.5 text-sm leading-[1.6] text-fg-2">{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-20 grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-serif text-[32px] font-medium leading-[1.15]">Why a dung beetle</h2>
          <p className="max-w-2xl leading-[1.65] text-fg-2">
            Dung beetles steer by the Milky Way, and entomologists catch them in pitfall traps left out overnight. Our
            decoys are those traps; every attack they catch gets a label with an ID, where it was caught and when it was
            first seen. The beetle rolling the pentagon is us, pushing that collection forward one specimen at a time.
          </p>
        </section>

        <section className="mt-20 rounded-2xl border border-white/[0.08] bg-ink-850 p-8 sm:p-10">
          <h2 className="font-serif text-[28px] font-medium leading-[1.2]">The beta is free, in small groups</h2>
          <p className="mt-3 max-w-xl leading-[1.6] text-fg-2">
            We’re starting with teams building agents that call tools or MCP servers. Beta testers get free scans and a
            say in which attacks we add next.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/register" className="inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]">
              Join the beta waitlist
            </Link>
            <Link href="/docs" className="inline-flex h-12 items-center rounded-lg border border-white/[0.08] bg-ink-800 px-5 font-medium transition-colors duration-150 hover:bg-ink-900">
              Read the docs
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
