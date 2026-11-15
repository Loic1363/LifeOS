# ADR-0019 — Alcohol-free timer and drink time

## Status
Accepted.

## Context
The Today page shows how long the user has gone without alcohol, live to the second, and the longest such stretch. Until now a drink only belonged to a calendar day (ADR-0009), so no stretch could be measured in hours. Existing records have no time and must keep working.

## Decision
Every alcoholic drink has an instant in Europe/Brussels. Adding one to today's log records the current time automatically; the latest instant of each alcoholic type on a day can be edited as a 24-hour time. Removing a drink removes the most recent one of that type on that day. A drink without a recorded instant uses a computed fallback: the end of that day's evening if recorded, otherwise the end of the day. The fallback is never stored.
The API domain derives the start of the current stretch (the latest alcoholic drink) and the longest stretch (the longest gap between consecutive alcoholic drinks, or the current one if longer). The web app counts the elapsed time live from that start and shows three units, dropping the smallest as the stretch grows: hours, minutes and seconds; then days, hours and minutes; then months, days and hours. Non-alcoholic drinks have no time.

## Consequences
The timer and its record are always consistent with the drinks log, including after a removal. Past days and historical data give approximate stretches until their times are entered. A future drink history, achievements based on stretches, and the score can reuse the same instants.
