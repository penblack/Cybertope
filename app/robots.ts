import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// Public pages are open to crawlers. Private, signed-in and API paths are not.
// These pages also send noindex, for any crawler that ignores this file.
const PRIVATE_PATHS = [
  '/ops/',
  '/api/',
  '/auth/',
  '/r/',
  '/dashboard',
  '/submit',
  '/assessment/',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PATHS }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
