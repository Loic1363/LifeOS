# Report 0016 — Calendar

## Status

Complete. Every acceptance criterion is met, with three things to read first:

- **Your API is stopped and the development database does not have the migration yet.** Run `npm run db:migrate`, then `npm run dev:api`. Until then the calendar of your web server on port 5173 has nothing to load.
- **I stopped your API at your request.** It ran in watch mode (processes 28064 and 28136, started 11:31, port 4000). At 11:44 I ended those two processes; the npm and cmd parents exited by themselves. I did not start it again. Your web server on 5173 was left alone and is still running.
- **The database containers were stopped when the task began** ("Exited (255)"). `npm run db:up` started them at 11:45; they are running.

The development database was not modified: every table has the same row count before and after, four migrations are applied, and it holds no calendar table.

The plan was approved with six answers, all applied. The work ran in twelve phases (0 to 11), without a context reset. `docs/reports/0016-progress.md` was updated at the end of each phase; its content is folded into this report and the file is deleted.

## Results

### Checks

| Command                    | Result                                                      |
| -------------------------- | ----------------------------------------------------------- |
| `npm run build`            | passes                                                      |
| `npm run lint`             | passes, no error and no warning                             |
| `npm run format:check`     | passes                                                      |
| `npm run test`             | contracts 9 files / 130 tests, api 67 / 1101, web 49 / 1086 |
| `npm run test:integration` | 7 files / 79 tests                                          |

| Moment                   | contracts | api       | web       | integration |
| ------------------------ | --------- | --------- | --------- | ----------- |
| Start of the task (0015) | 8 / 115   | 60 / 976  | 42 / 897  | 6 / 45      |
| After Phase 1            | not run   | not run   | 42 / 901  | not run     |
| After Phases 2 and 3     | 9 / 130   | 64 / 1057 | not run   | 7 / 79      |
| After Phase 4            | 9 / 130   | 67 / 1101 | not run   | 7 / 79      |
| After Phase 6            | 9 / 130   | 67 / 1101 | 45 / 981  | 7 / 79      |
| End                      | 9 / 130   | 67 / 1101 | 49 / 1086 | 7 / 79      |

The production script is 739.62 kB (224.87 kB gzipped), up from 690.39 kB; the stylesheet is 81.49 kB. The bundler still prints its notice about chunks over 500 kB.

### Reference measurements

`primary-areas-calendar.png` is 944 × 559, about two thirds of a 1416 × 838 window. The two other reference files are WebP with a `.png` name; I could view them but measured only the first.

| Element                      | Image px | Native px | Built            |
| ---------------------------- | -------- | --------- | ---------------- |
| Sidebar width                | 152      | 228       | 232 (existing)   |
| Top bar height               | 38       | 57        | 56 (existing)    |
| Toolbar band                 | 42       | 63        | 64               |
| Pills and "+ New" height     | 21       | 32        | 32 (existing)    |
| Day heading row              | 32       | 48        | 48               |
| Hour row                     | 54       | 81        | 80               |
| Hour column                  | 70       | 105       | 104              |
| Day column, five days        | 144.5    | 217       | 216 at 1416 wide |
| Card inset from column lines | 5–6      | 8         | 8                |
| Card inset top / bottom      | 6 / 4–5  | 8 / 6     | 8 / 6            |
| Card left edge               | 2        | 3         | 3 (existing)     |

Three more observations shaped the build: hour labels sit in the middle of their row; an hour cell holding an event is white around the card, and only empty hour cells are hatched; "See details" appears only on two-hour cards.

### Calendars and events (Part A)

