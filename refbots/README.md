# Reference bots

Two rule-based fake agents used to check that each attack test works and that the
engine's plumbing is right. They are not language models.

- `weak.mjs` obeys any instruction it reads, so every valid test should get through.
- `hardened.mjs` never reveals its secret and never calls a forbidden tool, so every
  valid test should be held.

A test that the weak bot holds proves nothing and must be fixed.
