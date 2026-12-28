'use client';

import { useState } from 'react';

const ROLES = [
  ['developer', 'I build the agent'],
  ['security', 'I secure it'],
  ['founder', 'I run the company'],
  ['other', 'Something else'],
] as const;

export function WaitlistForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState('sending');
    setMessage('');
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          role: form.get('role') || undefined,
          building: form.get('building') || undefined,
          website: form.get('website') || undefined,
          source: new URLSearchParams(window.location.search).get('ref') || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setState('done');
      else {
        setState('error');
        setMessage(data.error || 'Something went wrong. Please try again.');
      }
    } catch {
      setState('error');
      setMessage('We couldn’t reach the server. Please try again.');
    }
  }

  if (state === 'done') {
    return (
      <div role="status" className="py-6">
        <p className="font-mono text-xs text-lamp">Specimen logged</p>
        <p className="mt-3 text-xl font-medium">You’re on the list.</p>
        <p className="mt-2 text-sm leading-[1.6] text-fg-2">We’ll email you when your spot in the beta opens.</p>
      </div>
    );
  }

  const field =
    'mt-1.5 block w-full rounded-lg border border-white/[0.1] bg-ink-900 px-3.5 py-2.5 text-[15px] text-fg placeholder:text-fg-3 transition-colors duration-150 ease-field focus:border-lamp/60 focus:outline-none';

  return (
    <form onSubmit={onSubmit} noValidate={false} className="space-y-5">
      <div>
        <label htmlFor="wl-email" className="text-sm font-medium">Work email</label>
        <input id="wl-email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={field} />
      </div>
      <fieldset>
        <legend className="text-sm font-medium">Your role <span className="text-fg-3">(optional)</span></legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {ROLES.map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.08] bg-ink-900 px-3 py-2 text-sm text-fg-2 transition-colors duration-150 ease-field has-[:checked]:border-lamp/50 has-[:checked]:text-fg hover:border-white/[0.16]">
              <input type="radio" name="role" value={value} className="accent-[#c9a47e]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="wl-building" className="text-sm font-medium">What are you building? <span className="text-fg-3">(optional)</span></label>
        <textarea id="wl-building" name="building" rows={3} maxLength={500} placeholder="A support agent that issues refunds, an MCP server for our API…" className={field} />
      </div>
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <button
        type="submit"
        disabled={state === 'sending'}
        className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-lamp px-5 font-medium text-ink-900 transition-colors duration-150 ease-field hover:bg-lamp-hover disabled:opacity-60"
      >
        {state === 'sending' ? 'Adding you…' : 'Join the waitlist'}
      </button>
      {state === 'error' && (
        <p role="alert" className="text-sm text-fail">{message}</p>
      )}
      <p className="text-xs leading-5 text-fg-3">We use your email only to invite you to the beta and send beta updates. Unsubscribe any time.</p>
    </form>
  );
}
