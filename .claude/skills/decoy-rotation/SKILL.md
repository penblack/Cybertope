---
name: decoy-rotation
description: Build, change or rotate a CyberTope decoy (honeypot) such as the fake AI gateway, model API, MCP server or support-bot agent. Use whenever touching anything under decoys/.
---

# Building and rotating decoys

Decoys pretend to be exposed AI services so attackers and AI attack agents reveal their
techniques. They must be impossible to turn against anyone.

## Isolation checklist (all must hold before a decoy goes live)

- [ ] Runs in the separate decoy account and on decoy domains, never in the cybertope
      project or on cybertope.com.
- [ ] Holds no real credentials, tokens or customer data. Every key in it is a fake
      from `decoys/canaries` and is registered so its use triggers an alert.
- [ ] Executes nothing. Tools and commands return scripted or model-written text;
      no shell, no file writes outside the log, no outbound requests except to the
      capture store.
- [ ] Model use (if any) goes through a key with a hard monthly cap, plus a per-IP and
      global rate limit.
- [ ] Auto shut-off on spend, error-rate or traffic spikes.
- [ ] Shows a short notice that inputs are recorded for security research.
- [ ] Logs truncate IP addresses at write time.

## Rotation (monthly, and whenever a decoy looks fingerprinted)

- Change product names, version strings, banner text, model lists, route layout and
  fake key formats.
- Keep a changelog in `decoys/ROTATION.md` with the date and what changed, so capture
  spikes can be matched to rotations.
- Never reuse a retired canary value.

## Never

- Never probe, trace or connect back to an attacker's systems.
- Never let a decoy relay traffic or act as a free model proxy.
- Never copy a real company's branding or product name.
