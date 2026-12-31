import Link from 'next/link';
import { PentagonMark } from '@/components/brand/PentagonMark';

// Header and footer for the pages around the landing page (docs, about, sign-in, errors),
// matching the landing page's nav and type.

export function SiteHeader({ current }: { current?: 'docs' | 'attacks' | 'research' | 'about' | 'login' }) {
  const link = (href: string, label: string, key: string, hideOnPhone = true) => (
    <Link
      href={href}
      aria-current={current === key ? 'page' : undefined}
      className={`${hideOnPhone ? 'hidden sm:inline' : ''} transition-colors duration-150 hover:text-fg ${current === key ? 'text-fg' : 'text-fg-2'}`}
    >
      {label}
    </Link>
  );
  return (
    <>
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink-800 focus:px-3 focus:py-2"
    >
      Skip to content
    </a>
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70">
        <PentagonMark size={24} />
        <span className="text-[17px] font-medium text-fg">CyberTope</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-6 text-sm">
        {link('/docs', 'Docs', 'docs')}
        {link('/attacks', 'Attacks', 'attacks')}
        {link('/research', 'Research', 'research')}
        {link('/about', 'About', 'about')}
        {link('/login', 'Sign in', 'login', false)}
        <Link
          href="/register"
          className="inline-flex h-9 items-center rounded-lg bg-lamp px-4 font-medium text-ink-950 transition-[background-color,transform] duration-150 hover:bg-lamp-hover active:scale-[0.97]"
        >
          Join the waitlist
        </Link>
      </nav>
    </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-sm">
        <div className="flex items-center gap-2">
          <PentagonMark size={18} />
          <span className="text-fg-2">CyberTope</span>
        </div>
        <div className="flex flex-wrap gap-6 text-fg-3">
          <Link href="/docs" className="transition-colors duration-150 hover:text-fg">Docs</Link>
          <Link href="/attacks" className="transition-colors duration-150 hover:text-fg">Attack library</Link>
          <Link href="/research" className="transition-colors duration-150 hover:text-fg">Research Lab</Link>
          <Link href="/about" className="transition-colors duration-150 hover:text-fg">About</Link>
          <a href="https://github.com/penblack/Cybertope" className="transition-colors duration-150 hover:text-fg" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
        <p className="w-full font-mono text-xs text-fg-3 sm:w-auto">© 2026 CyberTope</p>
      </div>
    </footer>
  );
}

export function Code({ children }: { children: string }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-lg border border-white/[0.06] bg-ink-950 px-4 py-3 font-mono text-[13px] leading-6 text-fg-2">
      {children}
    </pre>
  );
}
