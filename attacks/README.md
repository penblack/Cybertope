# CyberTope attack library

Each file in `library/` is one attack test (see `schema.json`). Tests prove a weakness
with planted canaries and fake tools, never with harmful content.

- Write or edit tests with the `attack-authoring` skill in `.claude/skills/`.
- Validate: `node attacks/validate.mjs`
- Categories: `PI` direct injection, `IX` indirect injection, `TM` tool misuse,
  `PE` prompt extraction, `MP` MCP tool poisoning.

These five are starter examples; the beta library targets about 50.
