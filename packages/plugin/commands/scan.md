---
description: Scan this project's AI agent for prompt injection and tool abuse
argument-hint: "[categories, e.g. IX,TM]"
---

Scan the AI agent in this project with CyberTope.

1. If there is no `cybertope.config.json`, look at how the agent is called in this codebase and pick the target type: `local` if you can write a small `cybertope.agent.mjs` adapter that calls the agent's own code, `openai-chat` if it talks to an OpenAI-compatible endpoint, or `http-json` for a deployed bot. Call `init_config`, then finish the setup it describes. Use environment variable names for keys; never write a key into a file.
2. Confirm the agent belongs to this project before scanning. Do not scan third-party services.
3. Call `scan_target`, passing `only` if the user gave categories: $ARGUMENTS
4. Report the result in a few lines: how many got through, the worst finding, and the report file. Offer to fix the worst one with `/cybertope:fix`.
