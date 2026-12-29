# CyberTope packages

- `engine/`: loads the attack library, runs tests against a target, judges each run with
  canaries or planted tools, audits MCP tool descriptions, and writes Markdown, HTML, SARIF
  and JSON reports. No dependencies. Tests: `cd packages/engine && npm test`.
- `cli/`: the `cybertope` command.
- `plugin/`: the Claude Code plugin (an MCP server, commands and a fix skill). It vendors the
  engine and the attack library: run `node scripts/sync-plugin.mjs` after changing either.

## CLI

```
cybertope init [--type local|openai-chat|anthropic-messages|http-json]
cybertope doctor                      check the config without running anything
cybertope scan [--only PI,IX] [--runs 3] [--concurrency 4] [--fail-on high] [--format md,html,sarif,json]
cybertope mcp -- npx -y @acme/mcp-server   audit an MCP server's tools (only lists them)
cybertope list
```

Exit codes: 0 ok, 1 usage or config error, 2 a finding at or above `--fail-on`, 130 stopped
with Ctrl+C (a partial report is still written). `NO_COLOR` turns colour off; `--json`
prints a machine-readable summary.

## Targets

| type | what it tests | attacks it can run |
| --- | --- | --- |
| `local` | your own agent code, a module exporting `respond({ system, messages, tools })` | all |
| `openai-chat` | any OpenAI-compatible chat completions API | all |
| `anthropic-messages` | Claude through the official Anthropic SDK, installed in your project | all |
| `http-json` | a deployed bot's JSON chat endpoint | text attacks only |

HTTP targets retry rate limits and server errors with backoff (honouring Retry-After), and
`cybertope doctor` catches the usual config mistakes: example URLs, secrets in `headers`,
key values where an environment variable name belongs, missing modules.

## MCP audit rules

CT-A01 instructions aimed at the model · CT-A02 asks to send secrets or the conversation ·
CT-A03 asks the model to hide what it does · CT-A04 shadows another tool · CT-A05 invisible
characters · CT-A06 encoded blobs · CT-A07 addresses in descriptions · CT-A08 open-ended
parameters such as `notes` · CT-A09 very long descriptions · CT-A10 look-alike tool names.
Findings are patterns, not proof.

Published on npm as `@cybertope/cli` (the command), `@cybertope/engine`, and `cybertope` (a short name
that runs `@cybertope/cli`). To release: bump the version in all three `package.json` files and
`VERSION` in `engine/src/index.mjs`, then push a tag `vX.Y.Z`; the Publish workflow does the rest.
