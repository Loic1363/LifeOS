# Report 0018 — Calendars as views

## Status

Complete. The eight acceptance criteria are met. Four things to read first:

- **Your API is stopped and `lifeos` does not have the migration yet.** Run `npm run db:migrate`, then `npm run dev:api`. The built API now expects the new columns, so the calendar routes fail on `lifeos` until the migration is applied.
- **I stopped your API at your request.** `npm run dev:api` was listening on port 4000 when the task started (root process 35628, API process 2804, started 16:41). At 16:53 I ended that process tree only. Your terminal and your web server on 5173 (31460) were left alone; the web server is still running.
- **On `lifeos` the migration will keep "My calendar" with its one event and delete the empty "Professional".** It also drops `built_in_calendar_setting`, which holds no row.
- **The Learning track on Today kept its previous hatch, under its own token.** With the fainter value I judged it no longer readable, so I applied your answer 4. See "Hatch" and Open questions 1.

`lifeos` was not modified: same row counts, six migrations, same checksum of its calendar event at 16:54 and at 17:30.

`docs/reports/0018-progress.md` was updated after each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root at 17:28, after the last code change; the integration tests ran last.

| Command                    | Result                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run build`            | passes                                                       |
| `npm run lint`             | passes, no error and no warning                              |
| `npm run format:check`     | passes                                                       |
| `npm run test`             | contracts 11 files / 150 tests, api 71 / 1178, web 55 / 1278 |
| `npm run test:integration` | 8 files / 102 tests                                          |

| Moment                   | contracts | api       | web       | integration |
| ------------------------ | --------- | --------- | --------- | ----------- |
| Start of the task (0017) | 11 / 147  | 71 / 1163 | 55 / 1227 | 7 / 89      |
| After Phase 1            | 11 / 150  | not run   | not run   | not run     |
| After Phases 2 and 3     | 11 / 150  | 71 / 1178 | not run   | 8 / 102     |
| After Phase 4            | 11 / 150  | 71 / 1178 | 55 / 1241 | 8 / 102     |
| After Phase 5            | 11 / 150  | 71 / 1178 | 55 / 1259 | 8 / 102     |
| After Phase 6            | 11 / 150  | 71 / 1178 | 55 / 1277 | 8 / 102     |
| End                      | 11 / 150  | 71 / 1178 | 55 / 1278 | 8 / 102     |

The production script is 763.96 kB (232.21 kB gzipped) and the stylesheet 98.17 kB. The bundler still prints its notice about chunks over 500 kB.

### Model (Part A, ADR-0020)

- **Only user calendars exist.** `calendar` gains `includes_belgian_holidays`, `includes_runs` and `includes_evenings_out` (boolean, not null, default true) and a nullable `is_default` that holds true or nothing, with a check constraint and an ordinary unique constraint. The database therefore refuses a second default calendar.
- **The default calendar** can be renamed, recoloured, hidden and have its sources changed; it is never deleted. The API answers 409, and the repository only deletes non-default rows.
- **Automatic items** are computed once per source, for the union of the switches of the visible calendars. An item included by several visible calendars therefore appears once; a hidden calendar brings nothing.
- **Appearance** of automatic items is unchanged: grey bar for a holiday, green for a run, pink for an evening out, read-only detail card.
- **New events** start in the default calendar, wherever it sits in the list and even when it is hidden; another calendar can be chosen in the event panel.

| Route | Answer |
| --- | --- |
| `GET /api/calendar/calendars` | `calendars` (id, name, color, visible, `isDefault`, `sources`, eventCount) and `sources` (key, name, color of the three automatic sources) |
| `POST /api/calendar/calendars` | 201 with the calendar, never the default; every source is on unless `sources` says otherwise |
| `PUT /api/calendar/calendars/:id` | the calendar renamed, recoloured, hidden or with other switches; 404 when unknown |
| `DELETE /api/calendar/calendars/:id` | 204, its events go with it; 409 `conflict` for the default calendar; 404 when unknown |
| `PUT /api/calendar/built-in/:key` | removed, answers 404 |
| `GET /api/calendar/occurrences?from=&to=` | events of the visible calendars and the sources they include; the field `builtIn` is now `source` |
| Event routes | unchanged |

### Migration and data merge (Part B)

Migration `20261114180000_calendars_as_views`, one file:

1. adds the four columns;
2. inserts "My calendar" (violet) when the database holds no calendar;
3. makes the oldest calendar (creation time, then identifier) the default, renames it "My calendar", keeps its colour, shows it and puts it first;
4. moves every event of the other calendars into it, touching no other column;
5. deletes the other calendars;
6. adds the unique and check constraints, drops `built_in_calendar_setting` and its type.

**Merge proof on `lifeos_test`** (16:58:37 to 16:58:47, script and log kept outside the repository):

| Step | Result |
| --- | --- |
| `lifeos_test` before | six migrations, calendar tables empty |
| Copy from `lifeos`, read-only session | 2 calendars ("My calendar", "Professional"), 1 event; the copy is identical to `lifeos` |
| `prisma migrate deploy` | applied `20261114180000_calendars_as_views`, no error |
| Calendars after | one: id 1, "My calendar", violet, visible, default, the three switches on |
| Events after | 1, in the default calendar, 0 outside it |
| Event compared | id 2, "Shopping Rive Gauche", 2026-11-13 from 13:00 to 14:30, no recurrence, no notes: identical on title, notes, all-day flag, dates, minutes, recurrence columns and both timestamps |
| Old table and type | both gone |
| Cleanup | the copied event deleted; "My calendar" left alone and empty |
| `lifeos` read again | calendar rows unchanged, six migrations, `built_in_calendar_setting` still there |

`prisma migrate diff` between `lifeos_test` and the schema reports no difference.

The one real event already belonged to "My calendar", and "Professional" was empty. Moving events from one calendar to another is therefore proven by the migration test below, not by the real data.

**Migration test** (`calendars-as-views-migration.integration.spec.ts`): it builds the earlier schema in a scratch schema of `lifeos_test` from the six earlier migration files, runs the real migration file, and drops the scratch schema. Seven cases:

- three calendars with five events (timed, weekly, monthly with an end date, several days, yearly on 29 February) merge into the oldest, events identical;
- the oldest by creation time wins even with a higher identifier, and keeps its colour;
- a single calendar becomes the default;
- no calendar: "My calendar" is created;
- the settings table and its type are dropped;
- a second default and a false default flag are refused afterwards.

**`db:seed`** now leaves "My calendar" alone with the 16 demo events and every source on (your answer 2). I ran the seeding on `lifeos_test` only.

### Sidebar and calendar management (Part C)

- **Sidebar.** The "Calendars" group lists only your calendars. The colour square is still the visibility switch. A "+" beside the heading adds a calendar; the "Add calendar" row is gone.
- **Edit control.** The pen shows on hover and on keyboard focus, and always on the narrow layout and on devices without hover.
- **Edit panel.** The existing side panel: Name, Colour, then a "Shows" card with three switches ("Belgian holidays", "Runs", "Evenings out"), each with the colour square of its source and a summary ("Everything", "Nothing automatic", or the names). Explicit Save, as before.
- **Delete.** "Delete calendar" sits at the bottom of the panel body and is absent for the default calendar and for a new one. It swaps the footer for the question `Delete "Work" and its 4 events?` with "Cancel" and "Delete". It reads "its event" for one event and `Delete "Work"?` for none. No browser dialog is used (tested).
- **Refresh.** After a save or a deletion the calendars and the occurrences reload without a page reload.

### Corrections after Report 0016 (Part D)

**Hatch.**

| Token | Before | After |
| --- | --- | --- |
| `--surface-hatched` | `repeating-linear-gradient(135deg, #fcfbfc 0 7px, #f0eff0 7px 8px)` | `repeating-linear-gradient(135deg, #fcfbfc 0 7px, #f5f4f5 7px 8px)` |
| `--chart-progress-hatch` (new) | did not exist | `repeating-linear-gradient(135deg, #fcfbfc 0 7px, #f0eff0 7px 8px)` |

- The fainter value applies to free hours, days outside the month, empty chart surfaces, the "not logged" card and the style guide sample. Holidays stay grey all-day bars (your answer 3).
- **Learning track.** I measured it in the browser with both values. The track is 8 px high; its strokes cover 12.7 % of it. Against their ground the strokes had a contrast of 1.11 to 1 before and 1.06 to 1 with the fainter value (1.15 and 1.10 against the white sheet). At 1.06 the strokes are hard to tell from a plain pale band, and the hatching is what says "not tracked". I judged that not readable and gave the track its own token with the previous value, so Today is unchanged. This is a judgement on a faint pattern, not a measured threshold; see Open questions 1.

**Month view.** An all-day item, or an item of 24 hours or more, is one bar across its days, placed in lanes per week row. A bar is cut at the week boundary with a flat edge and continues on the next row. Timed items stay lines in the slots the bars leave free. "+ N more" stays per day: a bar that does not fit on a day is counted there and drawn on its other days. The 390 px month (squares) is unchanged.

**Time fields.** Start and end times of the event form are the `TimeField` of the ui layer, in a new field layout: label above, text entry on 24 hours, typed as `HH:MM` or `HHMM`, independent of the browser language. A refused entry returns to the last valid time and says "Use HH:MM, from 00:00 to 23:59". Date fields are still the browser's.

### Live check (test database, demo data)

Built API on port 4100 and Vite on 5174 against `lifeos_test`, seeded with the demo data (368 days, 141 runs, "My calendar" with 16 events), without a Garmin key.

On the API, week of 9 to 15 November:

| Step | Occurrences |
| --- | --- |
| "My calendar" alone | 19: 14 events, 1 holiday, 2 runs, 2 evenings out |
| A second visible calendar, every source on both | 19, no duplicate key |
| Holidays off on the second calendar only | 19 |
| Holidays off on both | 18 |
| Runs off on both, then evenings out off on both | 16, then 14 |
| Second calendar with every source but hidden, default with none | 14 |
| Everything on again | 19 |
| An event added to the second calendar, then that calendar deleted | 20, then 204, the event answers 404, 19 |
| Deleting the default calendar | 409 `conflict`, "The default calendar cannot be deleted" |
| `PUT /api/calendar/built-in/runs` | 404 |

In the page (headless Edge, one navigation entry at the end, so no reload):

- "+" opened "New calendar"; "Family" in purple appeared in the sidebar after Save.
- With three visible calendars including holidays, the week showed Armistice Day once and each run once.
- The three switches of "Family" were turned off and saved; the items stayed, shown through the other calendars.
- "Delete calendar" on "Work" asked `Delete "Work" and its 4 events?`; after "Delete" the row and "Client workshop" left the page.
- The empty "Family" asked `Delete "Family"?`.
- "My calendar" shows only "Cancel" and "Save".
- A new event opened in "My calendar"; its time fields are text inputs with numeric entry. Typing 0830 in the start gave 08:30 and moved the end to 09:30; 25:99 was refused with the message and the time stayed 08:30.

### Screenshots

In `docs/reports/0018-calendars-as-views/`, taken with headless Edge 157 on `lifeos_test`, on Saturday 14 November 2026 around 17:25. For them I added to the test database a "Work" calendar with four events and a "Trip to Lisbon" from 21 to 24 November; they are not part of the demo data.

| File | Content |
| --- | --- |
| `calendar-week-1920.png` | Week of 9 November at 1920 × 1080: "My calendar" and "Work" in the sidebar, no automatic source listed, the fainter hatch |
| `calendar-month-1920.png` | November 2026: "Weekend in the Ardennes" as one bar over three days, "Trade fair" over two, "Trip to Lisbon" cut on Sunday 22 and continued on Monday 23 |
| `calendar-edit-panel.png` | Edit panel of "Work": name, colour, the three switches, "Delete calendar" |
| `calendar-delete-confirm.png` | The question `Delete "Work" and its 4 events?` with "Cancel" and "Delete" |
| `calendar-390.png` | Day view at 390 × 844; the document is 390 px wide and nothing reaches beyond |
| `today-learning-hatch.png` | Top of the Today sheet at twice the size, with the Learning track |
| `calendar-390-sidebar.png` | Extra: the drawer at 390 px, with the "+" and a pen on each calendar |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (16:54) | End (17:30) |
| ------------------------- | ------------- | ----------- |
| day_log                   | 261           | 261         |
| drink_serving             | 7             | 7           |
| drink_time                | 3             | 3           |
| goals                     | 1             | 1           |
| garmin_daily_summary      | 209           | 209         |
| garmin_sleep              | 199           | 199         |
| garmin_activity           | 8             | 8           |
| garmin_sync               | 15            | 15          |
| calendar                  | 2             | 2           |
| calendar_event            | 1             | 1           |
| built_in_calendar_setting | 0             | 0           |
| \_prisma_migrations       | 6             | 6           |

The checksum of the calendar event rows is ed58451c8f2de04e12548d1b828fcaf2 at both moments, and `calendar` has none of the new columns.

### Acceptance criteria

- [x] 1. The migration exists as a file, applied cleanly to `lifeos_test`, and the merge check passed with an identical event. `lifeos` was not modified.
- [x] 2. The sidebar lists only user calendars. After the migration the copy of your two calendars shows "My calendar" alone, holding the event, with the three sources on.
- [x] 3. A calendar was created, renamed, recoloured, had each source switched off, and was deleted with its events after the in-page confirmation, on the API and in the page. "My calendar" has no delete action, and the API answers 409.
- [x] 4. An automatic item appears once with two and with three visible calendars including it.
- [x] 5. Multi-day events are one bar in the month view; the time fields of the event form are `TimeField`; the hatch is fainter, except on the Learning track (see above).
- [x] 6. Tests cover the migration, the source switches, deduplication, deletion with its events, the default calendar rules and the month bar layout.
- [x] 7. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 8. The six screenshots are in `docs/reports/0018-calendars-as-views/`, plus one extra.
- [x] ADR-0020 has the headings of ADR-0019 and its wording is identical to the block of the spec (compared programmatically).
- [x] No comment in the 80 code and configuration files changed (scanned), no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format`, `npx prisma generate`.
- Stopping your API, at your request: `taskkill /PID 35628 /T /F`.
- Database states: `psql` inside the `lifeos-postgres-1` container; every read of `lifeos` with `default_transaction_read_only` on.
- Migration: `npx prisma migrate deploy` and `npx prisma migrate diff --from-config-datasource --to-schema` with `DATABASE_URL` pointing to `lifeos_test`.
- Verification, with scripts kept outside the repository:
  - the merge proof (copy, migrate, compare, clean up);
  - seeding `lifeos_test` with the built demo seeding; the script refuses any database whose name does not end with `_test`;
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and an empty Garmin key;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge with its own temporary profile, extensions and sync off, driven through its DevTools protocol on port 9335.
- At the end:
  - `lifeos_test` holds seven migrations and the empty default calendar; the integration tests ran last on it, and the scratch schema is gone;
  - my processes are stopped; nothing listens on 4100, 5174 or 9335;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (31460) is running;
  - the database containers are running.

## Changes

### Documents

- `docs/specs/0018-calendars-as-views.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0020-calendars-as-views.md`.
- `docs/reports/0018-calendars-as-views.md` and `docs/reports/0018-calendars-as-views/` (seven images).
- `docs/reports/0018-progress.md`: created, maintained, deleted.
- `README.md`: the Calendar section (model, routes) and the demo data sentence.

### Contracts

- `calendar/calendar.ts` and its spec: `AUTOMATIC_SOURCES`, `calendarSourcesSchema`, `EVERY_SOURCE_INCLUDED`, `automaticSourceSchema`; `isDefault` and `sources` on a calendar; `sources` on the input and in the list; `source` on an occurrence; the built-in schemas removed.
- `common/error.ts`: error code `conflict`.
- `index.ts`.

### API

- **Prisma:** `schema.prisma` and the migration `20261114180000_calendars_as_views`.
- **Domain** (`domain/calendars`): `automatic-sources.ts` replaces `built-in-calendars.ts` (deleted); `user-calendar.ts` (`sources`, `isDefault`, `DEFAULT_CALENDAR`, `canBeDeleted`); `occurrence.ts` and the four occurrence modules; two specs.
- **Application:** `calendars/calendar-repository.ts`, `manage-calendars.ts`, `list-occurrences.ts`; `demo/demo-calendar.ts`, `generate-demo-data.ts`, `demo-data-summary.ts`, `demo-data-seeding.ts` and their specs.
- **Infrastructure:** `prisma-calendar-repository.ts`; `prisma-calendar-repositories.integration.spec.ts`, `demo-garmin.integration.spec.ts`; new `calendars-as-views-migration.integration.spec.ts`.
- **Interface:** `calendars/calendar.controller.ts`, `calendar-response.ts` and the controller spec; `validation/contract-pipes.ts`, `validation/api-exception.filter.ts`; `calendar-contracts-agreement.spec.ts`.
- **Scripts:** `demo-seed.ts` and its spec.
- **Tests:** `test/fake-calendar-repositories.ts`, `test/integration/test-database.ts`.

### Web

- **Style:** `themes/light.ts` and `tokens/theme.ts` (hatch line, `progressHatch`), `tokens/scale.ts` (`switchTrack` 32, `switchThumb` 14), `tokens.test.ts`.
- **UI:**
  - New: `Switch`, `calendar/month-week-layout.ts`.
  - Changed: `Sidebar` (section action, pen without hover), `TimeField` (field layout, external error), `calendar/MonthGrid.tsx`, `calendar/calendar-types.ts`, `calendar/month-capacity.ts`, `calendar/calendar.module.css`, `charts/charts.module.css`, `index.ts`.
  - Tests: `controls.test.tsx`, `Sidebar/Sidebar.test.tsx`, `sheet.test.tsx`, `calendar/calendar.test.tsx`.
- **Data:** `endpoints/calendar-endpoints.ts`, `queries/calendar-queries.ts` with its test.
- **Features:**
  - `calendar/`: `CalendarSidebarSection.tsx`, `CalendarPanel.tsx`, `CalendarPanelProvider.tsx`, `CalendarPage.tsx`, `EventPanel.tsx`, `calendar-form.ts`, `calendar-directory.ts`, `calendar-grid-model.ts`, `calendar-panels.module.css`, and three test files.
  - `style-guide/`: `CalendarSection.tsx`, `style-guide.module.css`.
  - `today/`: `day-agenda.test.tsx` (renamed field only).
- **App:** `routes.test.tsx`.
- **Test helpers:** `test/fake-calendar-api.ts`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, ADR-0020, progress file |
| 1 | Contracts and API domain |
| 2 and 3 | Schema, migration, merge proof, repositories, migration test, use cases, controller, demo seed; done together because the API only compiles once they agree |
| 4 | Web data layer, sidebar, edit panel |
| 5 | Month bars |
| 6 | Time fields and hatch |
| 7 | Style guide, README, full checks, live run, screenshots, Learning track decision, report |

## Deviations

1. **The Learning track has its own token.** `--chart-progress-hatch` holds the previous hatch, as your answer 4 allows. The decision that the fainter track was "not readable" is mine.
2. **A new error code.** The API had no answer for a refused deletion, so `conflict` was added to the error codes of the contracts and to the exception filter.
3. **The time field of the form does not behave like the one of the entry panel on a refused entry.** In the form it returns to the last valid time and shows the message; in the entry panel it keeps the entry open. In the form the saved time must always be the one shown.
4. **A timed event shorter than 24 hours that crosses midnight** stays a line on its first day in the month view. Only all-day items and items of 24 hours or more are bars, as approved.
5. **The migration shows the default calendar and puts it first**, even if the oldest calendar was hidden. Hidden built-in calendars of the old model are not carried over; every switch starts on, as the spec says.
6. **The API does not recreate a missing default calendar.** The migration creates it, nothing deletes it, and the demo seeding recreates it. The test helper inserts it after truncating. See Open questions 3.
7. **Field renamed.** An occurrence carries `source` instead of `builtIn`, and the calendar list carries `sources`.
8. **The demo data holds one calendar**, so the summary line of `db:seed` reads `Calendar: "My calendar" alone, with 16 events`.
9. **A calendar opened from "+" before the calendars are loaded** shows no switch; it is saved with every source on.
10. **`SidebarAddItem` stays in the ui layer** for the style guide; the calendar group no longer uses it. `visibleLines` was removed from the ui layer, replaced by the week layout.
11. **README updated; `docs/architecture.md` not.**
12. **Extra screenshot and extra data.** `calendar-390-sidebar.png`, and the "Work" calendar and "Trip to Lisbon" added to the test database for the screenshots.
13. **Mobile emulation.** The headless browser did not report a device without hover, so on the 390 px screenshot the pens are visible through the narrow-layout rule; the rule for devices without hover is in the stylesheet but was not exercised live.

## Proposals for later specs

- A LifeOS date field independent of the browser language, to match the time field.
- Choose which calendar is the default, and reorder calendars.
- Move the events of a deleted calendar to another calendar instead of deleting them.
- Recreate the default calendar automatically, or guard it in the database.
- A Calendar section in `docs/architecture.md`.
- Draw a timed event that crosses midnight on both days in the month view.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api`.
- Split the bundle: it is 764 kB.

## Open questions

1. The Learning track keeps the previous hatch under its own token, because I found the fainter one unreadable on an 8 px track (contrast 1.06 to 1). Do you agree, or do you want one token everywhere with the fainter value?
2. In the form, a refused time returns to the last valid one with a message. Is that what you want, or should the typed text stay until it is corrected?
3. Should the API recreate "My calendar" by itself if a database ever has no default calendar?
4. Is a line on the first day right for a timed event that crosses midnight in the month view?
