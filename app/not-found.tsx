import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/site/SiteShell';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-ink-900 text-fg">
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-24 pt-20">
        <p className="font-mono text-xs text-lamp">Specimen not found · 404</p>
        <h1 className="mt-5 max-w-2xl font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.015em]">
          Nothing turned up in this trap
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-[1.6] text-fg-2">
          The page you were after isn’t here. If someone shared a report link with you, it may have expired or been turned off.
        </p>
        <Link
          href="/"
          className="mt-9 inline-flex h-12 items-center rounded-lg border border-white/[0.08] bg-ink-800 px-5 font-medium transition-colors duration-150 hover:bg-ink-850"
        >
          Back to the home page
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
