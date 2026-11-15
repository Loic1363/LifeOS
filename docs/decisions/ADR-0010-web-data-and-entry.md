# ADR-0010 — Web data access and daily entry

Status: Accepted

## Context
The daily log must be complete in under 30 seconds, corrections to past days are common, and the web app must never disagree with the API about the shape of the data.

## Decision
The web app reads and writes through a typed client in its data layer that parses every response with the schemas of packages/contracts. Server state is managed with TanStack Query. Daily entry happens in a side panel over the Today view, full screen on narrow screens. Every change is saved automatically by replacing the whole day after a short pause, with a visible save status and field errors shown where they belong. Drinks are entered with per-type counters and size chips; identical servings are grouped. Volume, unit and weight formatting lives in the style layer.

## Consequences
There is no save button and no unsaved state to manage. The API receives more writes, each one idempotent. The panel is the single place where a day is edited, for today and for past days.
