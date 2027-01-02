import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { allAttacks } from '@/lib/attacks';
import { allArticles } from '@/lib/labs';
import { labsUrl } from '@/lib/labs-config';
import { BEHAVIORS } from '@/lib/labs-field-guide';

// Only public marketing and docs pages. Private, signed-in, shared-report and
// decoy-related paths are left out on purpose.
// Only articles carry a lastModified date. A build-time date on every page tells search
// engines that everything changed on every deploy, which teaches them to ignore the field.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = undefined;
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/docs`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/attacks`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: labsUrl(), lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: labsUrl('dashboard'), lastModified, changeFrequency: 'daily', priority: 0.7 },
    { url: labsUrl('field-guide'), lastModified, changeFrequency: 'weekly', priority: 0.7 },
    ...BEHAVIORS.map((b) => ({ url: labsUrl(`field-guide/${b.id}`), lastModified, changeFrequency: 'monthly' as const, priority: 0.6 })),
    { url: labsUrl('methodology'), lastModified, changeFrequency: 'monthly', priority: 0.5 },
    ...allArticles()
      .filter((a) => !a.draft)
      .map((a) => ({
        url: labsUrl(a.slug),
        lastModified: new Date(`${a.updated ?? a.date}T12:00:00Z`),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      })),
    { url: `${SITE_URL}/register`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/llms.txt`, lastModified, changeFrequency: 'weekly', priority: 0.3 },
    ...allAttacks().map((a) => ({
      url: `${SITE_URL}/attacks/${a.id.toLowerCase()}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];
}
