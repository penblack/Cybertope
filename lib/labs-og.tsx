import { ImageResponse } from 'next/og';
import { LABS_NAME } from '@/lib/labs-config';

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
          <svg width="48" height="48" viewBox="0 0 32 32">
            <polygon points="16,2.3 29.79,12.32 24.52,28.53 7.48,28.53 2.21,12.32" fill="#c9a47e" />
            <polygon points="16,9.3 23.13,14.48 20.41,22.87 11.59,22.87 8.87,14.48" fill="#9a6f45" />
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
