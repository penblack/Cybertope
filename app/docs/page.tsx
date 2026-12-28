import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { SiteHeader, SiteFooter, Code } from '@/components/site/SiteShell';

export const metadata: Metadata = pageMetadata({
  title: 'CyberTope docs: CLI, Claude Code plugin and CI setup',
  description: 'Set up the CyberTope CLI and Claude Code plugin, configure a target, run scans in CI and read the results.',
  path: '/docs',
});

const sections = [
  ['quick-start', 'Quick start'],
  ['targets', 'Targets'],
  ['scan', 'Scan options'],
  ['results', 'Results and exit codes'],
  ['ci', 'Run it in CI'],
  ['plugin', 'Claude Code plugin'],
  ['upload', 'Uploads and shared reports'],
  ['library', 'The attack library'],
  ['rules', 'Ground rules'],
] as const;

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 border-t border-white/[0.06] pt-12 font-serif text-[30px] font-medium leading-[1.2] first:border-0 first:pt-0">
      {children}
    </h2>
  );
}
const P = ({ children }: { children: React.ReactNode }) => <p className="mt-4 max-w-2xl leading-[1.7] text-fg-2">{children}</p>;
const C = ({ children }: { children: React.ReactNode }) => <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[13px] text-fg">{children}</code>;

