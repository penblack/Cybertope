import { pentagonFacets } from '@/components/brand/PentagonMark';

// Research Labs mark: the CyberTope pentagon inside the outline of a lab flask,
// drawn flat in the same tan and bronze so it reads as a sibling of the main mark.
export const FLASK_PATH =
  'M12.6 3.2 H19.4 M13.6 3.2 V11.4 L5.2 26.4 Q4.3 28.6 6.8 28.8 H25.2 Q27.7 28.6 26.8 26.4 L18.4 11.4 V3.2';
// Places the 32x32 pentagon low in the flask's body.
export const PENTAGON_IN_FLASK = 'translate(16 22.1) scale(0.44) translate(-16 -15.4)';

export function LabsMark({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} role="img" aria-label="CyberTope Research Labs">
      <path d={FLASK_PATH} fill="none" stroke="#c9a47e" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      <g transform={PENTAGON_IN_FLASK}>{pentagonFacets()}</g>
    </svg>
  );
}
