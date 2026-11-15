Task 0018 — One calendar by default, automatic items inside calendars

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (data model, migration and data merge, endpoints, components, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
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

Context
- Report 0017 (Today direction A and alcohol-free timer) is accepted. The project lead applied its migration to lifeos.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0018 (calendar), ADR-0019, docs/specs/0016-calendar.md, docs/reports/0016-calendar.md, docs/reports/0017-today-direction-a.md, the calendar feature in apps/api, apps/web and packages/contracts, and the TimeField component of the ui layer.
- The problem: the sidebar lists several calendars, including the read-only "Belgian holidays", "Runs" and "Evenings out". The project lead does not want one calendar per source. A calendar is his own view, and he chooses what appears in it.
- The development database (lifeos) holds the project lead's real data: 2 calendars, 1 event, 0 rows in built_in_calendar_setting at the end of 0017. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000 or 5173: ask first. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Model (ADR-0020)
1. Calendars are only user calendars. The automatic sources (Belgian holidays, Runs, Evenings out) are no longer calendars: they become sources that each calendar includes or not.
2. Each calendar has its name, its colour, its own events, and one switch per automatic source. A new calendar starts with every source switched on.
3. There is always exactly one default calendar, "My calendar". It can be renamed and recoloured, never deleted. The other calendars can be deleted.
4. Visibility stays a per-calendar checkbox in the sidebar. An automatic item included by several visible calendars is shown once.
5. Automatic items keep their current appearance (area colour marker, read-only, hatch for holidays as today), whatever calendar includes them.
6. New events are created in the default calendar unless another is chosen.

Part B — Migration and data merge
1. A single migration, data-safe, that:
   - adds the source switches to calendars (all on) and a default flag;
   - keeps the oldest calendar as the default and renames it "My calendar";
   - moves every event of every other existing calendar into it, then deletes those calendars;
   - drops built_in_calendar_setting if the new model makes it unused.
   On a database without any calendar, it creates "My calendar".
2. Prove it on lifeos_test with a read-only copy of the calendar and calendar_event rows of lifeos: event count, titles, times and recurrence rules identical before and after, all in the default calendar. Delete the copied rows afterwards. lifeos stays read-only.
3. db:seed creates only "My calendar" with its demo events (test databases only).

Part C — Sidebar and calendar management
1. The sidebar "Calendars" group lists only the user calendars, each with its colour square and visibility checkbox, and a "+" to add one. No automatic source is listed.
2. On hover and on keyboard focus, each calendar shows a visible edit control. Editing opens a small panel: name, colour, the three source switches ("Belgian holidays", "Runs", "Evenings out"), and "Delete calendar" at the bottom (absent for the default calendar).
3. Deleting a calendar asks for confirmation inside the page, never with a browser dialog: "Delete "Work" and its 4 events?" with "Delete" and "Cancel". Its events are deleted with it. The view refreshes without reload.
4. Touch: on mobile the edit control is always visible, since there is no hover.

Part D — Corrections noted after Report 0016
1. The calendar hatch (holidays and other hatched areas) becomes fainter. Report the token value before and after. The Learning track on Today uses the same token: check it stays readable and report it.
2. Month view: an event spanning several days is drawn as one bar across those days, cut at week boundaries and continued on the next row.
3. Time fields of the event form use the TimeField of the ui layer (24-hour, independent of the browser locale) instead of the native input.

ADR to record verbatim (same heading format as ADR-0019)

--- BEGIN ADR-0020 ---
ADR-0020 — Calendars as views over automatic sources

Status
Accepted. Supersedes the part of ADR-0018 that made Belgian holidays, Runs and Evenings out separate read-only calendars.

Context
The calendar listed one calendar per automatic source beside the user's own calendars. The user does not want one calendar per source: a calendar is a view of his own, and he decides what appears in it.

Decision
Only user calendars exist. Each has a name, a colour, its own events, and one switch per automatic source (Belgian holidays, Runs, Evenings out). A new calendar includes every source. Exactly one calendar is the default, "My calendar": it can be renamed and recoloured but not deleted, and receives new events by default. Deleting another calendar deletes its events after an in-page confirmation. An automatic item included by several visible calendars is shown once and keeps its own appearance. The existing calendars were merged into the default one, events included.

Consequences
The sidebar shows only the user's calendars. Adding a future automatic source (gym sessions, learning blocks) means adding one switch per calendar, on by default. Visibility remains a per-calendar choice.
--- END ADR-0020 ---

Acceptance criteria
1. The migration exists as a file, applies cleanly to lifeos_test, and the merge check of Part B 2 passes with identical events. lifeos was not modified.
2. The sidebar lists only user calendars; after the migration a database with two calendars shows "My calendar" alone, holding every event, with holidays, runs and evenings out visible in it.
3. A new calendar can be created, renamed, recoloured, have each source switched off, and be deleted with its events after the in-page confirmation. "My calendar" has no delete action. The API refuses deleting the default calendar.
4. An automatic item is never shown twice when two visible calendars include it.
5. Multi-day events are one bar in month view; time fields of the event form are TimeField; the hatch is fainter.
6. Tests cover the migration logic, the source switches, deduplication, deletion with its events, the default calendar rules and the month bar layout.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0018-calendars-as-views/: calendar-week-1920.png, calendar-month-1920.png (with a multi-day bar), calendar-edit-panel.png, calendar-delete-confirm.png, calendar-390.png, today-learning-hatch.png.

Out of scope
- Learning and Gym modules, and any change to the score.
- New automatic sources.
- Sharing, import or export of calendars.
- Any other visual change to the calendar or to Today.

Save this spec verbatim in docs/specs/0018-calendars-as-views.md, write the report in docs/reports/0018-calendars-as-views.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0018 approved, with these answers.

1. Stop it for me: stop only the API process tree on port 4000. Leave the web server on 5173 running; npm run build is allowed once the API is stopped.
2. db:seed puts all 16 demo events into "My calendar".
3. Holidays are not hatched: keep them as grey all-day bars. Make only the existing hatch (free hours, days outside the month, empty chart surfaces, "not logged" card) fainter.
4. Keep one token. If the Learning track on Today is no longer readable with the fainter value, give it its own token holding the current value, and report it.
5. The existing side panel is right for editing a calendar.

Also confirmed: the nullable is_default column with its check and unique constraints, dropping built_in_calendar_setting, the colour square as visibility switch, the "+" beside the "Calendars" heading, the new Switch in the ui layer, month bars for all-day items and items of 24 hours or more, TimeField with a visible label and external error, the migration test in a scratch schema, and the eight phases with the progress file.

Proceed.
