# CyberTope for Claude Code

Test the AI agent in your project against prompt injection and tool abuse, then fix what gets through, without leaving Claude Code.

## Commands

- `/cybertope:scan [IX,TM]` sets up `cybertope.config.json` if needed and runs the attack library.
- `/cybertope:fix [CT-IX-0001]` explains a finding, changes your code and re-tests it.
- `/cybertope:attacks [PI]` lists the attacks.

The plugin runs a local MCP server (`server/index.mjs`, no dependencies) with the tools `list_attacks`, `init_config`, `scan_target`, `list_findings`, `explain_finding` and `rerun_test`. Scans run on your machine with your own keys. Payloads are harmless and prove leaks with planted canaries.

## Install (once published)

```
/plugin marketplace add penblack/Cybertope
/plugin install cybertope@cybertope
```

Only test agents you own or have written permission to test.
