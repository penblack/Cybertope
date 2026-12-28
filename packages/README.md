# CyberTope packages

- `engine/`: loads the attack library, runs tests against a target, judges each run
  with canaries or planted tools, and writes Markdown, HTML, SARIF and JSON reports.
  No dependencies. Tests: `cd packages/engine && npm test`.
- `cli/`: the `cybertope` command (`init`, `scan`, `list`). Exit code 2 means a finding
  at or above `--fail-on`, so CI can block a release.

Targets: `http-json` (a deployed bot; tests that need planted tools are skipped),
`openai-chat` (any OpenAI-compatible API; every test runs) and `local` (your own agent
code exporting `respond()`).

Not published yet: the npm package names wait on the npm account.
