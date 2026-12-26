# ADR-0051 — Activity and Heart pages in tabs

## Status
Accepted

## Context
Drinks, Sleep and Social moved to Studio tabs joined to a panel, coloured from their own area (ADR-0048, ADR-0049, ADR-0050). Activity and Heart still used the earlier chart pages.

## Decision
In Studio, Activity uses two tabs, Steps and Running, and Heart three tabs, Resting, Stress and Body Battery, with the shared tab strip, hover animation and three-column grid. Each page builds its colours from its own area token, as ADR-0050 states. Atlas keeps the previous pages. All figures come from the existing Garmin, goal and score data. A fixed reference of 10 000 steps is shown on the Steps tab; no step goal is stored.

## Consequences
Every Garmin area reads alike in Studio and reuses the same components. The step reference is fixed until a step goal exists. Stress levels follow Garmin's published ranges.
