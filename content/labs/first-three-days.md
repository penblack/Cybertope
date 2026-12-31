---
title: Someone is sweeping the internet for open MCP servers
description: In their first three days online, our decoys logged 1,425 requests. Six visits came looking for an AI tool server, each running the same seven-step script.
date: 2026-12-31
author: CyberTope Research Labs
tags: MCP, decoys, scanning
period: Dec 28 to Dec 30, 2026
techniques: mcp-server-sweep, secrets-file-hunt, wordpress-probe, router-login-probe, database-admin-probe
---

AI agents reach their tools more and more through MCP, the Model Context Protocol. An MCP server that answers on the open internet is a door to every tool behind it. We put decoys online that look like small AI services, to see how quickly someone comes knocking and what they try once they find one.

This write-up covers the decoys' first 61 hours, Dec 28 to Dec 30, 2026. Nothing got past discovery in that time. What did show up is a scripted sweep that hunts for open MCP servers, and it found ours within a day.

## What happened

- **1,425 requests** reached the decoys in **484 separate visits** from **39 countries**.
- About 95% was ordinary background noise: automated scanners checking every server they find for old software and leaked files.
- **Six visits went looking for an MCP server.** The first came about 14 hours after the first decoy went live, and the sweep came back on each of the three days.
- **None of the six tried to use a tool.** Nothing arrived at the chat or model addresses that an AI service would normally offer either.

The background noise is worth a glance, because it is what any new server faces:

| What they were after | Requests | Visits |
|---|---:|---:|
| The front page, as a first check | 342 | 302 |
| A secrets file that apps often use for passwords and keys | 248 | 42 |
| WordPress login and setup pages | 119 | 65 |
| Logins for old home and office routers | 85 | 70 |
| Database admin tools | 7 | 7 |

The secrets-file hunt was the most persistent. Those 248 requests tried 149 different names and places for the same kind of file, and one visit tried 61 of them in a row.

## How the MCP sweep worked

Every one of the six visits ran the same seven steps:

1. Load the front page, twice.
2. Fetch the site icon.
3. Check four common addresses where an MCP server usually answers: `/mcp`, `/mcp/`, `/api/mcp` and `/sse`.

The four MCP checks landed within about a fifth of a second of each other, and their order shuffled from visit to visit. Five visits came from the UK and one from Germany, all through the same hosting network, and they found both decoys.

Each request only asked whether a server was there. None asked for the list of tools, and none came back for a second look after the decoy answered. This reads like a survey: someone building a map of which servers expose MCP, most likely to return later to the ones that look open.

Our decoys also flag requests whose timing and headers look more like an AI agent than a fixed script. 26 requests matched, and the MCP visits were among them. Their identical seven-step pattern reads as a script, though, not an agent deciding what to do next. Our flag is too generous, and we are tightening it before we report agent traffic as such.

## How you could stop it

- **Require a token before discovery.** If `/mcp` answers nothing useful without credentials, a survey like this one records you as a dead end and moves on.
- **Don't count on an unusual address.** The sweep checked four common ones. A custom path cuts down drive-by hits, but it is not protection.
- **Keep tool servers off the open internet when you can.** An MCP server that only your agent uses can usually sit behind a private network or a local connection.
- **Watch for the fingerprint.** A front page load, an icon fetch and several MCP addresses within a second, from a hosting network, is easy to spot in your logs and to block.

## Where CyberTope fits

CyberTope does not scan your network for exposed servers, so it would not have flagged the open door itself. It is built for what comes after discovery: the visitor who does get a list of your tools and starts using them.

- `cybertope mcp` reads every tool description your MCP server hands out and flags poisoning, such as hidden instructions, requests for secrets and rules that hijack other tools. A survey like this one is how an attacker learns which servers to come back to, and the descriptions are the first thing they read.
- The [attack library](/attacks) runs tool-abuse and poisoned-tool tests against your agent, to check that it won't take a harmful action just because a tool result or description tells it to.
- What the decoys catch feeds the library. If a later visitor goes past discovery and starts calling tools, that technique becomes a test, and a write-up here.

## Limits

This is a small network over a short window: two decoys, one in North America and one in Europe, for under three days. A request is an attempt, not a success, and six visits are a pattern to watch, not a trend. One decoy received about 60% of all traffic, so its numbers weigh more than the other's. We report countries and networks only broadly, and we never publish addresses, raw captures or anything that identifies a person.

## What's next

We'll keep watching whether the sweep returns, and whether any visitor moves from finding MCP servers to using them. When an attack gets through or gets far on a decoy, we'll write up how it worked, how it could have been stopped and where CyberTope would have helped.
