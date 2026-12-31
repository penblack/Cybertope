import { labsCard, OG_SIZE } from '@/lib/labs-og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'CyberTope Research Labs: threat research from our decoy network';

export default function Image() {
  return labsCard('Threat research from the field', 'What our decoys catch, written up from our own data');
}
