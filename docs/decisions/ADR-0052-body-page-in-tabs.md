# ADR-0052 — Body page in tabs

## Status
Accepted

## Context
The other Studio area pages moved to tabs joined to a panel and coloured from their own area (ADR-0050, ADR-0051). Body still used its earlier page, built around one weight chart with the plan corridor.

## Decision
In Studio, Body uses three tabs: Weight, Plan and Patterns. Weight keeps one large chart with its period selector, the plan corridor, the target, the projection and milestone badges, under a strip of four figures. Body builds its colours from its own area token; the part of the weight line above the plan corridor uses a red "over plan" token, a colour with its own meaning as ADR-0050 allows. All figures come from the existing weight, weight plan and drinks data, and the corridor and projection rules of the current page are reused. Atlas keeps the previous page.

## Consequences
Body reads like the other Studio pages while keeping its main chart. The red token is limited to the over-plan segments of the Body chart. The Patterns figures are descriptive and need regular weigh-ins to appear.
