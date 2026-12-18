---
title: Links before actions
date: 2026-12-12
focus: Model the world
adds:
  - Model the world / Links
  - Model the world / Links / One-to-many
  - Model the world / Links / Many-to-many
decision: Store links as their own records, not as fields on either side.
next:
  - Let people act on it / What may change an object?
sample: true
---
Wanted to start on actions, but every action I sketched changed a **relationship**, not a single object. So links come first.

Keeping a link as a field (`flight.aircraft_id`) works for one-to-many and fails for many-to-many. As its own record it works for both, and it can carry its own properties (when the link started, who made it).
