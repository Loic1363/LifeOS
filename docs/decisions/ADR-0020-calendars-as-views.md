# ADR-0020 — Calendars as views over automatic sources

## Status
Accepted. Supersedes the part of ADR-0018 that made Belgian holidays, Runs and Evenings out separate read-only calendars.

## Context
The calendar listed one calendar per automatic source beside the user's own calendars. The user does not want one calendar per source: a calendar is a view of his own, and he decides what appears in it.

## Decision
Only user calendars exist. Each has a name, a colour, its own events, and one switch per automatic source (Belgian holidays, Runs, Evenings out). A new calendar includes every source. Exactly one calendar is the default, "My calendar": it can be renamed and recoloured but not deleted, and receives new events by default. Deleting another calendar deletes its events after an in-page confirmation. An automatic item included by several visible calendars is shown once and keeps its own appearance. The existing calendars were merged into the default one, events included.

## Consequences
The sidebar shows only the user's calendars. Adding a future automatic source (gym sessions, learning blocks) means adding one switch per calendar, on by default. Visibility remains a per-calendar choice.
