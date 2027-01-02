import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '@/lib/seo';
import { allAttacks, familyOf, FAMILY_NAME, FAMILY_BLURB } from '@/lib/attacks';
import { allArticles } from '@/lib/labs';
import { LABS_NAME, labsUrl } from '@/lib/labs-config';
import { BEHAVIORS } from '@/lib/labs-field-guide';

export const dynamic = 'force-static';

// A plain-text map of the site for AI assistants and answer engines, in the llms.txt
// format (https://llmstxt.org). Built from the same data as the pages, so it stays current.
export function GET() {
  const articles = allArticles().filter((a) => !a.draft);
  const attacks = allAttacks();
  const families = Array.from(new Set(attacks.map(familyOf)));

  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    'CyberTope is a command line tool and Claude Code plugin that runs prompt injection and tool abuse attacks against an AI agent you build, and reports which ones got through. Each attack has a yes or no pass rule, proved with a planted canary secret or a planted tool the agent must not call. Scans run on your own machine or in CI with your own model keys. The CLI is free and open source on npm (`npx cybertope init`). The attack library grows from decoys: fake AI services that CyberTope runs on the open internet to record what attackers and automated attack agents try.',
    '',
    '## Start here',
    '',
    `- [Docs](${SITE_URL}/docs): install the CLI, point it at an agent, run scans in CI, audit an MCP server before installing it, read results and exit codes.`,
    `- [Attack library](${SITE_URL}/attacks): every attack CyberTope runs, with its technique, OWASP LLM Top 10 mapping, severity and pass rule.`,
    `- [About](${SITE_URL}/about): why the tests come from decoys, and the ground rules every scan follows.`,
    `- [Join the beta](${SITE_URL}/register): accounts, scan history and shareable reports, opening in small groups.`,
    '',
    `## ${LABS_NAME}`,
    '',
    `- [Research Labs](${labsUrl()}): articles on what CyberTope's decoys catch, how it worked and how to stop it.`,
    `- [Live attack-types dashboard](${labsUrl('dashboard')}): share of decoy traffic by attack type, updated every few minutes.`,
    `- [Field guide](${labsUrl('field-guide')}): behaviors seen on the decoys, how to spot them in your logs and how to stop them, mapped to MITRE ATLAS and ATT&CK.`,
    `- [Methodology](${labsUrl('methodology')}): how the decoys work, what is recorded and what is redacted.`,
    `- [RSS feed](${labsUrl('feed.xml')}) and [field guide JSON](${labsUrl('field-guide.json')}).`,
    ...articles.map((a) => `- [${a.title}](${labsUrl(a.slug)}) (${a.date}): ${a.description}`),
    '',
    '## Field guide entries',
    '',
    ...BEHAVIORS.map((b) => `- [${b.name}](${labsUrl(`field-guide/${b.id}`)}): ${b.summary}`),
    '',
    '## Attack families',
    '',
    ...families.map((f) => {
      const n = attacks.filter((a) => familyOf(a) === f).length;
      return `- ${FAMILY_NAME[f] ?? f} (${n} attacks): ${FAMILY_BLURB[f] ?? ''}`.trimEnd();
    }),
    '',
    '## Optional',
    '',
    '- [Source code on GitHub](https://github.com/penblack/Cybertope)',
    '- [CLI on npm](https://www.npmjs.com/package/cybertope)',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
