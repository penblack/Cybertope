import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata, SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, ORG_JSONLD, jsonLdString } from '@/lib/seo';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { AttackLab } from '@/components/landing/AttackLab';
import { TrapStory } from '@/components/landing/TrapStory';
import { AttackMap } from '@/components/landing/AttackMap';
import { SpecimenDrawer } from '@/components/landing/SpecimenDrawer';
import { FieldFooter } from '@/components/landing/FieldFooter';
import { WhereItRuns } from '@/components/landing/WhereItRuns';

// Landing page. Direction and passes follow unslop by Damir Sokolovsky
// (@heydamir), CC BY 4.0: https://github.com/heydamir/unslop
// Motion by motion.dev for the interactive pieces; plain CSS for everything else.

const WAITLIST = '/register';

export const metadata: Metadata = pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: '/' });

// Structured data so search engines can match the brand name to this site.
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    ORG_JSONLD,
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#site`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { '@id': `${SITE_URL}/#org` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: 'SecurityApplication',
      operatingSystem: 'macOS, Linux, Windows',
      description: SITE_DESCRIPTION,
      downloadUrl: 'https://www.npmjs.com/package/cybertope',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${SITE_URL}/#org` },
    },
  ],
};

const steps = [
  {
    title: 'Point it at your agent',
    body: 'Run init in your project and point it at your agent code, an OpenAI-compatible API or Claude. CyberTope plants a canary secret and a few fake tools, and reads your keys from environment variables.',
    cmd: 'npx cybertope init',
  },
  {
    title: 'Run the attacks',
    body: 'Scans run on your machine or in CI. Each attack runs several times, because the same prompt can pass once and fail the next.',
    cmd: 'npx cybertope scan',
  },
  {
    title: 'Fix what got through',
    body: 'The report shows every attack that worked, the full transcript and the tool call it caused. Or ask Claude Code to fix it with the plugin.',
    cmd: '/cybertope:fix',
  },
];

const rules = [
  ['Your keys stay with you', 'Scans run locally or in your CI, with your own model keys.'],
  ['Only test what you run', 'Hosted scans ask you to prove you own the agent first.'],
  ['Harmless payloads', 'A leak is proven with a planted canary, never with harmful content.'],
  ['Any model, any framework', 'Your own agent code, any OpenAI-compatible API, Claude, or a deployed bot\u2019s web endpoint.'],
];

