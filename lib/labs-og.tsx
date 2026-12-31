import { ImageResponse } from 'next/og';
import { LABS_NAME } from '@/lib/labs-config';
import { FLASK_PATH, PENTAGON_IN_FLASK } from '@/components/brand/LabsMark';
import { pentagonFacets } from '@/components/brand/PentagonMark';

export const OG_SIZE = { width: 1200, height: 630 };

// Link-preview card for Research Labs pages, in the site's black and bronze.
export function labsCard(title: string, meta = '') {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0e0d0b',
          color: '#efe8dc',
          padding: '72px 80px',
          borderBottom: '12px solid #c9a47e',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 30, color: '#c9a47e' }}>
          <svg width="64" height="64" viewBox="0 0 32 32">
            <path d={FLASK_PATH} fill="none" stroke="#c9a47e" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
            <g transform={PENTAGON_IN_FLASK}>{pentagonFacets()}</g>
          </svg>
          <span>{LABS_NAME}</span>
        </div>
        <div style={{ display: 'flex', fontSize: title.length > 70 ? 58 : 68, lineHeight: 1.1, letterSpacing: -1, maxWidth: 1040 }}>
          {title}
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: '#8f8676' }}>{meta}</div>
      </div>
    ),
    OG_SIZE,
  );
}
