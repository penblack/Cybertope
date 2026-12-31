import { allArticles } from '@/lib/labs';
import { LABS_NAME, labsUrl } from '@/lib/labs-config';

export const dynamic = 'force-static';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// RSS feed of published CyberTope Research Labs articles.
export function GET() {
  const items = allArticles()
    .filter((a) => !a.draft)
    .map((a) => {
      const url = labsUrl(a.slug);
      return `<item><title>${esc(a.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${a.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(a.description)}</description></item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${LABS_NAME}</title><link>${labsUrl()}</link><description>Findings from CyberTope's decoy network.</description><language>en-us</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
