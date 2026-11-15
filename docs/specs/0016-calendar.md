# Task 0016 — Calendar

## Mode
Plan first. Read the files listed in Context and study the two reference images closely (measure them), then present and stop:
1. Your choices as a numbered list, one decision per item: data model and migration, recurrence, Belgian holidays, read-only LifeOS calendars, API routes and shapes, sidebar, views and layout, event panel, phases, tests, screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

## Standing rules
1. Never run any git command, never create Git hooks.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

## Context
Report 0015 is accepted. Its open questions are answered: a week reads "Alcohol-free week" only from the following Monday; over the max with fewer drinks than last week, both badges show, the negative one first; no badge without a comparable week; "Suggested" hints show only while the field is empty. Apply these four small changes in this task.

Read first: docs/architecture.md, docs/decisions/, docs/design/visual-reference.md, and the reference images docs/design/inspiration/primary-areas-calendar.png and docs/design/inspiration/primary-areas-calendar-full.png. Specs and reports 0011, 0012 and 0015.

The project lead wants a calendar that reproduces the week view of these reference images as closely as possible: the time grid, the day columns, the hatched empty slots, the tinted event cards with a coloured left edge, title, time range, a colour square at the top right and a "See details" link on taller cards, the toolbar with pills, and the black "+ New" button. The one deliberate difference: times use the 24-hour format of LifeOS ("08:00"), not "8 AM".

The development database holds real data: never modify it except through its own migration, applied by the project lead with npm run db:migrate after the report. Use the test database for live checks. Make sure no API of the project lead runs in watch mode against the development database during the task; if one does, ask before any API edit.

## Part A — Calendars and events (API)
- Calendars: name, colour (one of the area colour sets of the design system plus a neutral one), visibility, order. Two calendars exist from the start: "My calendar" and "Professional". Calendars can be added, renamed, recoloured, hidden and deleted (deleting asks for confirmation in the app and removes its events).
- Events: calendar, title, optional notes, all-day or timed (start and end in local Europe/Brussels wall time; an event may end on a later day), and an optional recurrence: daily, weekly, monthly or yearly, every N, until an optional date. Yearly recurrence serves birthdays. Editing or deleting a recurring event applies to the whole series in this version.
- Occurrences are expanded by the API domain for a requested range (at most 400 days).
- One migration with check constraints.

## Part B — Built-in calendars (read-only)
- "Belgian holidays", visible by default: the ten legal public holidays of Belgium (New Year's Day, Easter Monday, Labour Day, Ascension Day, Whit Monday, National Day on 21 July, Assumption on 15 August, All Saints' Day, Armistice Day on 11 November, Christmas Day), computed in the domain for any year, including the Easter-based dates. Shown as all-day events. Tested for several years against known dates.
- "Runs" (from Garmin activities: start and duration, "8.2 km · 5:22 /km") and "Evenings out" (from the daily log: description, start and end), in the area colours of Activity and Social, visible by default, hideable, not editable from the calendar.

## Part C — Screens
- Sidebar: a section "Calendars" under "Areas", as in the reference ("Calendar" section): one row per calendar with its colour square and a visibility toggle, the built-in calendars, and "+ Add calendar". The rows link to the calendar page; clicking a square toggles visibility.
- Route /calendar. Toolbar as in the reference: a pill to choose the view (Day, Work week, Week, Month), a pill with the date range and previous / next / today, and the black "+ New" button on the right.
- Week and work week views as in the reference: a column per day with its heading ("Mon 2"), an hour column, a scrollable 24-hour grid opened at 07:00, hatched empty slots, a row for all-day events under the day headings, a line marking the current time, overlapping events placed side by side.
- Day view: the same grid for one day. Month view: a month grid with all-day and timed events as compact lines, "+ N more" when they do not fit.
- Clicking an empty slot creates an event at that time; clicking an event opens it; read-only events open a small detail card instead.
- The event panel uses the panel family of LifeOS (cards, autosave or explicit save as you propose, field errors, keyboard): title, calendar, all-day, start, end, recurrence, notes, delete.
- Narrow screens: the day view by default, the month view available; nothing overflows at 390 px.

## Part D — Today
On Today, the day cards row gains nothing; instead, under the "Day" label, a single line lists today's events and holidays when there are any ("Christmas Day · 19:00 Dinner at Mum's"). Keep the page within 1080 px at 1920×1080.

## ADR to record verbatim
docs/decisions/ADR-0018-calendar.md:
--- BEGIN ADR-0018 ---
# ADR-0018 — Calendar

Status: Accepted

## Context
The project lead wants a calendar inside LifeOS, reproducing the week view of the primary visual reference, with his own calendars, recurring dates such as birthdays, the Belgian public holidays, and his runs and evenings out.

## Decision
Calendars and events are stored by the API, with local Europe/Brussels wall times and an optional recurrence (daily, weekly, monthly or yearly, every N, until a date) that applies to the whole series. Occurrences are expanded in the domain for a requested range. Belgian public holidays are computed in the domain, never fetched. Runs and evenings out appear as read-only calendars derived from existing data. Times use the 24-hour format.

## Consequences
The calendar works without any external service. Editing a single occurrence of a series is not possible in this version. The holiday computation can be reused by later features such as milestones.
--- END ADR-0018 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] Belgian holidays tested for at least 2025, 2026, 2027 and 2030; recurrence tested (yearly on 29 February, monthly on the 31st, until dates, every N).
- [ ] Screenshots with demo data, stored next to the report: the week view at 1920×1080 with several calendars, overlapping events, an all-day holiday and the current time line; the work week, day and month views; the event panel; the sidebar; the day and month views at 390×844; and calendar-vs-reference.png placing docs/design/inspiration/primary-areas-calendar.png and the built work week side by side, with the remaining differences listed.
- [ ] The development database was not modified (row counts before and after).
- [ ] ADR-0018 matches its text exactly; style guide updated; the style-literal guard passes.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Editing a single occurrence, invitations, external calendar sync (Google, iCal), reminders and notifications, drag and drop of events, the visual redesign.

## Final instruction
Save this specification verbatim as docs/specs/0016-calendar.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0016-calendar.md (Report 0016 — Calendar: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Stop my API yourself, as last time (only the npm run dev:api process tree; leave the web server on 5173 alone), check that nothing listens on port 4000, then run npm run db:up. Keep the API stopped until the end of the task.
2. A day missing from a month falls on the last day of that month (monthly on the 31st → 30 April; yearly on 29 February → 28 February).
3. Default desktop view: Week.
4. Yes: the demo seed also creates calendars and events (meetings, a yearly birthday, an overlap, a multi-day trip), replaced by db:seed like the rest.
5. Yes: the Today line leaves out runs and evenings out.
6. Yes: violet for "My calendar", blue for "Professional", grey for "Belgian holidays".

Proceed phase by phase, updating docs/reports/0016-progress.md as the last action of each phase, then verify, write the report, and print it in full.
