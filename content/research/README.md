# Research Lab articles

Each article is one Markdown file in this folder. The file name is the address:
`decoy-first-week.md` is published at `https://www.cybertope.com/research/decoy-first-week`.
Use lowercase letters, numbers and dashes only. Files starting with `_` are ignored.

Start the file with this block, then write the article in Markdown below it:

```
---
title: What our decoys caught in their first three days
description: One or two sentences for search results and link previews (about 150 characters).
date: 2027-01-05
author: CyberTope Research Lab
tags: decoys, MCP, threat intel
period: Dec 28 to Dec 30, 2026
draft: true
---
```

- `date` is the publish date, written as YYYY-MM-DD. Articles are listed newest first.
- `period` (optional) says which stretch of decoy data the article covers.
- `updated` (optional, YYYY-MM-DD) shows a "Last updated" line.
- `draft: true` keeps the article off the live site. It still shows on preview
  deployments, so it can be read in place before it goes out. Change it to `false`
  (or remove the line) to publish.
- The GitHub repository is public, so anything committed here, drafts included, can be
  read there. Keep an article out of the repository until it has been approved.

The body supports headings (`##`, `###`), paragraphs, **bold**, *italic*, `code`,
[links](https://example.com), lists, `>` quotes, code blocks, `---` rules and simple
pipe tables. Raw HTML is shown as text, never run.

Before publishing, check the article against the rules in
`.claude/skills/threat-report/SKILL.md`: no raw captures, no attacker text beyond a few
words, no IPs, domains, keys or anything that identifies a person or company, and only
claims our own numbers back. A person approves every article before it goes live.

New articles join the sitemap, the Research Lab index and the feed at `/research/feed.xml`
automatically, each with its own link-preview image.
