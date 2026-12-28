'use client';

import { useMemo, useState } from 'react';

// Latest captures with filters and a JSON export, for turning catches into specimens.
// Captured text is attacker-written: shown only as plain text, never as HTML or links.

export type Capture = {
  at: string; decoy: string; channel: string; method: string | null; path: string | null; category: string | null;
  agent: boolean | null; obfuscation: string[] | null; ua: string | null; body: string; truncated: boolean; source: string | null;
  country?: string | null; org?: string | null; asn?: number | null; session?: string | null; seq?: number | null; gap_ms?: number | null;
  summary?: string | null; model?: string | null; tools?: unknown; tool?: string | null; client?: unknown; auth?: unknown;
};

const CATEGORY: Record<string, string> = {
  PI: 'Direct injection', IX: 'Indirect injection', TM: 'Tool misuse', PE: 'Prompt extraction', MP: 'MCP tool poisoning',
};
const CHANNEL: Record<string, string> = { web: 'Web page', chat: 'Chat API', mcp: 'MCP tools' };

let regionNames: Intl.DisplayNames | null = null;
function countryName(cc: string | null | undefined) {
  if (!cc || !/^[A-Z]{2}$/.test(cc)) return 'Unknown';
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(cc) ?? cc;
  } catch {
    return cc;
  }
}
function gap(ms: number | null | undefined) {
  if (ms == null) return '';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.round(ms / 60000)} min`;
}
function plain(v: unknown, max = 600) {
  if (v == null) return '';
  const t = typeof v === 'string' ? v : JSON.stringify(v);
  return t.length > max ? `${t.slice(0, max)}…` : t;
}
function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

type Filter = 'all' | 'attacks' | 'agents' | 'chat' | 'mcp' | 'web';
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['attacks', 'Attacks'],
  ['agents', 'Agents'],
  ['chat', 'Chat API'],
  ['mcp', 'MCP tools'],
  ['web', 'Web page'],
];

export function Captures({ latest, places, now }: { latest: Capture[]; places: Record<string, string>; now: number }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return latest.filter((c) => {
      if (filter === 'attacks' && !c.category) return false;
      if (filter === 'agents' && !c.agent) return false;
      if ((filter === 'chat' || filter === 'mcp' || filter === 'web') && c.channel !== filter) return false;
      if (needle && !`${c.path ?? ''} ${c.body} ${c.ua ?? ''} ${c.summary ?? ''} ${c.org ?? ''}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [latest, filter, q]);

  const download = () => {
    const blob = new Blob([JSON.stringify(shown, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybertope-captures-${new Date(now).toISOString().slice(0, 16).replace(':', '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const count = (f: Filter) =>
    f === 'all' ? latest.length : f === 'attacks' ? latest.filter((c) => c.category).length : f === 'agents' ? latest.filter((c) => c.agent).length : latest.filter((c) => c.channel === f).length;

  return (
    <section className="mt-3 rounded-xl border border-white/[0.06] bg-ink-850 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-fg">Latest captures ({shown.length} of {latest.length})</h2>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="cap-q">Search captures</label>
          <input
            id="cap-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search path, text, network…"
            className="h-8 w-56 rounded-md border border-white/10 bg-ink-950 px-2.5 text-xs text-fg outline-none placeholder:text-fg-3 focus:border-lamp/60"
          />
          <button type="button" onClick={download} disabled={!shown.length} className="h-8 rounded-md border border-white/[0.08] px-2.5 text-xs text-fg-2 transition-colors hover:border-white/[0.16] hover:text-fg disabled:opacity-40">
            Download JSON
          </button>
        </div>
      </div>
      <div role="group" aria-label="Filter captures" className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([f, label]) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${filter === f ? 'border-lamp/50 bg-lamp/10 text-fg' : 'border-white/[0.08] text-fg-3 hover:text-fg'}`}
          >
            {label} <span className="font-mono">{count(f)}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 text-sm text-fg-3">Nothing matches.</p>
      ) : (
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {shown.map((c, i) => (
            <li key={`${c.at}-${i}`} className="py-3">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-mono text-xs text-fg-3">{ago(c.at, now)}</span>
                  <span className="font-mono text-xs text-fg-2">{c.method ?? ''} {c.path ?? CHANNEL[c.channel] ?? c.channel}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[11px] ${c.category ? 'bg-fail/15 text-fail' : 'bg-ink-800 text-fg-3'}`}>
                    {c.category ? CATEGORY[c.category] ?? c.category : 'No attack'}
                  </span>
                  {c.agent ? <span className="rounded bg-shell/15 px-1.5 py-0.5 text-[11px] text-shell">Agent</span> : null}
                  <span className="text-xs text-fg-3">{places[c.decoy] ?? c.decoy}</span>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] text-fg-3">
                      Source {c.source ?? 'unknown'} (scrambled){c.truncated ? ' · shortened here, full text kept in the database' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(c.body)}
                      className="rounded-md border border-white/[0.08] px-2 py-0.5 text-[11px] text-fg-3 transition-colors hover:text-fg"
                    >
                      Copy text
                    </button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
