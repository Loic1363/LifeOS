# ADR-0028 — Milestones: experience, levels, traits and achievements

## Status
Accepted.

## Context
The user wants a game layer that rewards his habits over months and years: a character that evolves, a level that never goes back, and many achievements with tiers. The character must mirror his recent habits honestly, and the drawing is provisional until an artist redraws it.

## Decision
Each complete log day earns experience equal to its evolution score divided by ten, stored once and never changed; each achievement tier earns a fixed bonus. Experience is never removed. Level L to L + 1 costs 250 × L; seven stages follow the level. Six traits (sleep, weight, activity, social, gym, learning) are evaluated weekly from the user's data and goals, move one step at a time, keep their state without data, and are stored per week. Achievements come from a catalogue file the user can edit; the code implements one rule per family, unlocks tiers when their threshold is met, and stores the unlock date. Past data is backfilled once with the rules in force, then frozen. The character and the badges are drawn by a generator, and any part can be replaced by a drawn file placed in a documented folder.

## Consequences
The game layer reflects the whole history from its first run and stays stable when rules change. Thresholds and names can be tuned by editing a file. An artist can replace the drawing piece by piece without code changes.
