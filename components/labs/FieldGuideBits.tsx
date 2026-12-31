import type { Behavior } from '@/lib/labs-field-guide';
import { RISK_LABEL } from '@/lib/labs-field-guide';

const RISK_CLASS: Record<Behavior['risk'], string> = {
  noise: 'border-white/[0.1] text-fg-3',
  watch: 'border-lamp/40 text-lamp-ink',
  high: 'border-fail/40 text-fail',
};

export function RiskPill({ risk }: { risk: Behavior['risk'] }) {
  return <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${RISK_CLASS[risk]}`}>{RISK_LABEL[risk]}</span>;
}

export function StatusPill({ status }: { status: Behavior['status'] }) {
  return status === 'seen' ? (
    <span className="rounded-full border border-pass/40 px-2.5 py-0.5 font-mono text-[11px] text-pass">Seen on our decoys</span>
  ) : (
    <span className="rounded-full border border-dashed border-white/[0.15] px-2.5 py-0.5 font-mono text-[11px] text-fg-3">Watching for, not seen yet</span>
  );
}

export const fmtDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
