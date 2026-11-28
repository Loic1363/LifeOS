# ADR-0034 — Fresh start and tracking start date

## Status
Accepted. Amends ADR-0016, ADR-0023, ADR-0024, ADR-0025 and ADR-0028 on the days they count and on the people they keep. Extends ADR-0033 with two fixed actions.

## Context
LifeOS was used only during development before it moved to the Raspberry Pi, so its first weeks hold incomplete days that weigh on the score and the milestones. The user wants to start again from a chosen day, keeping his library, his Garmin data and his weight history.

## Decision
LifeOS has a tracking start date. Score, experience, levels, traits, achievements, coins, missions and streaks count only the days on or after it. A fresh start, chosen in Settings, deletes the chosen categories of manual statistics, restarts the milestones, sets the start date to the day it runs, and completes the missing weight days up to today's weight with estimated values marked as such. People named in outings are kept even when no outing names them any more. The fresh start takes a backup first and can be undone for 7 days by restoring that backup. Both are done by the updater, whose fixed actions gain the pre-reset backup and the restore of the most recent pre-reset backup, chosen by the updater itself.

## Consequences
The user can start again without losing what he keeps. Estimated weights stay distinguishable from real ones. Garmin and weight charts keep their whole history while scores start at the start date and build up over the following 30 days. An installation that never resets behaves as before.
