import Link from 'next/link';
import { LabsMark } from '@/components/brand/LabsMark';
import { labsHref } from '@/lib/labs-config';

// The Labs masthead sits under the main site header, so Research Labs reads as its own
// publication while keeping CyberTope's nav. Built from labs-config so it moves with the section.
export function LabsMasthead({ current }: { current?: 'dashboard' } = {}) {
  return (
    <div className="border-y border-lamp/20 bg-[linear-gradient(90deg,rgba(201,164,126,0.07),transparent_60%)]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-6">
        <Link href={labsHref()} className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70">
          <LabsMark size={30} />
          <span className="flex items-baseline gap-2">
            <span className="font-serif text-[20px] font-medium leading-none text-fg">Research Labs</span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-lamp-ink sm:inline">by CyberTope</span>
          </span>
        </Link>
        <nav aria-label="Research Labs" className="flex items-center gap-5 font-mono text-[12px] text-fg-3">
          <Link href={labsHref()} className="hidden transition-colors duration-150 hover:text-fg sm:inline">All research</Link>
          <Link
            href={labsHref('dashboard')}
            aria-current={current === 'dashboard' ? 'page' : undefined}
            className={`transition-colors duration-150 hover:text-fg ${current === 'dashboard' ? 'text-fg' : ''}`}
          >
            Dashboard
          </Link>
          <Link href={labsHref('field-guide')} className="transition-colors duration-150 hover:text-fg">Field guide</Link>
          <Link href={labsHref('methodology')} className="hidden transition-colors duration-150 hover:text-fg sm:inline">Method</Link>
          <a href={`${labsHref()}/feed.xml`} className="hidden transition-colors duration-150 hover:text-fg md:inline">RSS</a>
        </nav>
      </div>
    </div>
  );
}
