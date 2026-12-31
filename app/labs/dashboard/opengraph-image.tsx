import { labsCard, OG_SIZE } from '@/lib/labs-og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'CyberTope Research Labs: live dashboard of attack types caught by our decoys';

export default function Image() {
  return labsCard('What our decoys catch', 'Live dashboard: share of requests by attack type');
}
