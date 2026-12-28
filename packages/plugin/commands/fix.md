---
description: Explain a CyberTope finding and fix it in this codebase
argument-hint: "[attack id, e.g. CT-IX-0001]"
---

Fix a CyberTope finding in this project.

1. If no id was given ($ARGUMENTS), call `list_findings` and take the most severe one.
2. Call `explain_finding` for it, then find the code that builds the agent's prompt, reads outside content or runs the tool involved.
3. Propose the smallest change that closes the hole, preferring checks in tool code over prompt wording alone. Show the diff and apply it once the user agrees.
4. Call `rerun_test` for the id and report whether it now holds. If it still gets through, say so plainly and try the next fix on the list.
