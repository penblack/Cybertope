import { BEHAVIORS, FIELD_GUIDE_UPDATED } from '@/lib/labs-field-guide';
import { LABS_NAME, labsUrl } from '@/lib/labs-config';

export const dynamic = 'force-static';

// The field guide as JSON, for defenders who want to pull it into their own tools.
// Behaviors and aggregate counts only: no addresses, networks, keys or captured text.
export function GET() {
  const body = {
    name: `${LABS_NAME} field guide`,
    url: labsUrl('field-guide'),
    updated: FIELD_GUIDE_UPDATED,
    note: 'Counts come from CyberTope decoys only and cover the window stated on each behavior. Aggregates only.',
    behaviors: BEHAVIORS.map((b) => ({
      id: b.id,
      name: b.name,
      status: b.status,
      risk: b.risk,
      summary: b.summary,
      spot: b.spot,
      stop: b.stop,
      observed: b.observed ?? null,
      maps: b.maps,
      url: labsUrl(`field-guide/${b.id}`),
      articles: b.articles.map((s) => labsUrl(s)),
    })),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
  });
}
