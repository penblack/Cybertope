'use client';

import { useState } from 'react';
import { createBrowserClient } from '@supabase/auth-helpers-nextjs';

export function SignInForm({ initialError = '' }: { initialError?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>(initialError ? 'error' : 'idle');
  const [message, setMessage] = useState(initialError);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email') || '').trim();
    setState('sending');
    setMessage('');
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    // Same answer either way, so the form doesn't reveal who has an account.
    if (error && error.status !== 400 && error.status !== 422) {
      setState('error');
      setMessage('We couldn’t send the link just now. Please try again in a minute.');
    } else setState('sent');
  }

  if (state === 'sent')
    return (
      <div role="status">
        <p className="font-mono text-xs text-lamp">Check your email</p>
        <p className="mt-3 text-xl font-medium">If that address has an invite, a sign-in link is on its way.</p>
        <p className="mt-2 text-sm leading-[1.6] text-fg-2">The link works once and expires in an hour.</p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="si-email" className="text-sm font-medium">Email</label>
        <input
          id="si-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          className="mt-1.5 block w-full rounded-lg border border-white/[0.1] bg-ink-900 px-3.5 py-2.5 text-[15px] text-fg placeholder:text-fg-3 transition-colors duration-150 focus:border-lamp/60 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={state === 'sending'}
        className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97] disabled:opacity-60"
      >
        {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
      </button>
      {state === 'error' && <p role="alert" className="text-sm text-fail">{message}</p>}
    </form>
  );
}
