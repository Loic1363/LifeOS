# ADR-0016 — Evolution score

Status: Accepted

## Context
LifeOS tracks many areas of life. The project lead wants one number that rises as his habits improve and as he takes up new activities, comparable over time, with a visible breakdown.

## Decision
The evolution score measures habits over the 30 days ending on a date, out of 1000, as the sum of three pillars: Health (400: sleep, alcohol, running, weight plan), Learning (300) and Social (300). Every criterion is capped and never negative, and its points are shown. A pillar without a data source scores 0 and is shown as not tracked, so the total grows as new modules are added. The rules live in one domain module and are computed on demand from stored data; the history is computed per ISO week.

## Consequences
The score is transparent and reproducible from the data. Changing a rule changes past scores too. Learning and new criteria will be added by later specs.