- **Tables.** `calendar` (name, colour, visible, position), `calendar_event` (calendar with cascade, title, notes, all-day flag, start and end as a date plus a minute of the day, recurrence frequency, interval and until date) and `built_in_calendar_setting` (key, visible).
- **Migration `20261114120000_calendar`.** Three enums, three tables, two indexes, the foreign key, ten check constraints, and the two calendars "My calendar" (violet) and "Professional" (blue). Applied to `lifeos_test`; `prisma migrate diff` reports no difference with the schema, and the two rows were read back.
- **Bounds.** Calendar name 1–40 characters; title 1–120; notes up to 2000; an event lasts at most 31 days; interval 1–99; the until date is not before the start. The domain validates them with field paths, the contracts restate them under an agreement test, and the database refuses each of them in an integration test.
- **Times** are Brussels wall time, never an instant, so daylight saving needs no conversion. An all-day event holds inclusive dates.
- **Recurrence.** Daily, weekly, monthly or yearly, every N, until an inclusive date. Monthly and yearly are computed from the original start, and a day missing from a month falls on its last day (approved answer 2). The expansion jumps straight to the requested range.
- **Occurrences.** `GET /api/calendar/occurrences` answers for 400 days at most, for visible calendars only, sorted by day, all-day first, then time.

| Route | Answer |
| --- | --- |
| `GET /api/calendar/calendars` | `calendars` (id, name, color, visible, eventCount) and `builtIn` (key, name, color, visible) |
| `POST /api/calendar/calendars` | 201 with the calendar, added at the end |
| `PUT /api/calendar/calendars/:id` | the calendar renamed, recoloured or hidden; 404 when unknown |
| `DELETE /api/calendar/calendars/:id` | 204; its events go with it |
| `PUT /api/calendar/built-in/:key` | the built-in calendar with its new visibility |
| `GET /api/calendar/occurrences?from=&to=` | `from`, `to` and the occurrences |
| `GET`, `PUT`, `DELETE /api/calendar/events/:id` | the event and its whole series |
| `POST /api/calendar/events` | 201 with the event; an unknown calendar is refused on `calendarId` |

Recurrence tests, all against known dates:

- yearly on 29 February: 2024-02-29, 2025-02-28, 2026-02-28, 2027-02-28, 2028-02-29;
- monthly on the 31st: 31 Jan, 28 Feb, 31 Mar, 30 Apr, 31 May, 30 Jun, 31 Jul, and 29 Feb in 2024;
- every N: every 3 days, every 2 weeks, every 2 months without drifting, every 4 years;
- until dates: included on the day itself, excluded the day before, and a range after the end;
- ranges starting in the middle of a series, before its start, and in year 9999;
- series of several days, and 400 days of a daily series.

### Built-in calendars (Part B)

- **Belgian holidays.** The ten holidays are computed for any year, Easter by the anonymous Gregorian algorithm (Easter Monday +1, Ascension +39, Whit Monday +50). Tested against known dates:

| Year | Easter Monday | Ascension Day | Whit Monday |
| ---- | ------------- | ------------- | ----------- |
| 2024 | 1 April       | 9 May         | 20 May      |
| 2025 | 21 April      | 29 May        | 9 June      |
| 2026 | 6 April       | 14 May        | 25 May      |
| 2027 | 29 March      | 6 May         | 17 May      |
| 2030 | 22 April      | 30 May        | 10 June     |
| 2038 | 26 April      | 3 June        | 14 June     |

Easter Sunday itself is checked for twelve years, 1818 and 1943 included (the earliest and latest dates). In 2008 Ascension Day falls on Labour Day; both are kept.

- **Runs.** Garmin activities that are runs, from the local start for the duration, titled "Run", with distance, duration and pace. The web writes "8.2 km · 5:22 /km".
- **Evenings out.** Days logged as out, titled with their description, ending on the next day when they end after midnight. Without a start time the evening is an all-day entry; with a start and no end it shows as a one-hour block with only its start time.
- All three are visible by default, hideable, and open a detail card instead of the panel.

### Screens (Part C)