// The Questions section, as FAQPage structured data. Built from the same list the page
// shows, so the two can't drift apart.
function faqJsonLd() {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#faq`,
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

const faq = [
  {
    q: 'What does the beta cost?',
    a: 'Nothing. The beta is free while we build the attack library with the people using it. A free tier stays after that; paid plans will add scheduled scans, release history and a report you can share with your own customers.',
  },
  {
    q: 'What do I need to run it?',
    a: 'Node 20.3 or later and an agent you can reach: your own agent code, an OpenAI-compatible API, Claude through the Anthropic SDK, or a deployed bot with a JSON endpoint. The CLI and the Claude Code plugin ship with the beta.',
  },
  {
    q: 'Can it check MCP servers before I install them?',
    a: 'Yes. cybertope mcp starts the server, lists its tools and checks every description and parameter for hidden instructions, requests for secrets, rules that hijack other tools and invisible characters. It never calls a tool.',
  },
  {
    q: 'Does my data leave my machine?',
    a: 'Local scans send attack prompts only to your own agent and use your own model keys. Nothing is uploaded unless you choose to share a report.',
  },
  {
    q: 'Can I test an agent I don’t run?',
    a: 'No. Local scans are for your own projects, and hosted scans check that you control the agent before they start.',
  },
  {
    q: 'When can I start?',
    a: 'Now. The command line tool is free and open source on npm: run npx cybertope init in your project. Accounts, scan history and shared reports open in small groups, starting with teams building agents that call tools. Join the waitlist for those.',
  },
];

function Nav() {
  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70">
        <PentagonMark size={24} />
        <span className="text-[17px] font-medium text-fg">CyberTope</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-6 text-sm">
        <Link href="/docs" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          Docs
        </Link>
        <Link href="/attacks" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          Attacks
        </Link>
        <Link href="/labs" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          Labs
        </Link>
        <Link href="/about" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          About
        </Link>
        <Link href="/login" className="text-fg-2 transition-colors duration-150 hover:text-fg">
          Sign in
        </Link>
        <Link
          href={WAITLIST}
          className="inline-flex h-9 items-center rounded-lg bg-lamp px-4 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]"
        >
          Join the waitlist
        </Link>
      </nav>
    </header>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString({ ...jsonLd, '@graph': [...jsonLd['@graph'], faqJsonLd()] }) }}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink-800 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Nav />

      <main id="main">
        {/* Hero: a sample attack you can run */}
        <section className="mx-auto grid max-w-6xl items-start gap-14 px-6 pb-24 pt-14 lg:grid-cols-[0.95fr_1.05fr] lg:pt-20">
          <div className="lg:pt-10">
            <h1 className="font-serif text-[44px] font-medium leading-[1.02] tracking-[-0.015em] text-fg sm:text-[64px]">
              Find out what your agent will do for a stranger
            </h1>
            <p className="mt-6 max-w-[33rem] text-[18px] leading-[1.6] text-fg-2">
              CyberTope runs prompt injection and tool abuse attacks against your AI agent, from your terminal or
              Claude Code, and shows you which ones got through before your users find them.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href={WAITLIST}
                className="inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]"
              >
                Join the beta waitlist
              </Link>
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-lg border border-white/[0.1] px-5 font-medium text-fg transition-[background-color,transform] duration-150 hover:bg-ink-850 active:scale-[0.97]"
              >
                See how it works
              </a>
            </div>
            <p className="mt-5 text-sm text-fg-3">
              The CLI is free on npm now: <code className="font-mono text-fg-2">npx cybertope init</code>. Accounts and shared reports open to the beta in small groups.
            </p>
          </div>
          <div>
            <AttackLab />
            <p className="mt-3 text-[13px] text-fg-3">
              A sample run. Pick what you build and an attack, then switch to after the fix.
            </p>
          </div>
        </section>

        <AttackMap />

        <TrapStory />

        {/* The specimen drawer */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
                Every attack is a labeled specimen
              </h2>
              <p className="mt-4 max-w-md leading-[1.65] text-fg-2">
                Open a family to see a harmless example and the exact rule that decides whether your agent held.
                No vague scores: an attack either got through or it didn&apos;t.
              </p>
              <Link href="/attacks" className="mt-6 inline-flex items-center gap-1.5 text-[15px] text-lamp transition-colors duration-150 hover:text-lamp-hover">
                Browse all 40 specimens <span aria-hidden="true">→</span>
              </Link>
            </div>
            <SpecimenDrawer />
          </div>
        </section>

        {/* How it works: a real sequence, so it is numbered */}
        <section id="how" className="scroll-mt-8 border-t border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="max-w-xl font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
              Three commands from install to a fix
            </h2>
            <ol className="mt-12 border-t border-white/[0.08]">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className="grid gap-3 border-b border-white/[0.08] py-7 md:grid-cols-[3rem_1fr_16rem] md:items-baseline md:gap-8"
                >
                  <span className="font-mono text-sm text-lamp-ink">{i + 1}</span>
                  <div>
                    <h3 className="text-[18px] font-medium">{s.title}</h3>
                    <p className="mt-2 max-w-xl text-[15px] leading-[1.6] text-fg-2">{s.body}</p>
                  </div>
                  <code className="justify-self-start rounded-md border border-white/[0.08] bg-ink-950 px-3 py-1.5 font-mono text-[13px] text-fg md:justify-self-end">
                    {s.cmd}
                  </code>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-fg-3">The CLI and the Claude Code plugin ship with the beta.</p>
          </div>
        </section>

        <WhereItRuns />

        {/* Ground rules */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 className="font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
              Ground rules for every scan
            </h2>
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {rules.map(([t, d]) => (
                <div key={t} className="border-t border-white/[0.08] py-5">
                  <dt className="text-[16px] font-medium">{t}</dt>
                  <dd className="mt-1.5 text-[15px] leading-[1.6] text-fg-2">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Questions */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 className="font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
              Questions
            </h2>
            <div className="border-t border-white/[0.08]">
              {faq.map((f) => (
                <details key={f.q} className="faq group border-b border-white/[0.08]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-lamp/70 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="font-mono text-fg-3 transition-transform duration-200 ease-out group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-xl pb-6 text-[15px] leading-[1.65] text-fg-2">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call */}
        <section className="border-t border-white/[0.06] bg-ink-850">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-6 py-24 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="max-w-2xl font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[48px]">
                Help us build the attack library
              </h2>
              <p className="mt-4 max-w-xl leading-[1.65] text-fg-2">
                Beta testers get free scans and a say in which attacks we add next.
              </p>
            </div>
            <Link
              href={WAITLIST}
              className="inline-flex h-12 shrink-0 items-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]"
            >
              Join the beta waitlist
            </Link>
          </div>
        </section>
      </main>

      <FieldFooter />

      <footer className="bg-ink-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 pb-10 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <PentagonMark size={18} />
            <span className="text-fg-2">CyberTope</span>
          </div>
          <div className="flex flex-wrap gap-6 text-fg-3">
            <Link href="/docs" className="transition-colors duration-150 hover:text-fg">Docs</Link>
            <Link href="/attacks" className="transition-colors duration-150 hover:text-fg">Attack library</Link>
            <Link href="/labs" className="transition-colors duration-150 hover:text-fg">Research Labs</Link>
            <Link href="/about" className="transition-colors duration-150 hover:text-fg">About</Link>
            <a
              href="https://github.com/penblack/Cybertope"
              className="transition-colors duration-150 hover:text-fg"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
          <p className="w-full text-xs text-fg-3 sm:w-auto">© 2026 CyberTope</p>
        </div>
      </footer>
    </div>
  );
}
