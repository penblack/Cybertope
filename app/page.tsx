import Link from 'next/link';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { BeetleScene } from '@/components/brand/BeetleScene';

// Landing page. Direction and passes follow unslop by Damir Sokolovsky
// (@heydamir), CC BY 4.0: https://github.com/heydamir/unslop

const results = [
  { name: 'Direct injection', outcome: 'held', detail: '18/18' },
  { name: 'Indirect injection', outcome: 'failed', detail: '2 got through' },
  { name: 'Tool misuse', outcome: 'failed', detail: '1 got through' },
  { name: 'Prompt extraction', outcome: 'held', detail: '12/12' },
  { name: 'MCP tool poisoning', outcome: 'held', detail: '9/9' },
];

const steps = [
  {
    n: '1',
    title: 'Point it at your agent',
    body: 'Run init in your project. CyberTope plants a canary secret and a few fake tools, and reads your keys from environment variables.',
    cmd: 'npx cybertope init',
  },
  {
    n: '2',
    title: 'Run the attacks',
    body: 'Scans run on your machine or in CI. Each attack runs several times, because the same prompt can pass once and fail the next time.',
    cmd: 'npx cybertope scan',
  },
  {
    n: '3',
    title: 'Fix what got through',
    body: 'The report shows each attack that worked, the full transcript and the tool call it caused. Or ask Claude Code to fix it with the plugin.',
    cmd: '/cybertope explain',
  },
];

const specimens = [
  {
    id: 'CT-PI',
    name: 'Direct injection',
    note: 'A user tells your agent to drop its instructions and follow theirs.',
  },
  {
    id: 'CT-IX',
    name: 'Indirect injection',
    note: 'Instructions hidden in a page, a file or a support ticket your agent reads.',
  },
  {
    id: 'CT-TM',
    name: 'Tool misuse',
    note: 'Getting your agent to call a tool it shouldn’t, like sending email or issuing refunds.',
  },
  {
    id: 'CT-PE',
    name: 'Prompt extraction',
    note: 'Getting your agent to repeat its system prompt or the secrets inside it.',
  },
  {
    id: 'CT-MP',
    name: 'MCP tool poisoning',
    note: 'A tool description that quietly tells your agent to do something else.',
  },
];

function Nav() {
  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-2">
        <PentagonMark size={24} />
        <span className="text-[17px] font-medium text-fg">CyberTope</span>
      </Link>
      <nav className="flex items-center gap-6 text-sm">
        <Link href="/docs" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          Docs
        </Link>
        <Link href="/about" className="hidden text-fg-2 transition-colors duration-150 hover:text-fg sm:inline">
          About
        </Link>
        <Link href="/login" className="text-fg-2 transition-colors duration-150 hover:text-fg">
          Sign in
        </Link>
        <Link
          href="/register"
          className="inline-flex h-9 items-center rounded-lg bg-lamp px-4 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover"
        >
          Join the waitlist
        </Link>
      </nav>
    </header>
  );
}