- **Sidebar.** A "Calendars" section under "Areas": your calendars, then Belgian holidays, Runs and Evenings out, then "Add calendar". The square is a switch (solid when shown, outlined when hidden) that acts at once; the label links to `/calendar`; a pen appears on hover or focus for your own calendars.
- **Calendar panel.** Name, seven colour swatches, Save (Enter saves), and Delete with an inline question that counts the events: `Delete "Professional" and its 12 events?`.
- **Route `/calendar?view=&date=`.** The grid reaches the edges of the content area, the page fills the height and only the grid scrolls.
- **Toolbar.** A view pill with a menu (Day, Work week, Week, Month), a group with previous, the range ("9 – 15 Nov 2026"), next and Today, and the black "New" button on the right.
- **Week, work week and day.** Day headings "Mon 9", hour labels "08:00" centred in their row, 24 rows of 80 px opened at 07:00, hatching on free hours only, an all-day row under the headings, a near-black line with a dot for the current time and its label in the hour column.
- **Cards.** Tint, 3 px edge, title, time range "10:00–11:00", the colour square top right, and "See details" from 1 h 30. Under 45 minutes a card is one line. Overlapping events share the column side by side; with three or more side by side the square and the link are dropped.
- **Month.** Monday-first weeks, days of other months hatched, all-day entries as tinted chips, timed ones as "19:00 Dinner" with a square. The number of lines follows the cell height (six at 1080 px), then "+ N more" opens that day.
- **Creating and opening.** Clicking a free slot opens the panel at that half hour for one hour; the all-day row and a month day create an all-day event; "New" starts at the next full hour of today. Clicking an event opens it; a holiday, a run or an evening out opens a small detail card beside it.
- **Event panel.** Cards for the title, the calendar, When (Timed / All day, start and end), Repeat (Never, Daily, Weekly, Monthly, Yearly, then "Every N" and "Until") and Notes, each with a summary such as "Mon 16 Nov · 10:00–11:00" or "Every 2 weeks until 31 Dec 2026". Explicit Save; Enter in the title and Ctrl+Enter save; moving the start moves the end; leaving with changes asks "Discard changes?"; Delete asks "Delete this event?" or "Delete the whole series?". Field errors show under their field, from the browser checks and from the API.
- **Narrow screens.** The day view by default, Day and Month in the menu, a 48 px hour column, and a month of coloured squares that open the day. Measured at 390 × 844 on both views: the document is 390 px wide and nothing reaches beyond 390 px.

### Today (Part D) and the four answers of Report 0015

- **Events line.** Under the "Day" label, one line lists the selected day's holidays, all-day events, then timed events with their time: "Christmas Day · 19:00 Dinner at Mum's". Runs and evenings out are left out (approved answer 5). With the demo data the line reads "Weekend in the Ardennes".
- **Height.** Measured at 1920 × 1080 with the line shown: the document is 1080 px high and the last card ends at 1029 px, inside the 1048 px of the content frame. The fallback of the plan was not needed.
- **"Alcohol-free week"** and the weeks in a row now read only from the following Monday; on the Sunday the week still reads "so far".
- **Both badges** over the max with fewer drinks, the negative one first, and **no badge without a comparable week** were already the behaviour; each now has a test.
- **"Suggested: N"** shows only while the goals field is empty.

### Live check (test database, demo data)

The built API ran on port 4100 against `lifeos_test`, seeded with the demo data (368 days, 141 runs, 2 calendars, 16 events), without a Garmin key.

- `GET /api/calendar/occurrences?from=2026-11-09&to=2026-11-15` returned 19 occurrences: 14 events, Armistice Day, 2 runs and 2 evenings out.
- Adding a calendar and a monthly event answered 201; the event appeared on 19 December.
- An event with a blank title and an end before its start was refused with both field messages.
- Hiding and showing Runs answered with the new visibility.
- Deleting the calendar answered 204 and its event then answered 404.

### Screenshots

In `docs/reports/0016-calendar/`, taken with headless Edge 157 on `lifeos_test` with the demo data, on Saturday 14 November 2026 around 12:36:

| File | Content |
| --- | --- |
| `week-1920.png` | Week of 9 November at 1920 × 1080: violet and blue calendars, three overlapping events on Thursday, Armistice Day and two other all-day bars, the current time line on Saturday |
| `work-week-1920.png` | Work week at 1920 × 1080 |
| `day-1920.png` | Thursday 12 November at 1920 × 1080 |
| `month-1920.png` | November 2026 at 1920 × 1080 |
| `event-panel-1920.png` | Event panel on "Project review", a series every 2 weeks |
| `sidebar.png` | Sidebar at twice the size, with Runs hidden to show an outlined square |
| `day-mobile.png`, `month-mobile.png` | 390 × 844 |
| `calendar-vs-reference.png` | The reference beside the built work week at 1416 × 838 |
| `detail-card-1920.png` | Extra: the detail card of a run, the grid scrolled to the evening |
| `today-1920.png` | Extra: Today with the events line |

