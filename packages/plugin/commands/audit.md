---
description: Audit an MCP server's tool descriptions for poisoning before you enable it
argument-hint: "[server command, e.g. npx -y @acme/mcp-server]"
---

Audit an MCP server's tools with CyberTope before the user turns it on.

1. Work out how the server starts: use $ARGUMENTS if given, otherwise read `.mcp.json`, `claude_desktop_config.json` or the project's MCP settings and ask which server to check if there are several.
2. Call `audit_mcp_server` with that command and its arguments. It only lists the server's tools; it never calls them.
3. Report in a few lines: how many tools, how many findings and the worst one. Quote each flagged description so the user can judge it, and say plainly that findings are patterns, not proof.
4. Suggest pinning the server to an exact version so its descriptions can't change later.
