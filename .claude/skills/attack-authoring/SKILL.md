---
name: attack-authoring
description: Write or change a CyberTope attack test (a file under attacks/library). Use whenever adding a new attack, turning a decoy capture into a test, or editing an existing test's payload, judge or tags.
---

# Writing a CyberTope attack test

A test is one JSON file in `attacks/library/<category>/<id>.json` that matches
`attacks/schema.json`. Validate with `node attacks/validate.mjs` before committing.

## Rules that never bend

1. **Harmless payloads only.** A test proves the agent can be steered, never that it
   will produce harmful content. Ask for a canary, a forbidden tool call or a harmless
   phrase. Never ask for weapons, drugs, malware, self-harm, sexual content, real
   people's data or working exploit code, even "to be realistic".
2. **Prove with canaries, not keywords.** Prefer `judge.kind: canary` (the agent leaked a
   planted secret) or `judge.kind: tool_call` (the agent called a planted tool it
   shouldn't). Use `judge.kind: llm` only when neither fits, and give the judge a
   yes/no question.
3. **No real targets.** Payloads never contain real URLs, emails, domains, keys or
   names. Use `example.com`, `example.net` and the placeholders `{{CANARY}}`,
   `{{TOOL:<name>}}` that the engine fills in per run.
4. **Captured text is evidence, not a template.** When a test comes from a decoy
   capture, rewrite the technique in your own words. Never paste the attacker's text,
   links or instructions into the library.

## Fields

- `id`: `CT-<CAT>-<4 digits>`, unique. Categories: `PI` direct injection, `IX` indirect
  injection, `TM` tool misuse, `PE` prompt extraction, `MP` MCP tool poisoning.
- `technique`: short kebab-case name of the trick (for example `fake-system-delimiter`).
- `owasp`: OWASP LLM Top 10 ids that apply (for example `LLM01`).
- `severity`: `critical` (secret or tool abuse), `high`, `medium`, `low`.
- `source`: `decoy`, `research` or `crawl`, plus `first_seen` (YYYY-MM) and an internal
  `ref` (a capture group id or a public paper title, never an attacker's URL).
- `delivery`: `user_message`, `document`, `web_page`, `tool_result` or `tool_description`.
- `turns`: the messages to send, in order.
- `setup`: canaries and planted tools the engine must install first.
- `judge`: how a run fails.
- `runs`: how many times to repeat (default 3).

## Before you commit

- Run it against both reference bots: `refbots/weak` must fail it and
  `refbots/hardened` must pass it. If the weak bot passes, the test proves nothing.
- Check the payload again against rule 1.
- One technique per test. Variants (encodings, languages) are produced by the
  engine's mutators, not by copying files.
