import { allArticles, findArticle, formatDate } from '@/lib/labs';
import { LABS_NAME } from '@/lib/labs-config';
import { labsCard, OG_SIZE } from '@/lib/labs-og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'CyberTope Research Labs article';

export function generateStaticParams() {
  return allArticles().map((a) => ({ slug: a.slug }));
}

export default function Image({ params }: { params: { slug: string } }) {
  const a = findArticle(params.slug);
  if (!a) return labsCard(LABS_NAME);
  return labsCard(a.title, [formatDate(a.date), a.period ? `Data: ${a.period}` : ''].filter(Boolean).join('   ·   '));
}
