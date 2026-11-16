# ADR-0026 — One last drink time per day, and the 05:00 rule for timed items

## Status
Accepted. Amends ADR-0019 and ADR-0024.

## Context
The entry panel showed a "last drink" time per alcoholic type, under the beer tile, which made the tiles uneven and the time hard to find. Outings and workouts starting after midnight were placed on the calendar date of their log day, while drink times already followed the 05:00 rule.

## Decision
The entry panel shows and edits one last drink time per log day, beside the "Alcohol" heading: the latest instant among all alcoholic drinks of that day. Editing it moves that latest instant, whatever its type; with no recorded time, the typed time goes to the first alcoholic type that holds a drink. Times remain stored per type. An outing or a gym workout whose start is before 05:00 on a log day falls on the next calendar date, in the calendar and in every time computation, as drink times do. The log day itself, the storage and the score do not change.

## Consequences
The alcohol tiles have equal heights and the last drink time is found in one place. Late outings and workouts appear where they happened. Per-type times can still be used later for a drink history.
