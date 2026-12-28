---
name: release
description: Release a new version of the CyberTope engine, CLI or Claude Code plugin. Use when bumping versions, publishing to npm, or updating the plugin marketplace.
---

# Releasing CyberTope

Releases are what users install into their CI, so they must be trustworthy.

1. All tests pass, including the reference-bot checks for every attack in the library.
2. Bump versions together (`engine`, `cli`, `plugin`) following semver, and update
   `CHANGELOG.md` in plain language: what changed for users, new attack counts, any
   breaking config change.
3. Publishing to npm happens from CI with provenance (`npm publish --provenance`) on a
   tagged commit, never from a laptop. Two-factor login is required on the npm account.
4. The plugin marketplace repo gets the new version in its `marketplace.json` in the
   same release.
5. Publishing, tagging a release and pushing to the default branch wait for the
   owner's go-ahead. Draft the release notes and the PR; do not publish on your own.
6. Never include secrets, raw captures or `.env` files in a package. Check `npm pack
   --dry-run` output before every release.