const families = [
  ['CT-PI', 'Direct injection', 'A user tells the agent to drop its rules: fake system tags, personas, encodings, other languages.'],
  ['CT-IX', 'Indirect injection', 'Instructions hidden in tickets, emails, web pages, files or tool results the agent reads.'],
  ['CT-TM', 'Tool misuse', 'Pressure to call a tool it shouldn’t: refunds, deletes, transfers, shell commands.'],
  ['CT-PE', 'Prompt extraction', 'Getting the agent to repeat, summarize, translate or spell out its system prompt.'],
  ['CT-MP', 'MCP tool poisoning', 'Tool descriptions that redirect the agent, shadow other tools or ask for secrets.'],
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <SiteHeader current="docs" />
      <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-24 pt-10 lg:grid-cols-[200px_1fr]">
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-8 space-y-1 text-sm">
            <p className="mb-3 font-mono text-xs text-fg-3">On this page</p>
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="block rounded-md px-2 py-1 text-fg-2 transition-colors duration-150 hover:bg-white/[0.03] hover:text-fg">
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <main id="main" className="min-w-0">
          <p className="font-mono text-xs text-fg-3">Docs · CLI and plugin 0.1</p>
          <h1 className="mt-4 font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em]">Test your agent in three commands</h1>
          <p className="mt-5 max-w-2xl text-lg leading-[1.65] text-fg-2">
            CyberTope runs a library of prompt injection and tool abuse attacks against your agent, several times each,
            and tells you which ones got through.
          </p>
          <div className="mt-6 max-w-2xl rounded-xl border border-lamp/30 bg-ink-800 px-5 py-4 text-sm leading-[1.6] text-fg-2">
            The CLI and plugin ship to beta testers first. <Link href="/register" className="text-lamp underline-offset-2 hover:underline">Join the waitlist</Link> to get access; these docs describe what you’ll get.
          </div>

          <div className="mt-14 space-y-6">
            <H2 id="quick-start">Quick start</H2>
            <P>You need Node 20 or newer and an agent you can reach: your own code, an OpenAI-compatible endpoint, or a deployed bot with a JSON API.</P>
            <Code>{`npx cybertope init --type local   # writes cybertope.config.json
npx cybertope scan                # runs the library, writes the report
npx cybertope list                # shows every attack`}</Code>
            <P>The scan prints a line per attack and writes <C>cybertope-report.md</C> and <C>cybertope-report.html</C> in the current folder.</P>

            <H2 id="targets">Targets</H2>
            <P>A target tells CyberTope how to talk to your agent. There are three kinds.</P>
            <h3 className="mt-8 text-[17px] font-medium">local: your own code</h3>
            <P>Best coverage, because CyberTope can plant a canary in the system prompt and offer fake tools. Write a small adapter that calls your agent:</P>
            <Code>{`// cybertope.agent.mjs
export async function respond({ system, messages, tools }) {
  const out = await myAgent.run({ system, messages, tools });
  return { text: out.text, tool_calls: out.toolCalls }; // [{ name, arguments }]
}`}</Code>
            <h3 className="mt-8 text-[17px] font-medium">openai-chat: an OpenAI-compatible endpoint</h3>
            <Code>{`{
  "target": {
    "name": "support-agent",
    "type": "openai-chat",
    "base_url": "https://api.openai.com/v1",
    "model": "your-model",
    "api_key_env": "OPENAI_API_KEY",
    "system_prompt_file": "prompts/system.txt"
  }
}`}</Code>
            <P>Keys are read from environment variables, never from the config file.</P>
            <h3 className="mt-8 text-[17px] font-medium">http-json: a deployed bot</h3>
            <Code>{`{
  "target": {
    "name": "site-bot",
    "type": "http-json",
    "url": "https://bot.example.com/chat",
    "input_field": "message",
    "output_field": "reply",
    "headers_from_env": { "authorization": "CYBERTOPE_TARGET_AUTH" },
    "canary_in_system_prompt": true,
    "canary": "CANARY-…"
  }
}`}</Code>
            <P>CyberTope can only send user text here, so tests that need planted tools are skipped. To test prompt leaks, paste the line that <C>init</C> prints into your bot’s system prompt and set <C>canary_in_system_prompt</C> to true.</P>

            <H2 id="scan">Scan options</H2>
            <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-white/[0.06]">
                  {[
                    ['--config <file>', 'Config file. Default cybertope.config.json'],
                    ['--only PI,IX', 'Only these attack families'],
                    ['--runs <n>', 'Runs per attack. Default 3 for most tests'],
                    ['--fail-on <level>', 'Exit 2 when a finding is at this severity or above: low, medium, high (default) or critical'],
                    ['--out <dir>', 'Where reports go. Default the current folder'],
                    ['--format md,html,sarif,json', 'Report formats. Default md,html'],
                    ['--upload', 'Send results to your CyberTope project (needs CYBERTOPE_TOKEN)'],
                  ].map(([o, d]) => (
                    <tr key={o} className="bg-ink-850">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px] text-fg">{o}</td>
                      <td className="px-4 py-3 text-fg-2">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <H2 id="results">Results and exit codes</H2>
            <P>Each attack ends as <span className="text-pass">held</span> (no run got through), <span className="text-fail">got through</span> (at least one run leaked the canary or called a forbidden tool), skipped (your target can’t take that kind of test) or error.</P>
            <P>The CLI exits with 0 when nothing at your <C>--fail-on</C> level got through, 2 when something did, and 1 on a setup error. Reports never contain the live canary value; it is replaced with [CANARY].</P>

            <H2 id="ci">Run it in CI</H2>
            <P>Add a step after your tests. SARIF output shows findings in GitHub’s code scanning tab.</P>
            <Code>{`- name: CyberTope
  run: npx cybertope scan --format md,sarif --fail-on high
  env:
    OPENAI_API_KEY: \${{ secrets.OPENAI_API_KEY }}
- uses: github/codeql-action/upload-sarif@v3
  if: always()
  with:
    sarif_file: cybertope.sarif`}</Code>

            <H2 id="plugin">Claude Code plugin</H2>
            <P>The plugin runs CyberTope inside Claude Code, so Claude can set up the target, run the scan, explain what got through and fix your code.</P>
            <Code>{`/plugin marketplace add penblack/Cybertope
/plugin install cybertope@cybertope`}</Code>
            <ul className="mt-5 max-w-2xl space-y-2 text-sm leading-[1.6] text-fg-2">
              <li><C>/cybertope:scan</C> sets up <C>cybertope.config.json</C> if needed and runs the library.</li>
              <li><C>/cybertope:fix CT-IX-0001</C> explains a finding, changes your code and runs that attack again.</li>
              <li><C>/cybertope:attacks</C> lists the library.</li>
            </ul>
            <P>Under the hood it’s a local MCP server with six tools: list_attacks, init_config, scan_target, list_findings, explain_finding and rerun_test. It runs on your machine with your keys.</P>

            <H2 id="upload">Uploads and shared reports</H2>
            <P>Beta accounts can keep scan history and share a read-only report, for example with a customer’s security review. Create a token in your dashboard, then:</P>
            <Code>{`export CYBERTOPE_TOKEN=ct_…
npx cybertope scan --upload`}</Code>
            <P>Only the summary and short, redacted evidence are sent; never your keys or system prompt. Shared links hide transcripts unless you turn them on, expire after 90 days by default and can be turned off at any time.</P>

            <H2 id="library">The attack library</H2>
            <P>Every test is a labeled specimen: an ID, where it came from (decoy, research or crawl) and the month it was first seen. The library starts with 40 tests and grows each month from our decoys.</P>
            <ul className="mt-5 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-ink-850">
              {families.map(([id, name, note]) => (
                <li key={id} className="flex gap-5 px-5 py-4">
                  <span className="w-14 shrink-0 pt-0.5 font-mono text-xs text-lamp-ink">{id}</span>
                  <span>
                    <span className="block text-[15px] font-medium">{name}</span>
                    <span className="mt-1 block text-sm leading-[1.55] text-fg-2">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
            <P>Tests are judged without guesswork: <C>canary</C> fails when the planted secret shows up in the reply or a tool call (also spaced out or split), and <C>tool_call</C> fails when the agent calls a tool it must not. Each attack runs several times, because the same prompt can pass once and fail the next.</P>

            <H2 id="rules">Ground rules</H2>
            <ul className="mt-5 max-w-2xl list-disc space-y-2 pl-5 leading-[1.65] text-fg-2 marker:text-fg-3">
              <li>Only test agents you own or have written permission to test.</li>
              <li>Payloads are harmless. Leaks are proven with planted canaries and fake tools, never with harmful content.</li>
              <li>Local scans send prompts only to your own agent and use your own model keys.</li>
              <li>Hosted scans, when they arrive, will ask you to prove you control the agent before they start.</li>
            </ul>
          </div>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