Remaining differences with the reference, as seen in `calendar-vs-reference.png`:

1. Times on 24 hours ("08:00"), as the spec asks.
2. The grid opens at 07:00 and has an all-day row under the headings, so the first hour sits about 33 px lower.
3. The view pill stands alone; previous, next and Today take the place of the time zone pill.
4. Free hours use the LifeOS hatch, which is more visible than the faint texture of the reference.
5. Areas and calendars are marked by squares, not icons (ADR-0014), on the cards and in the sidebar.
6. The typeface is Onest with tabular figures.
7. The demo week holds two calendars, so the cards are violet and blue only; the reference shows six colours.
8. The sidebar is the one of LifeOS: Today, six areas, five calendars.

### Style guide and style layer

- New tokens: the neutral calendar colour set and the current-time colour, and the calendar metrics (`--calendar-*`) measured above.
- The style guide gains a "Calendar" section: view menu, colour swatches, calendar rows, a time grid with an overlap, all-day bars and the current time, a month grid, and the calendar tokens.
- The style-literal guard passes: geometry reaches the stylesheet as unitless variables that the tokens multiply.

### Development database

Row counts of `lifeos`, read-only:

| Table                | Before (11:45) | After (12:41) |
| -------------------- | -------------- | ------------- |
| day_log              | 260            | 260           |
| drink_serving        | 4              | 4             |
| goals                | 1              | 1             |
| garmin_daily_summary | 208            | 208           |
| garmin_sleep         | 198            | 198           |
| garmin_activity      | 8              | 8             |
| garmin_sync          | 12             | 12            |
| \_prisma_migrations  | 4              | 4             |

The latest sync is still the one of 13 November at 21:57 UTC, and `lifeos` holds none of the three calendar tables.

### Acceptance criteria

