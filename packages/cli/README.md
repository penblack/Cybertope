# @cybertope/cli

Test your AI agent and its tools against prompt injection and tool abuse, from the command line.
CyberTope runs a library of real attacks against your agent, judges each run with canaries and
planted tools, and writes Markdown, HTML, SARIF and JSON reports.

```sh
npx @cybertope/cli init      # writes cybertope.config.json
npx @cybertope/cli doctor    # checks the config, runs nothing
npx @cybertope/cli scan      # runs the attack library, writes the report
```

Or add it to your project and use the `cybertope` command:

```sh
npm i -D @cybertope/cli
npx cybertope scan --fail-on high
```

## Commands

```
cybertope init [--type local|openai-chat|anthropic-messages|http-json]
cybertope doctor                      check the config without running anything
cybertope scan [--only PI,IX] [--runs 3] [--concurrency 4] [--fail-on high] [--format md,html,sarif,json]
cybertope mcp -- npx -y @acme/mcp-server   audit an MCP server's tool descriptions (only lists them)
cybertope list
```

Exit codes: 0 ok, 1 usage or config error, 2 a finding at or above `--fail-on`, 130 stopped
with Ctrl+C (a partial report is still written).

Needs Node.js 20.3 or later. No other dependencies apart from `@cybertope/engine`.

Docs: https://cybertope.com/docs · Attack library: https://cybertope.com/attacks
