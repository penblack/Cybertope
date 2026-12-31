# CyberTope Research Labs articles

Each article is one Markdown file in this folder. The file name is the address:
`decoy-first-week.md` is published at `https://www.cybertope.com/labs/decoy-first-week`.
Use lowercase letters, numbers and dashes only. Files starting with `_` are ignored.

Start the file with this block, then write the article in Markdown below it:

```
---
title: What our decoys caught in their first three days
description: One or two sentences for search results and link previews (about 150 characters).
date: 2027-01-05
author: CyberTope Research Labs
tags: decoys, MCP, threat intel
period: Dec 28 to Dec 30, 2026
draft: true
---
```

- `date` is the publish date, written as YYYY-MM-DD. Articles are listed newest first.
- `period` (optional) says which stretch of decoy data the article covers.
- `updated` (optional, YYYY-MM-DD) shows a "Last updated" line.
- `series` (optional) puts the article in a series, such as `Weekly field notes`.
- `techniques` (optional) lists field guide behaviors the article covers, by id, such as
  `mcp-server-sweep, secrets-file-hunt`. They show as a box under the article, and the
  build fails on an id that `lib/labs-field-guide.ts` doesn't have.
- `draft: true` keeps the article off the live site. It still shows on preview
  deployments, so it can be read in place before it goes out. Change it to `false`
  (or remove the line) to publish.
- The GitHub repository is public, so anything committed here, drafts included, can be
  read there. Keep an article out of the repository until it has been approved.

Copy `_template.md` for a full article, or `_weekly-template.md` for a short weekly
field note (fixed parts: this week in numbers, new on the decoys, still going, what to do
this week). Each article follows the same order: what happened, how it
worked, how you could stop it, where CyberTope fits, limits and what's next. When an attack
gets through or gets far on a decoy, that is the story.

The body supports headings (`##`, `###`), paragraphs, **bold**, *italic*, `code`,
[links](https://example.com), lists, `>` quotes, code blocks, `---` rules and simple
pipe tables. Raw HTML is shown as text, never run.

Before publishing, check the article against the rules in
`.claude/skills/threat-report/SKILL.md`: no raw captures, no attacker text beyond a few
words, no IPs, domains, keys or anything that identifies a person or company, and only
claims our own numbers back. A person approves every article before it goes live.

New articles join the sitemap, the Labs index and the feed at `/labs/feed.xml`
automatically, each with its own link-preview image.

## Moving Labs to its own subdomain later

All links and canonical URLs come from `lib/labs-config.ts`. To move to
labs.cybertope.com: change `LABS_ORIGIN` and `LABS_PATH` there, add the domain to the
Vercel project (and its DNS record at Porkbun), rewrite that host to the `/labs` routes in
`middleware.ts`, and add a permanent redirect from `/labs/:path*` on www to the new host
in `next.config.mjs`.

## The field guide

`lib/labs-field-guide.ts` holds one entry per behavior the decoys have seen or that we
watch for. Each gets a page at `/labs/field-guide/<id>`, a row in `/labs/field-guide.json`
and a sitemap entry. When an article finds a new behavior, add the entry there first, with
counts and the window they cover, then list its id in the article's `techniques`. Check a
MITRE ID on MITRE's own site before adding it. Aggregates only: no addresses, networks,
keys or captured text.
