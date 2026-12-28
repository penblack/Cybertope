import Link from 'next/link';
import type { Metadata } from 'next';
import { NOINDEX } from '@/lib/seo';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';
import { SignInForm } from '@/components/auth/SignInForm';

// Sign-in is for invited beta users, so it stays out of search results.
export const metadata: Metadata = {
  title: 'Sign in · CyberTope',
  description: 'Sign in to CyberTope with an email link. The beta is invite-only.',
  alternates: { canonical: '/login' },
  robots: NOINDEX,
};
export const dynamic = 'force-dynamic';

// Sign-in opens to invited beta testers once NEXT_PUBLIC_BETA_OPEN=1 is set in Vercel
// along with the new Supabase project's keys. Until then the page says so.
const BETA_OPEN = process.env.NEXT_PUBLIC_BETA_OPEN === '1';

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="flex min-h-screen flex-col bg-ink-900 text-fg">
      <SiteHeader current="login" />
      <main id="main" className="mx-auto grid w-full max-w-6xl flex-1 gap-16 px-6 pb-24 pt-14 lg:grid-cols-[1fr_0.85fr] lg:pt-20">
        <div>
          <p className="font-mono text-xs text-fg-3">{BETA_OPEN ? 'Beta testers' : 'Beta · not open yet'}</p>
          <h1 className="mt-5 max-w-xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em]">
            {BETA_OPEN ? 'Sign in to CyberTope' : 'Accounts open with the beta'}
          </h1>
          <p className="mt-6 max-w-[32rem] text-lg leading-[1.6] text-fg-2">
            {BETA_OPEN
              ? 'We’ll email you a sign-in link. Accounts are invite-only during the beta, so use the address your invite went to.'
              : 'We’re inviting teams in small groups. Join the waitlist and we’ll email you when your spot opens; your account will be ready then.'}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-ink-850 p-6 sm:p-8">
          {BETA_OPEN ? (
            <SignInForm initialError={searchParams.error ? 'That sign-in link didn’t work or has expired. Please ask for a new one.' : ''} />
          ) : (
            <div>
              <p className="font-mono text-xs text-lamp">Not open yet</p>
              <p className="mt-3 text-xl font-medium">Sign-in isn’t available yet.</p>
              <p className="mt-2 text-sm leading-[1.6] text-fg-2">Get on the waitlist and you’ll be among the first invited.</p>
              <Link
                href="/register"
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-lg bg-lamp px-5 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]"
              >
                Join the waitlist
              </Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
