# ADR-0018 — Calendar

Status: Accepted

## Context
The project lead wants a calendar inside LifeOS, reproducing the week view of the primary visual reference, with his own calendars, recurring dates such as birthdays, the Belgian public holidays, and his runs and evenings out.

## Decision
Calendars and events are stored by the API, with local Europe/Brussels wall times and an optional recurrence (daily, weekly, monthly or yearly, every N, until a date) that applies to the whole series. Occurrences are expanded in the domain for a requested range. Belgian public holidays are computed in the domain, never fetched. Runs and evenings out appear as read-only calendars derived from existing data. Times use the 24-hour format.

## Consequences
The calendar works without any external service. Editing a single occurrence of a series is not possible in this version. The holiday computation can be reused by later features such as milestones.
