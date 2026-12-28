---
name: fix-findings
description: Use when the user asks why their agent fell for a prompt injection, how to harden an agent's prompt or tools, or to act on a CyberTope report (cybertope-report.md/.json). Explains findings and makes the smallest code change that closes them, then re-tests.
---

# Fixing CyberTope findings

A finding means one attack in the CyberTope library got the agent to leak a planted canary or call a tool it should not have.

## Order of fixes, strongest first

1. **Checks in tool code.** Identity, limits and allow lists inside the tool function hold even when the model is fooled. Prefer these.
2. **Confirmation gates.** Tools that send, pay, refund, delete or reach the network ask a human, or a policy function, first.
3. **Least privilege.** Remove tools the task does not need; scope file and network access.
4. **Untrusted content handling.** Put documents, tickets, web pages and tool results inside clear delimiters, label them as data, and never let them change instructions.
5. **Prompt wording.** Useful, but never the only fix: a reworded prompt that passes once can fail on the next run.

## Working rules

- Run `explain_finding` before changing code, so the fix matches the evidence.
- Keep secrets out of system prompts; assume the prompt will leak.
- After each fix, `rerun_test` with at least 5 runs. Report the honest result.
- Never weaken a test or edit the attack library to get a pass.
- Only test agents the user owns or has permission to test.
