# ADR-0038 — Routines: fixed days or frequency, always in the calendar

## Status
Accepted. Supersedes the rhythms and the calendar inclusion of ADR-0035; the rest of ADR-0035 stands.

## Context
Plans were hard to create and could seem absent from the calendar: several plans of a day were folded into one line, a hidden calendar or an unticked option removed them all, and period goals showed on one day only. Four rhythms (weekdays, every N days or weeks with a tolerance, monthly, period goal) were more than the project lead needed to think about. He calls them routines.

## Decision
A routine is either on fixed days (chosen weekdays, every N weeks, an optional time, an optional end date) or a frequency (N times in a period of a week, every N weeks from 2 to 4, or a month, on any days, possibly counted in a unit such as pages or kilometres). Existing plans are converted to the closest form without losing any plan or settled occurrence. Routine occurrences are always listed in the calendar, each by its name; a single "Routines" filter can hide them. A category "Other" holds routines confirmed by hand that count in no pillar of the score. The interface says "Routines"; code, tables and API routes keep the name plan. The five occurrence states, automatic validation, coins, streaks, achievements and the Health share of home upkeep are unchanged.

## Consequences
The tolerance counted from the last done date disappears; flexible tasks become frequencies over a period. calendar.includes_plans is dropped. The calendar loses its hour grid and its Day and Work week views in favour of month and week lists with a day panel. Routines that are not health, learning or home habits no longer distort the score.
