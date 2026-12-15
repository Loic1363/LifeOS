# ADR-0042 — Insights computed locally from LifeOS data

## Status
Accepted.

## Context
LifeOS stores many daily values about the project lead's health, habits and activity. Seen one by one, they say little; crossed, they can show what moves together and with what delay. These data are personal and sometimes sensitive.

## Decision
Insights are computed by the API, in the domain layer, from the LifeOS database only, on demand, for a chosen period. No outside service, model or network call is involved. Links between series are measured with a rank-based method, on the same day and with a one-day delay, and are shown only above a minimum number of paired days and after a protection against findings due to chance. Sentences are built from fixed rules over the user's own data and goals; they describe links, never causes, and never give medical advice. Nothing computed is stored.

## Consequences
The Insights page works offline and reveals nothing outside the home. Its statements are modest by design: some real effects will not be shown until enough days are recorded. New series can be added later without changing this approach.
