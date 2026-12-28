import Link from 'next/link';
import type { Metadata } from 'next';
import { PentagonMark } from '@/components/brand/PentagonMark';
import { WaitlistForm } from '@/components/waitlist/WaitlistForm';

export const metadata: Metadata = {
  title: 'Join the beta waitlist · CyberTope',
  description: 'Get early access to CyberTope, prompt injection and tool abuse testing for AI agents.',
};

// The beta is invite-only, so "register" is the waitlist for now.
export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-fg">
      <header className="mx-auto flex h-16 max-w-6xl items-center px-6">
        <Link href="/" className="flex items-center gap-2">
          <PentagonMark size={24} />
          <span className="text-[17px] font-medium">CyberTope</span>
        </Link>
      </header>
      <main className="mx-auto grid max-w-6xl gap-16 px-6 pb-24 pt-12 lg:grid-cols-[1fr_0.9fr] lg:pt-20">
        <div>
          <p className="font-mono text-xs text-fg-3">Free beta · small groups</p>
          <h1 className="mt-5 max-w-xl text-[40px] font-medium leading-[1.08] tracking-[-0.02em]">
            Get on the list for the CyberTope beta
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-[1.6] text-fg-2">
            We’re letting teams in a few at a time, starting with people building agents that call tools or
            MCP servers. We’ll email you when your spot opens. No card needed.
          </p>
          <ul className="mt-10 space-y-3 text-sm text-fg-2">
            <li className="flex gap-3"><span className="font-mono text-lamp">01</span>The scanner and Claude Code plugin, free during the beta</li>
            <li className="flex gap-3"><span className="font-mono text-lamp">02</span>New attacks from our decoys each month</li>
            <li className="flex gap-3"><span className="font-mono text-lamp">03</span>A direct line to us while we build</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-ink-850 p-6 sm:p-8">
          <WaitlistForm />
        </div>
      </main>
    </div>
  );
}
