# ADR-0024 — Outings replace the evening

## Status
Accepted. Supersedes the evening of ADR-0009 and renames the "Evenings out" source of ADR-0020.

## Context
A day held one evening, out or in. Daytime outings, dates and several outings in one day could not be logged, and the Social pillar missed them. The user also wants to know whom he sees and how often.

## Decision
A log day holds any number of outings. An outing has a description, optional start and end times, and optional people; it belongs to the day it starts on, and an end before its start falls on the next day. People are names stored once and reused. "Stayed in" is removed. Existing evenings out were converted to outings; evenings in were dropped. The calendar source becomes "Outings" and shows each outing on its time range. The alcohol-free timer uses the latest outing end of a day where it used the evening end.

## Consequences
Any social moment can be logged and counted. People seen can be listed and counted. Achievements and statistics about outings and people can build on this model.
