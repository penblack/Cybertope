// Where CyberTope Research Labs lives. Everything in the section builds its links and
// canonical URLs from these two values, so moving Labs to its own subdomain later is a
// small change: set LABS_ORIGIN to 'https://labs.cybertope.com' and LABS_PATH to '',
// add the domain in Vercel, rewrite that host to the /labs routes in middleware, and
// 308-redirect www.cybertope.com/labs/* to the new address.
export const LABS_NAME = 'CyberTope Research Labs';
export const LABS_ORIGIN = 'https://www.cybertope.com';
export const LABS_PATH = '/labs';

// Site-relative link inside the section, e.g. labsHref('first-week') -> /labs/first-week
export const labsHref = (slug = '') => `${LABS_PATH}${slug ? `/${slug}` : ''}` || '/';
// Absolute URL, for canonicals, feeds, sitemaps and structured data.
export const labsUrl = (slug = '') => `${LABS_ORIGIN}${labsHref(slug)}`;
