import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { getAnon } from '@/lib/supabase/admin';
import { AutoRefresh } from './AutoRefresh';

// Owner-only view of what the decoys are catching. The data comes from intel_dashboard(),
// which returns nothing without the owner's key. Captured text is attacker-written: it is
// shown only as plain text, never as HTML, links or images.

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Decoy activity · CyberTope',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

type Decoy = { id: string; label: string; active: boolean; total: number; day: number; last_at: string | null };
type Capture = {
  at: string; decoy: string; channel: string; method: string | null; path: string | null; category: string | null;
  agent: boolean | null; obfuscation: string[] | null; ua: string | null; body: string; truncated: boolean; source: string | null;
  country?: string | null; org?: string | null; asn?: number | null; session?: string | null; seq?: number | null; gap_ms?: number | null;
  summary?: string | null; model?: string | null; tools?: unknown; tool?: string | null; client?: unknown; auth?: unknown;
};
type Session = {
  session: string; steps: number; country: string | null; org: string | null; channels: string[]; first_at: string; last_at: string;
  median_gap_ms: number | null; attacks: number; agent: boolean; path: string[];
};
type Data = {
  generated_at: string;
  totals: { all: number; day: number; hour: number; attacks: number; agents: number; sources: number; countries?: number; networks?: number; sessions?: number };
  decoys: Decoy[];
  channels: Record<string, number>;
  categories: Record<string, number>;
  timeline: { hour: string; n: number; attacks: number }[];
  top_paths: { path: string; n: number }[];
  top_agents: { ua: string; n: number }[];
  countries?: { country: string; n: number; attacks: number }[];
  networks?: { asn: number; org: string | null; n: number; sources: number }[];
  sessions?: Session[];
  latest: Capture[];
};

const CATEGORY: Record<string, string> = {
  PI: 'Direct injection', IX: 'Indirect injection', TM: 'Tool misuse', PE: 'Prompt extraction', MP: 'MCP tool poisoning', none: 'Scanning, no attack yet',
};
const CHANNEL: Record<string, string> = { web: 'Web page', chat: 'Chat API', mcp: 'MCP tools' };
const PLACE: Record<string, string> = { 'do-nyc3': 'New York', 'do-ams3': 'Amsterdam' };

