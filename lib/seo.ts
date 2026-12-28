import type { Metadata } from 'next';

// One place for the site's search and link-preview details.
// www is the primary domain on Vercel; the bare domain redirects to it.
export const SITE_URL = 'https://www.cybertope.com';
export const SITE_NAME = 'CyberTope';

export const SITE_TITLE = 'CyberTope: AI agent and prompt injection security testing';
export const SITE_DESCRIPTION =
  'CyberTope tests AI agents and MCP tools for prompt injection and tool abuse, using attacks caught by its own decoys. Free beta for small teams.';

export const OG_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'CyberTope: prompt injection and tool abuse testing for AI agents',
};

// Metadata for one public page: title, description, canonical URL and link previews.
// Next merges openGraph shallowly, so each page repeats the image and site name.
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

// Pages that should never show up in search results.
export const NOINDEX: Metadata['robots'] = { index: false, follow: false, nocache: true };