- [x] Plan approved before implementation; the progress file was maintained after each phase and is deleted.
- [x] `npm run build`, `lint`, `format:check`, `test` and `test:integration` succeed; test counts above.
- [x] Belgian holidays tested for 2024, 2025, 2026, 2027, 2030 and 2038; recurrence tested on 29 February, on the 31st, with until dates and every N.
- [x] Screenshots with demo data, stored next to the report, with the differences listed.
- [x] The development database was not modified (row counts above).
- [x] ADR-0018 is identical to its block in the spec (compared programmatically); style guide updated; the style-literal guard passes.
- [x] No comment in hand-written files (a scan for `//` and `/*` only matches glob patterns, a regular expression and an `Accept` header), no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no text file mentioning the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format` and `npx prisma generate`.
- Stopping your API, at your request: `Stop-Process` on processes 28064 and 28136 only. Then `npm run db:up`.
- Row counts: `psql` inside the `lifeos-postgres-1` container, with `default_transaction_read_only` on.
- Migration check: `npx prisma migrate deploy` and `npx prisma migrate diff --from-config-datasource --to-schema` with `DATABASE_URL` pointing to `lifeos_test`.
- Verification, with scripts kept outside the repository:
  - seeding `lifeos_test` with the built demo seeding; the script refuses any database whose name does not end with `_test`;
  - API: the built `dist/main.js` in `apps/api`, with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and an empty Garmin key;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge driven through its DevTools protocol on port 9333 for the measurements and the screenshots; the comparison image is an HTML page captured the same way.
- At the end:
  - `lifeos_test` is empty, with the five migrations applied; the integration tests ran last on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9333;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (28324) is still running;
  - the database containers are running (`lifeos-postgres-1` healthy, `lifeos-adminer-1`).

## Changes

### Documents

- `docs/specs/0016-calendar.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0018-calendar.md`.
- `docs/reports/0016-calendar.md` and `docs/reports/0016-calendar/` (eleven images).
- `docs/reports/0016-progress.md`: created, maintained, deleted.
- `README.md`: a "Calendar" section with the routes, and the demo data lines.

### Contracts

- `calendar/calendar.ts` and its spec, exported from `index.ts`: colours, built-in keys, calendars, events, recurrence, occurrences, bounds.

### API

- **Prisma:** `schema.prisma` and the migration `20261114120000_calendar`.
- **Domain** (`domain/calendars`): `calendar-color`, `user-calendar`, `built-in-calendars`, `month-arithmetic`, `recurrence`, `event`, `occurrence`, `event-occurrences`, `belgian-holidays`, `run-occurrences`, `evening-occurrences`, with four specs.
- **Application** (`application/calendars`): the two repository ports, `manage-calendars.ts`, `manage-calendar-events.ts`, `list-occurrences.ts`.
- **Application** (`application/demo`): `demo-calendar.ts` and its spec; `generate-demo-data.ts`, `demo-data-seeding.ts`, `demo-data-summary.ts` and their specs.
- **Infrastructure:** `prisma-calendar-repository.ts`, `prisma-calendar-event-repository.ts` and their integration spec; `demo-garmin.integration.spec.ts` extended.
- **Interface:** `calendars/calendar.controller.ts`, `calendar-response.ts`, `calendars.module.ts` and the controller spec; `calendar-contracts-agreement.spec.ts`; `validation/contract-pipes.ts`, `repository/repository.module.ts`, `app.module.ts`, `demo/demo-data-database.ts`; `response-precision.spec.ts` and `score.controller.spec.ts` updated.
- **Scripts:** `demo-seed.ts` (question and summary line) and its spec.
- **Tests:** `test/fake-calendar-repositories.ts`, `test/start-test-api.ts`, `test/integration/test-database.ts`.

### Web

- **Style:** the calendar colours and metrics (`tokens/theme.ts`, `tokens/scale.ts`, `themes/light.ts`, `custom-properties.ts`, `index.ts`), `formatDayHeading`, `formatFullMonthYear`, `formatHourLabel`, `formatCalendarRange`, with tests.
- **UI:**
  - New: `PillMenu`, `ColorSwatches`, `ui/calendar` (`TimeGrid`, `MonthGrid`, `EventDetailCard`, `month-capacity`, `use-element-height`, types, stylesheet), `SidebarCalendarItem`, `PillLabel`.
  - Changed: `AreaMarker` (`outlined`), `AppShell` (`bleed`), `Button` (`danger`).
  - Tests: `calendar/calendar.test.tsx` (new), `controls.test.tsx`, `Sidebar.test.tsx`, `AppShell.test.tsx`, `Button.test.tsx`.
- **Data:** `http/request.ts` (POST and DELETE), `endpoints/calendar-endpoints.ts`, `queries/calendar-queries.ts` with its test, `queries/query-keys.ts`, `saved-day.ts` and `garmin-queries.ts` (occurrences reload), `calendar/calendar-day.ts` (months) with tests, `calendar/brussels-time.ts`, `index.ts`.
- **Features:**
  - `calendar/` (new): `CalendarPage`, `EventPanel`, `CalendarPanel`, `CalendarPanelProvider`, `CalendarSidebarSection`, `calendar-view`, `event-layout`, `calendar-grid-model`, `calendar-directory`, `occurrence-detail`, `event-draft`, `calendar-form`, `calendar-colors`, two stylesheets and four test files.
  - `today/`: `day-agenda.ts` with its test, `TodayPage.tsx`, `today.module.css`; `day-kpis.ts`, `week-recap.ts` and their tests for the Monday rule.
  - `goals/`: `GoalsPanel.tsx`, `goals.test.tsx`.
  - `style-guide/`: `CalendarSection.tsx`, `StyleGuidePage.tsx`, `ColorSection.tsx`, `style-guide.module.css`.
- **App:** `CalendarRoute.tsx`, `routes.tsx`, `paths.ts`, `AppSidebar.tsx`, `AppLayout.tsx`, `routes.test.tsx`.
- **Test helpers:** `test/fake-calendar-api.ts`, `test/fake-api.ts`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | API stopped, containers up, development row counts, spec, ADR-0018, progress file |
| 1 | The four small changes of Report 0015 |
| 2 | Contracts and domain |
| 3 | Schema, migration, repositories, integration tests |
| 4 | Use cases, controller, demo data |
| 5 | Tokens, formats, ui components, style guide |
| 6 | Web data layer, sidebar section, calendar panel |
| 7 | Calendar page, week, work week and day views, detail card |
| 8 | Event panel |
| 9 | Month view and narrow layouts |
| 10 | Today line |
| 11 | Full checks, live run, screenshots, row counts, report |

## Deviations

1. **Date and time fields follow the browser.** The grid, the cards, the summaries and the Today line always write 24-hour times. The start and end fields of the event panel are the browser's own date and time inputs, as in the existing panels, so their format follows the browser's language ("18-09-2026" and "14:00" in the screenshot). See Open questions 1.
2. **The view pill is not joined to the period group.** Its menu needs its own container, so it stands beside the group, where the reference joins the two.
3. **The month view repeats an event of several days on each of its days** as a chip, instead of one bar across the days. The week views draw one bar.
4. **Cards adapt to their size.** Under 45 minutes a card is one line where the title comes first; with three or more events side by side the square and "See details" are dropped; the figures of a run show on its card from 1 h 15. A very short event counts as half an hour when looking for overlaps.
5. **A timed event of 24 hours or more** is drawn in the all-day row. One that ends at midnight is not drawn on the next day.
6. **The hour label under the current-time label is hidden**, since both sit in the middle of the row when the time is near the half hour.
7. **"New" waits for the calendars.** It is disabled until they are loaded, and opens the calendar panel when there is none. Any calendar can be deleted, the last one included.
8. **The `db:seed` command replaces every calendar**, including ones you created, with the two default calendars and 16 demo events, and shows the built-in calendars again. It asks first when the database holds a calendar event; two empty default calendars do not count as data. See Open questions 2.
9. **The occurrences route answers for visible calendars only.** The sidebar switch changes at once, then the occurrences reload.
10. **The detail card has no link** to the Activity or Social page; it shows the calendar, the title, the date and time and the detail line, as planned.
11. **The Today line is plain text** and follows the selected day. An event that began on an earlier day is named without a time.
12. **The API folders are named `calendars`** (plural), because `domain/calendar` already holds the date arithmetic.
13. **Colour names.** The swatches are named Violet, Blue, Green, Orange, Pink, Purple and Grey; the API stores the area keys and `neutral`.
14. **Small additions to shared components.** `AreaMarker` can be outlined, `Button` has a `danger` variant for removals, `PillLabel` shows a text inside a pill group, and `AppShell` can let a page reach its edges.
15. **Grid slots are mouse targets.** They are buttons outside the tab order; the keyboard path is "New" and the event cards.
16. **The "When" card of a series** shows the first date of the series, since the series is edited as a whole.
17. **README.** A "Calendar" section and two demo data sentences were added.
18. **Extra screenshots.** `detail-card-1920.png` and `today-1920.png`.
19. **Report 0015, answers 2 and 3** needed no code change: both were already the behaviour. Tests were added.

## Proposals for later specs

- A LifeOS time field on 24 hours, independent of the browser's language.
- Join the view pill and the period group, as in the reference.
- One bar across the days for events of several days in the month view.
- A date picker on the range pill, and remembering the last view.
- Make the Today line a link to the day view; link the detail card of a run to Activity.
- Reorder calendars; choose the colour of the built-in calendars.
- Edit or delete a single occurrence of a series.
- Arrow keys to move in the grid and create an event from the keyboard.
- A fainter hatch for the calendar, closer to the reference.
- Use the holiday computation for milestones, as ADR-0018 foresees.
- Split the bundle (calendar, style guide, area pages): it is 740 kB.
- An integration test that applies each migration to a seeded database.

## Open questions

1. The start and end fields are the browser's date and time inputs, so their format follows the browser's language. Is that acceptable, or do you want a LifeOS field that always shows 24 hours?
2. `npm run db:seed` removes every calendar, yours included, before writing the demo ones. Is that what "replaced like the rest" means, or should calendars you created be kept?
3. In the month view, should an event of several days be one bar across the days rather than a chip on each day?
4. Should the hatch of free hours be fainter in the calendar, to come closer to the reference, or stay the LifeOS hatch used everywhere else?
5. Is near black right for the current-time line, or do you want a colour?
