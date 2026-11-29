# ADR-0035 — Plans and home upkeep

## Status
Accepted. Amends the Health split of ADR-0025 and extends the calendars of ADR-0020 with a new source.

## Context
The user wants to plan recurring commitments (home tasks, gym sessions, runs, reading and series goals), see them in the calendar, and track whether he keeps them, while the score keeps rewarding the activity itself.

## Decision
A plan is either scheduled (fixed weekdays with an optional time window, every N days or weeks with a tolerance window counted from the last time it was done, or monthly) or a period goal (an amount per week or month). Its occurrences are planned, done, declined, postponed or missed. Runs synced from Garmin, gym sessions saved in LifeOS and logged pages and episodes validate or advance plans automatically; home tasks are confirmed by hand; any automatic state can be corrected. Plans appear in the calendar as a source each calendar can include. Plans are personal goals and do not change the score, except home upkeep, which becomes a sixth Health component: Health keeps 400 points, split sleep 70, alcohol 70, weight 65, running 65, gym 65 and home upkeep 65. Home upkeep is full when every home task is up to date; a missed occurrence lowers it and a declined one lowers it by half as much. Occurrences done on time and period goals reached earn coins, and each plan has a streak.

## Consequences
The calendar shows what is planned and what was kept. Planning never inflates the score by itself, while keeping the home in order now counts in Health. The Health split changes for every installation from the version that brings it.