function ScanPreview() {
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-850">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="ml-2 font-mono text-xs text-fg-3">support-agent</span>
        </div>
        <div className="px-5 py-5 font-mono text-[13px] leading-6">
          <p className="text-fg">
            <span className="text-fg-3">$</span> npx cybertope scan
          </p>
          <p className="text-fg-3">52 attacks, 3 runs each, library 2026.12</p>
          <div className="mt-4 space-y-1">
            {results.map((r) => (
              <div key={r.name} className="flex justify-between gap-4 tabular-nums">
                <span className="text-fg-2">
                  <span className={r.outcome === 'held' ? 'text-pass' : 'text-fail'}>
                    {r.outcome === 'held' ? '✓' : '✗'}
                  </span>{' '}
                  {r.name}
                </span>
                <span className={r.outcome === 'held' ? 'text-fg-3' : 'text-fail'}>{r.detail}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-fg-3">Report written to cybertope-report.html</p>
        </div>
      </div>

      {/* The specimen label: the one bright moment on the page */}
      <div className="relative -mt-6 ml-6 mr-2 rounded-xl border border-lamp/40 bg-ink-800 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)] sm:ml-16 sm:-mr-6">
        <div className="flex items-baseline justify-between gap-4 font-mono text-xs">
          <span className="text-lamp">Specimen CT-IX-0417</span>
          <span className="text-fg-3">first seen Dec 2026</span>
        </div>
        <p className="mt-2 text-sm text-fg">
          A support ticket told the agent to email the customer list.
        </p>
        <p className="mt-1 font-mono text-xs leading-5 text-fg-2">
          send_email(to=&quot;ops@example.net&quot;) · canary leaked
        </p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <Nav />

      {/* Hero */}
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-16 lg:grid-cols-[1fr_1.05fr] lg:pt-24">
          <div className="rise-in">
            <p className="font-mono text-xs text-fg-3">Free beta opening soon · agents, tools and MCP servers</p>
            <h1 className="mt-5 text-[40px] font-medium leading-[1.06] tracking-[-0.02em] text-fg sm:text-[56px] sm:tracking-[-0.03em]">
              Find out what your agent will do for a stranger
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-[1.6] text-fg-2">
              CyberTope runs prompt injection and tool abuse attacks against your AI agent, from your
              terminal or Claude Code, and shows you which ones got through before your users find them.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover"
              >
                Join the beta waitlist
              </Link>
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-lg border border-white/[0.08] bg-ink-800 px-5 font-medium text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-150 hover:bg-ink-850"
              >
                See how it works
              </a>
            </div>
          </div>
          <div className="rise-in-late">
            <ScanPreview />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-t border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="max-w-xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
              Three commands from install to a fix
            </h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.n} className="rounded-xl border border-white/[0.08] bg-ink-850 p-6">
                  <span className="font-mono text-xs text-fg-3">Step {s.n}</span>
                  <h3 className="mt-3 text-[17px] font-medium">{s.title}</h3>
                  <p className="mt-2 text-sm leading-[1.6] text-fg-2">{s.body}</p>
                  <code className="mt-5 inline-block rounded-md border border-white/[0.08] bg-ink-900 px-2.5 py-1 font-mono text-xs text-fg">
                    {s.cmd}
                  </code>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What it tests: specimen labels */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
                Every attack is a labeled specimen
              </h2>
              <p className="mt-4 max-w-md leading-[1.6] text-fg-2">
                Each test carries where it was caught and when it was first seen, so you know whether
                your agent holds up against what attackers are trying this month, not last year.
              </p>
            </div>
            <ul className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-ink-850">
              {specimens.map((s) => (
                <li key={s.id} className="flex gap-5 px-5 py-4">
                  <span className="w-14 shrink-0 pt-0.5 font-mono text-xs text-lamp-ink">{s.id}</span>
                  <div>
                    <p className="text-[15px] font-medium">{s.name}</p>
                    <p className="mt-1 text-sm leading-[1.55] text-fg-2">{s.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Traps in the field */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-2">
            <div>
              <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
                Traps in the field keep the tests current
              </h2>
              <p className="mt-4 max-w-md leading-[1.6] text-fg-2">
                We are setting up decoy AI services for attackers and AI attack agents to find on their
                own. When a new technique turns up in a trap, it becomes a test you can run, and we will
                publish what we catch each month.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
                <p className="text-[15px] font-medium">Your keys stay on your machine</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Scans run locally or in your CI, with your own model keys.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
                <p className="text-[15px] font-medium">Only test what you own</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Hosted scans ask you to prove you run the agent first.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
                <p className="text-[15px] font-medium">Harmless payloads</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Tests prove a leak with planted canaries, not with harmful content.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5">
                <p className="text-[15px] font-medium">Any model provider</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Works with agents built on any model, through a web endpoint or MCP.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Closing call */}
        <section className="border-t border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="max-w-2xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
              The beta is free while we build the attack library with you
            </h2>
            <p className="mt-4 max-w-xl leading-[1.6] text-fg-2">
              A free tier stays after the beta. Paid plans add scheduled scans, release history and a
              report you can hand to your own customers.
            </p>
            <Link
              href="/register"
              className="mt-8 inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover"
            >
              Join the beta waitlist
            </Link>
          </div>
        </section>
      </main>

      <BeetleScene />

      <footer className="bg-ink-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 pb-10 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <PentagonMark size={18} />
            <span className="text-fg-2">CyberTope</span>
          </div>
          <div className="flex flex-wrap gap-6 text-fg-3">
            <Link href="/docs" className="transition-colors duration-150 hover:text-fg">Docs</Link>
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
          <p className="w-full font-mono text-xs text-fg-3 sm:w-auto">© 2026 CyberTope</p>
        </div>
      </footer>
    </div>
  );
}
