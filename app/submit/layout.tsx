import type { Metadata } from 'next';
import { NOINDEX } from '@/lib/seo';

// Signed-in pages from the old hosted flow: keep them out of search results.
export const metadata: Metadata = { robots: NOINDEX };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