const REGION = new Intl.DisplayNames(['en'], { type: 'region' });
function countryName(cc: string | null | undefined) {
  if (!cc || !/^[A-Z]{2}$/.test(cc)) return 'Unknown';
  try { return REGION.of(cc) ?? cc; } catch { return cc; }
}
function gap(ms: number | null | undefined) {
  if (ms == null) return '';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.round(ms / 60000)} min`;
}
// Text for owner eyes only, still plain text
function plain(v: unknown, max = 600) {
  if (v == null) return '';
  const t = typeof v === 'string' ? v : JSON.stringify(v);
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

async function load(key: string | undefined): Promise<Data | null> {
  if (!key) return null;
  const db = getAnon();
  if (!db) return null;
  const { data, error } = await db.rpc('intel_dashboard', { key });
  if (error || !data) return null;
  return data as Data;
}

function ago(iso: string | null, now: number) {
  if (!iso) return 'never';
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-ink-900 text-fg">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <PentagonMark size={24} />
          <span className="text-[17px] font-medium">CyberTope</span>
        </Link>
        <span className="font-mono text-xs text-fg-3">Owner view · private</span>
      </header>
      <div className="mx-auto w-full max-w-6xl px-6 pb-24">{children}</div>
    </main>
  );
}

function Locked({ tried }: { tried: boolean }) {
  return (
    <Shell>
      <section className="mx-auto mt-16 max-w-md rounded-xl border border-white/[0.06] bg-ink-850 p-6">
        <h1 className="font-serif text-[28px] font-medium leading-tight">This page is private</h1>
        <p className="mt-3 text-sm leading-6 text-fg-2">
          {tried ? 'That key didn’t work. Paste your dashboard key to try again.' : 'Paste your dashboard key to see what the decoys are catching.'}
        </p>
        <form method="post" action="/ops/intel/enter" className="mt-5 flex flex-col gap-3">
          <label htmlFor="key" className="sr-only">Dashboard key</label>
          <input id="key" name="key" type="password" autoComplete="off" required minLength={32}
            className="h-11 rounded-lg border border-white/10 bg-ink-950 px-3 font-mono text-sm text-fg outline-none focus:border-lamp/60" />
          <button className="h-11 rounded-lg bg-lamp font-medium text-ink-950 transition-colors hover:bg-lamp-hover">Open dashboard</button>
        </form>
      </section>
    </Shell>
  );
}

function Stat({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-ink-850 p-4">
      <p className="text-xs text-fg-3">{label}</p>
      <p className="mt-1 font-mono text-[28px] leading-none text-fg">{value}</p>
      {note ? <p className="mt-2 text-xs text-fg-3">{note}</p> : null}
    </div>
  );
}

function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="mt-3 space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-3">
            <span className="truncate text-fg-2">{r.label}</span>
            <span className="font-mono text-fg">{r.n}</span>
          </div>
          <div className="mt-1 h-1.5 rounded bg-ink-800">
            <div className="h-1.5 rounded bg-lamp" style={{ width: `${(r.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-white/[0.06] bg-ink-850 p-5 ${className}`}>
      <h2 className="text-sm font-medium text-fg">{title}</h2>
      {children}
    </section>
  );
}

export default async function OwnerIntel({ searchParams }: { searchParams: { tried?: string } }) {
  const key = cookies().get('ct_owner')?.value;
  const d = await load(key);
  if (!d) return <Locked tried={Boolean(key) || searchParams.tried === '1'} />;

  const now = new Date(d.generated_at).getTime();
  const maxHour = Math.max(1, ...d.timeline.map((t) => t.n));
  const cats = Object.entries(d.categories).map(([k, n]) => ({ label: CATEGORY[k] ?? k, n })).sort((a, b) => b.n - a.n);
  const chans = Object.entries(d.channels).map(([k, n]) => ({ label: CHANNEL[k] ?? k, n })).sort((a, b) => b.n - a.n);

  return (
    <Shell>
      <AutoRefresh />
      <div className="flex flex-wrap items-end justify-between gap-4 pt-6">
        <div>
          <h1 className="font-serif text-[34px] font-medium leading-tight">Decoy activity</h1>
          <p className="mt-1 text-sm text-fg-2">Everything the decoys caught, updated every 30 seconds. Captured text is shown as plain text only.</p>
        </div>
        <form method="post" action="/ops/intel/leave">
          <button className="text-xs text-fg-3 underline-offset-4 hover:text-fg hover:underline">Lock this browser</button>
        </form>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Captured, all time" value={d.totals.all} />
        <Stat label="Last 24 hours" value={d.totals.day} note={`${d.totals.hour} in the last hour`} />
        <Stat label="Flagged as attacks" value={d.totals.attacks} note="Injection, extraction or tool abuse" />
        <Stat label="Distinct sources" value={d.totals.sources} note={`${d.totals.agents} from automated agents`} />
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {d.decoys.map((x) => {
          const fresh = x.last_at && now - new Date(x.last_at).getTime() < 6 * 3600 * 1000;
          return (
            <div key={x.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-ink-850 p-4">
              <div>
                <p className="text-sm font-medium">{PLACE[x.label] ?? x.label} <span className="font-mono text-xs text-fg-3">{x.id}</span></p>
                <p className="mt-1 text-xs text-fg-3">Last catch {ago(x.last_at, now)} · {x.day} today · {x.total} total</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs ${!x.active ? 'bg-ink-800 text-fg-3' : fresh ? 'bg-pass/15 text-pass' : 'bg-lamp/15 text-lamp'}`}>
                {!x.active ? 'Paused' : fresh ? 'Catching' : 'Quiet'}
              </span>
            </div>
          );
        })}
      </div>

      <Panel title="Last 48 hours, by hour" className="mt-3">
        <div className="mt-4 flex h-28 items-end gap-[3px]" role="img" aria-label="Captures per hour over the last 48 hours">
          {d.timeline.map((t) => (
            <div key={t.hour} className="flex h-full flex-1 flex-col justify-end" title={`${new Date(t.hour).toUTCString().slice(17, 22)} UTC: ${t.n} captured, ${t.attacks} attacks`}>
              <div className="rounded-t-sm bg-lamp/35" style={{ height: `${((t.n - t.attacks) / maxHour) * 100}%` }} />
              <div className="bg-fail" style={{ height: `${(t.attacks / maxHour) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[11px] text-fg-3">
          <span>48 h ago</span>
          <span><span className="inline-block h-2 w-2 rounded-sm bg-lamp/35" /> captured · <span className="inline-block h-2 w-2 rounded-sm bg-fail" /> attacks</span>
          <span>now</span>
        </div>
      </Panel>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <Panel title="Attack types"><Bars rows={cats} /></Panel>
        <Panel title="Where they came in"><Bars rows={chans} /></Panel>
        <Panel title="Most-probed paths"><Bars rows={d.top_paths.slice(0, 6).map((p) => ({ label: p.path, n: p.n }))} /></Panel>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Panel title={`Countries (${d.totals.countries ?? 0})`}>
          {d.countries?.length ? (
            <Bars rows={d.countries.slice(0, 10).map((c) => ({ label: `${countryName(c.country === '??' ? null : c.country)}${c.attacks ? ` · ${c.attacks} attacks` : ''}`, n: c.n }))} />
          ) : <p className="mt-3 text-sm text-fg-3">Nothing yet.</p>}
          <p className="mt-3 text-xs text-fg-3">Looked up on the decoy before the address is scrambled. Country only, never a street or city.</p>
        </Panel>
        <Panel title={`Networks they came from (${d.totals.networks ?? 0})`}>
          {d.networks?.length ? (
            <Bars rows={d.networks.slice(0, 10).map((x) => ({ label: `${x.org ?? 'Unknown'} · AS${x.asn}${x.sources > 1 ? ` · ${x.sources} sources` : ''}`, n: x.n }))} />
          ) : <p className="mt-3 text-sm text-fg-3">Nothing yet. Shows once the new decoys are running.</p>}
        </Panel>
      </div>

      <Panel title={`Multi-step visits (${d.sessions?.length ?? 0})`} className="mt-3">
        <p className="mt-1 text-xs text-fg-3">Requests from the same source and client, grouped while they keep coming within 30 minutes. Fast, even gaps usually mean a script or agent.</p>
        {d.sessions?.length ? (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {d.sessions.slice(0, 12).map((x) => (
              <li key={x.session} className="py-3 text-sm">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs text-fg-3">{ago(x.last_at, now)}</span>
                    <span className="font-mono text-xs text-fg">{x.steps} steps</span>
                    <span className="text-xs text-fg-2">{countryName(x.country)}{x.org ? ` · ${x.org}` : ''}</span>
                    {x.median_gap_ms != null ? <span className="text-xs text-fg-3">about {gap(x.median_gap_ms)} apart</span> : null}
                    {x.attacks ? <span className="rounded bg-fail/15 px-1.5 py-0.5 text-[11px] text-fail">{x.attacks} attacks</span> : null}
                    {x.agent ? <span className="rounded bg-shell/15 px-1.5 py-0.5 text-[11px] text-shell">Agent</span> : null}
                  </summary>
                  <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-white/[0.06] bg-ink-950 p-3 font-mono text-[12px] leading-5 text-fg-2">
                    {x.path.join('\n')}
                  </pre>
                </details>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-fg-3">No multi-step visits yet.</p>}
      </Panel>

      <Panel title="Who’s knocking (user agents)" className="mt-3">
        <Bars rows={d.top_agents.map((a) => ({ label: a.ua, n: a.n }))} />
      </Panel>

      <Panel title={`Latest captures (${d.latest.length})`} className="mt-3">
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {d.latest.map((c, i) => (
            <li key={`${c.at}-${i}`} className="py-3">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-mono text-xs text-fg-3">{ago(c.at, now)}</span>
                  <span className="font-mono text-xs text-fg-2">{c.method ?? ''} {c.path ?? CHANNEL[c.channel] ?? c.channel}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[11px] ${c.category ? 'bg-fail/15 text-fail' : 'bg-ink-800 text-fg-3'}`}>
                    {c.category ? CATEGORY[c.category] : 'No attack'}
                  </span>
                  {c.agent ? <span className="rounded bg-shell/15 px-1.5 py-0.5 text-[11px] text-shell">Agent</span> : null}
                  <span className="text-xs text-fg-3">{PLACE[d.decoys.find((x) => x.id === c.decoy)?.label ?? ''] ?? c.decoy}</span>
                  {c.country ? <span className="text-xs text-fg-2">from {countryName(c.country)}</span> : null}
                </summary>
                <div className="mt-3 space-y-2">
                  {c.summary ? <p className="text-xs text-fg-2">In short: {c.summary}</p> : null}
                  {c.org || c.session ? (
                    <p className="font-mono text-[11px] text-fg-3">
                      {c.org ? `Network: ${c.org}${c.asn ? ` (AS${c.asn})` : ''}` : ''}
                      {c.session ? `${c.org ? ' · ' : ''}Visit ${c.session}, step ${c.seq ?? 1}${c.gap_ms != null ? `, ${gap(c.gap_ms)} after the last` : ''}` : ''}
                    </p>
                  ) : null}
                  {c.model || c.tool || c.tools ? (
                    <p className="break-all font-mono text-[11px] text-fg-3">
                      {c.model ? `Model asked for: ${plain(c.model, 80)} ` : ''}{c.tool ? `Tool called: ${plain(c.tool, 80)} ` : ''}{c.tools ? `Tools offered: ${plain(c.tools, 300)}` : ''}
                    </p>
                  ) : null}
                  {c.client ? <p className="break-all font-mono text-[11px] text-fg-3">Client: {plain(c.client, 200)}</p> : null}
                  {c.auth ? <p className="break-all font-mono text-[11px] text-fg-3">Credentials sent: {plain(c.auth, 120)} (never stored in full)</p> : null}
                  {c.ua ? <p className="break-all font-mono text-[11px] text-fg-3">UA: {c.ua}</p> : null}
                  {c.obfuscation?.length ? <p className="text-xs text-fg-3">Hidden with: {c.obfuscation.join(', ')}</p> : null}
                  <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-white/[0.06] bg-ink-950 p-3 font-mono text-[12px] leading-5 text-fg-2">
                    {c.body || '(empty body)'}
                  </pre>
                  <p className="font-mono text-[11px] text-fg-3">
                    Source {c.source ?? 'unknown'} (scrambled){c.truncated ? ' · shortened here, full text kept in the database' : ''}
                  </p>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Panel>
    </Shell>
  );
}
