# ADR-0023 — Learning and Social in the evolution score

## Status
Accepted. Supersedes the Social formula of ADR-0016 and gives the Learning pillar its criteria.

## Context
The Learning pillar scored nothing while the user watched episodes in English, read and added words. The Social pillar counted evenings out over thirty days without a weekly rhythm. The score is meant to reward regular habits, not bursts.

## Decision
Learning and Social use weekly-capped criteria: over the rolling thirty days, each ISO week counts at most its weekly target, partial weeks at the edges have prorated targets, and a criterion earns its maximum times the capped total over the total target, at most one. Learning is English episodes (120 points, 5 a week, rewatches included), pages read (120 points, 100 a week) and new senses (60 points, 30 a week). Social is outings (300 points, 2 a week). The weekly targets are goals the user can edit. Health is unchanged and the total stays out of 1000.

## Consequences
A busy week cannot make up for an empty one, so regularity is what the score rewards. Changing a target changes the score and its history, which is recomputed. Gym, planned next, can join Health with the same weekly rule.
