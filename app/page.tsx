import Link from 'next/link';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { BeetleScene } from '@/components/brand/BeetleScene';
import { LiveScan } from '@/components/landing/LiveScan';
import { AttackExplorer } from '@/components/landing/AttackExplorer';
import { RevealObserver } from '@/components/landing/RevealObserver';

// Landing page. Direction and passes follow unslop by Damir Sokolovsky
// (@heydamir), CC BY 4.0: https://github.com/heydamir/unslop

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

function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.04] bg-ink-900/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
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
          className="inline-flex h-9 items-center rounded-lg bg-lamp px-4 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover active:translate-y-px"
        >
          Join the waitlist
        </Link>
      </nav>
      </div>
    </header>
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
                className="inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover active:translate-y-px"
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
            <LiveScan />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 border-t border-white/[0.06]">
          <div data-reveal className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="max-w-xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
              Three commands from install to a fix
            </h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.n} className="rounded-xl border border-white/[0.08] bg-ink-850 p-6 transition-[background-color,border-color,transform] duration-200 ease-field hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-ink-800 motion-reduce:hover:translate-y-0">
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
          <div data-reveal className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
                Every attack is a labeled specimen
              </h2>
              <p className="mt-4 max-w-md leading-[1.6] text-fg-2">
                Each test carries where it was caught and when it was first seen, so you know whether
                your agent holds up against what attackers are trying this month, not last year. Open one
                to see a harmless example and how it is judged.
              </p>
            </div>
            <AttackExplorer />
          </div>
        </section>

        {/* Traps in the field */}
        <section className="border-t border-white/[0.06]">
          <div data-reveal className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-2">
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
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5 transition-[background-color,border-color,transform] duration-200 ease-field hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-ink-800 motion-reduce:hover:translate-y-0">
                <p className="text-[15px] font-medium">Your keys stay on your machine</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Scans run locally or in your CI, with your own model keys.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5 transition-[background-color,border-color,transform] duration-200 ease-field hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-ink-800 motion-reduce:hover:translate-y-0">
                <p className="text-[15px] font-medium">Only test what you own</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Hosted scans ask you to prove you run the agent first.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5 transition-[background-color,border-color,transform] duration-200 ease-field hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-ink-800 motion-reduce:hover:translate-y-0">
                <p className="text-[15px] font-medium">Harmless payloads</p>
                <p className="mt-2 text-sm leading-[1.55] text-fg-2">
                  Tests prove a leak with planted canaries, not with harmful content.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-ink-850 p-5 transition-[background-color,border-color,transform] duration-200 ease-field hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-ink-800 motion-reduce:hover:translate-y-0">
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
          <div data-reveal className="mx-auto max-w-6xl px-6 py-24">
            <h2 className="max-w-2xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">
              The beta is free while we build the attack library with you
            </h2>
            <p className="mt-4 max-w-xl leading-[1.6] text-fg-2">
              A free tier stays after the beta. Paid plans add scheduled scans, release history and a
              report you can hand to your own customers.
            </p>
            <Link
              href="/register"
              className="mt-8 inline-flex h-12 items-center rounded-lg bg-lamp px-5 font-medium text-ink-900 transition-colors duration-150 hover:bg-lamp-hover active:translate-y-px"
            >
              Join the beta waitlist
            </Link>
          </div>
        </section>
      </main>

      <BeetleScene />

      <RevealObserver />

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
