# Report 0017 — Today direction A and alcohol-free timer

## Status

Complete. The eight acceptance criteria are met; criteria 4 and 6 carry the reservations listed under "Acceptance criteria". Four things to read first:

- **Your API on port 4000 was running when the task resumed, and it is not running now. I did not stop it.** At 16:20 an `npm run dev:api` started from your terminal at 15:05:37 was listening on port 4000 (watcher 27812). The watcher is still alive in your terminal, but its API process is gone and nothing listens on 4000. The likely cause is my `npm run build` at 16:34: it regenerates the database client and empties `apps/api/dist` while your watcher restarts from that folder. I did not restart it. Because the watcher is alive, **it will start the API again by itself on the next change to an API source file**. If the API must stay stopped, end `npm run dev:api` in your terminal.
- **The development database does not have the migration yet.** Run `npm run db:migrate` before starting the API again. Without the `drink_time` table, the day routes and the timer fail on `lifeos`.
- **The work was done in two sessions.** The first stopped at about 14:35 in the middle of Phase 6, with the progress file last written at 14:20 after Phase 5. On resuming I found Phases 6 to 8 already on disk, with two unfinished tests, 7 lint errors and 17 unformatted files. I finished them, then did Phases 9 and 10. What this report says about Phases 0 to 5 comes from the progress file; I re-ran every check and re-read the databases, but I did not redo the migration comparison of Phase 2.
- **The timer uses tabular figures, as Part C 5 and 6 ask, so its digits stand further apart than in the drawing** ("1 9" where the drawing sets "12" tight). See Open questions 1.

The development database was not modified by the task: same row counts, five migrations, same checksum of the drink servings. Its only change is two more rows in `garmin_sync`, written by your own API while it ran.

`docs/reports/0017-progress.md` is folded into this report and deleted.

## Results

### Checks

Run at 16:34 on Saturday 14 November 2026, after the last code change.

| Command                    | Result                                                        |
| -------------------------- | ------------------------------------------------------------- |
| `npm run build`            | passes                                                        |
| `npm run lint`             | passes, no error and no warning                               |
| `npm run format:check`     | passes                                                        |
| `npm run test`             | contracts 11 files / 147 tests, api 71 / 1163, web 55 / 1227  |
| `npm run test:integration` | 7 files / 89 tests                                            |

| Moment                         | contracts | api       | web                 | integration |
| ------------------------------ | --------- | --------- | ------------------- | ----------- |
| Start of the task (0016)       | 9 / 130   | 67 / 1101 | 49 / 1086           | 7 / 79      |
| After Phase 3                  | 11 / 147  | 71 / 1163 | not run             | 7 / 89      |
| At the resume, as found        | 11 / 147  | 71 / 1163 | 55 / 1226, 2 failed | not run     |
| After Phases 6 to 8, corrected | not run   | not run   | 55 / 1226           | not run     |
| End                            | 11 / 147  | 71 / 1163 | 55 / 1227           | 7 / 89      |

The style-literal guard is part of the web tests and passes. The production script was 751.74 kB (228.81 kB gzipped) at the resume build, before the style guide section was added; I did not read the size of the last build.

### Time of alcoholic drinks (Part A)

- **Storage.** A new table `drink_time` (day, type, position, instant with time zone) beside `drink_serving`. Servings and their quantities are untouched (ADR-0009). Check constraints: alcoholic types only, position from 0, and the instant inside the log day.
- **Log day (correction B).** Day D covers 05:00 of D to 05:00 of D+1 in Europe/Brussels. A beer added at 01:30 on the log of the previous day records 01:30 of the next calendar day; a time typed between 00:00 and 04:59 lands on the next calendar day.
- **"+" on today's log** stamps the drink in the browser at the tap; the API caps the instant at its own clock.
- **A stamp outside the window of the log being edited records no instant**, and the fallback applies. Tests: "records no time for a stamp outside the window of the log, so the fallback applies" (API domain), "records no time when the stamp falls outside the window of the log that is edited" and "gets no time from a stamp outside the window of the log that is open" (web).
- **Entry panel.** Each alcoholic tile with a quantity above zero shows "Last drink at" with a 24-hour field built in the ui layer (`TimeField`): typed as HH:MM, 00:00 to 23:59, no native time input. A drink without a recorded instant shows "--:--" until a time is typed, never an estimate. A time later than now is refused.
- **"−"** removes the most recent instant of that type, so the previous one is the latest again.
- **Fallback**, computed and never stored: the end of that day's evening (on the next calendar day when it ends after midnight), otherwise 24:00 in Europe/Brussels.
- **Contract.** The day gains `drinkTimes: { beer, wine, spirits }`, ISO instants in ascending order. More times than drinks of a type is refused with a 400 on `drinkTimes.<type>`.

### Alcohol-free timer (Part B)

- `GET /api/alcohol-free-stretch` answers `{ state: "no_data" }` or `{ state: "counting", currentStretchStart, longestStretch: { start, end } }`, where `end` is null while the current stretch holds the record. The zod contract is in `packages/contracts`.
- The page counts from `currentStretchStart` with a clock that ticks on each full second; the server never streams. Saving a day reloads the stretch.
- Format: "5 h 12 min 08 s", then "3 d 4 h 12 min" from one day, then "2 mo 3 d 4 h" from one calendar month. Minutes and seconds are always on two digits. Days and months are calendar-based in Europe/Brussels; hours are real elapsed hours (answer 9).
- "Longest stretch 18 d 4 h" with "6 to 24 Oct", "29 Sep to 16 Oct" across months, "28 Dec 2025 to 16 Jan" across years, and "since 6 Oct" while it is still going.
- Without any alcoholic drink the block reads "No drink logged yet".

### Live check of acceptance criterion 2

On my own instances (API 4100, web 5174, `lifeos_test` with the demo data), in headless Edge, without a page reload (one navigation entry at the end):

| Step                        | Brussels time | "Last drink at" | Timer           | Start given by the API   |
| --------------------------- | ------------- | --------------- | --------------- | ------------------------ |
| Page opened, 3 beers        | 16:33:18      | 09:14           | 7 h 18 min 49 s | 2026-11-14T08:14:29.551Z |
| "+" on Beer                 | 16:33:22      | 16:33           | 0 h 00 min 03 s | 2026-11-14T15:33:18.962Z |
| Time edited to 15:33        | 16:33:25      | 15:33           | 1 h 00 min 25 s | 2026-11-14T14:33:00.000Z |
| "25:99" typed               | 16:33:26      | refused: "Use HH:MM, from 00:00 to 23:59" | unchanged | unchanged |
| "−" on Beer                 | 16:33:29      | 09:14           | 7 h 19 min 00 s | 2026-11-14T08:14:29.551Z |

### Today in direction A (Part C)

- **One sheet.** Score, pillars, history line, six KPIs, and a right column with the timer, the next milestone and the records. At 1920 × 1080 the sheet runs from x 264 to 1888 and y 142 to 614 (drawing: 264 to 1887, 140 to 613); the right column is 392 px wide from x 1495, as in the drawing.
- **Records.** The three records of the drawing (longest run, best sleep score in 30 nights, longest logging streak) already had a data source. None was added or left out.
- **Tokens** (recorded by the first session): text styles score 132 px, timer 48 px, figure 30 px, timer unit 16 px, score unit 20 px, body large strong 14 px / 500; spacing step 13 (52 px); radius `sheet` 14 px; sizes `sheetAside` 392, `scoreSummary` 316, `timeField` 72; hatched track height 8; tall trend 200; motion `timer` 150 ms, `entrance` 400 ms, `stagger` 60 ms, `draw` 600 ms. **No new colour token**: the existing ink, hairline, muted (#5c5c5c, answer 6) and delta colours are used.
- **Deltas** are plain text (`DeltaText`); only the number is coloured. No badge is rendered on the page (tested). `DeltaBadge` remains for the other pages.
- **Hatching.** The Learning pillar has a hatched track and "Mood and energy, not logged" a hatched card, both with the hatch token of the calendar.
- **Figures.** Proportional on the content of Today; tabular in the timer only (tested). The other pages and the entry panel keep tabular figures.
- **Week section, running chart and day cards** keep their content and order, without outer cards.
- **Mobile.** At 390 px the sheet stacks score, pillars, history, timer, KPIs two by two, milestone and records, as in the drawing. No horizontal scroll (page width 390).

### "This week" (Part D)

As rendered with the demo data on Friday 13 November:

| Block             | Main figure            | Line under the bar        |
| ----------------- | ---------------------- | ------------------------- |
| Weight journey    | "10.5 kg lost of 31.5" | "21 kg to go"             |
| Running this week | "11.2 of 20 km"        | "2 runs"                  |
| Alcohol this week | "3 of 7 max"           | "4 of 5 alcohol-free days" |
| Alcohol energy    | "426 kcal"             | "≈ 0.06 kg"               |

The heading is "This week" with "Mon–Fri" as its only subtitle. Both the KPI and the block read "N of 5 alcohol-free days" against the weekly target (answer 5). Over the max, the number is red and the bar stays in ink (answer 7). Past weeks keep the naming of 0015 without the comparison text (answer 8).

### Screenshots

In `docs/reports/0017-today-direction-a/`, taken with headless Edge 157 on `lifeos_test` with the demo data, on Saturday 14 November 2026 between 16:33 and 16:35:

| File                         | Content                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- |
| `today-1920.png`             | Today at 1920 × 1080, Saturday 14 November                              |
| `today-390.png`              | Today at 390 px, full height (3119 px)                                  |
| `timer-detail@2x.png`        | The timer block at twice the size: "7 h 19 min 38 s", "Longest stretch 15 d 1 h", "24 Oct to 9 Nov" |
| `entry-panel-last-drink.png` | Entry panel just after "+" on Beer: 4 beers, "Last drink at 16:33"      |
| `today-vs-direction-a.png`   | `today-1920.png` beside `direction-a.png`                               |

Remaining differences with `direction-a.png`, as seen in `today-vs-direction-a.png`:

1. **Timer digits.** Tabular figures, so a "1" has space around it. The drawing sets the digits tight inside fixed slots.
2. **Hatch.** The Learning track uses the calendar hatch, which is fainter than the strokes of the drawing.
3. **Sidebar.** The current one, with its Calendars group, as the spec asks.
4. **"This week".** The figures and lines of Part D replace those of the drawing; the subtitle is the elapsed range only.
5. **Running chart.** Its existing content: "Running · 12 weeks", a scale up to 40 with the goal label on the right, where the drawing has "Running, last 12 weeks" and a scale up to 20.
6. **History line.** The first month label carries its year ("Jun 2026").
7. **Day cards and date field.** Unchanged: the cards list their lines one under the other, and the date field is the browser's.
8. **Data.** The demo data of Saturday 14 November (score 668, "Mon–Sat") where the drawing shows Friday 13 November (score 617).
9. **Mobile.** The description of Health and of Learning wraps under the label at 390 px; the drawing fits each pillar on one line. The top bar is the existing one, with its search field.

### Development database

`lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (13:56) | Resume (16:20) | End (16:35) |
| ------------------------- | ------------- | -------------- | ----------- |
| day_log                   | 261           | 261            | 261         |
| drink_serving             | 6             | 6              | 6           |
| goals                     | 1             | 1              | 1           |
| garmin_daily_summary      | 209           | 209            | 209         |
| garmin_sleep              | 199           | 199            | 199         |
| garmin_activity           | 8             | 8              | 8           |
| garmin_sync               | 13            | 15             | 15          |
| calendar                  | 2             | 2              | 2           |
| calendar_event            | 1             | 1              | 1           |
| built_in_calendar_setting | 0             | 0              | 0           |
| \_prisma_migrations       | 5             | 5              | 5           |

- The checksum of the drink servings (md5 of the rows ordered by day and position) is 735ed9ef0628e3958172121efc4864c8 at the three moments, with 6 rows and a quantity sum of 12.
- `lifeos` holds no `drink_time` table.
- The two extra `garmin_sync` rows were written between 13:56 and 16:20 by your API, which was running from 15:05.

Migration check, done by the first session (correction C): the 6 servings and their 2 days were copied read-only into `lifeos_test`; count, quantity sum and checksum were identical before and after the migration and identical to `lifeos`; the copied rows were then deleted.

### Acceptance criteria

- [x] 1. The migration `20261114140000_drink_time` exists as a file and is applied to `lifeos_test` (six migrations). Servings and quantities are unchanged; `lifeos` was not touched.
- [x] 2. Verified live, table above, and by tests.
- [x] 3. Domain tests cover the fallbacks (evening end, evening ending after midnight, end of day), the longest stretch including a current record, the no-data state, the three formats and their boundaries (59 min 59 s, 23 h 59 min 59 s, one day, end of a month) and the changes of March and October, including "24 h 30 min" before one day in October and one day after 23 hours in March.
- [x] 4. Today follows both drawings, with the nine differences listed above. No badge, no outer card around the week section, the style-literal guard passes.
- [x] 5. "This week" shows the figures and lines of Part D and nothing else.
- [x] 6. Motion is in place and tested in the test environment: the entrance plays once on the first visit of the Brussels day and rests afterwards, storage failures are caught, and reduced motion rests at once. Durations are tokens, and the global reduced-motion rule sets every animation and transition to zero. I did not watch the animations frame by frame in a browser.
- [x] 7. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 8. The five screenshots are in `docs/reports/0017-today-direction-a/`.
- [x] ADR-0019 has the headings of the earlier ADRs (correction A); its wording is identical to the block of the spec (compared programmatically).
- [x] No comment in the 115 hand-written code files changed by the task, no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no text file mentioning the tools used to produce the code (all scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint --fix`, `npx prettier --write`.
- Database states: a read-only script kept outside the repository, with `default_transaction_read_only` on.
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` on port 4100 against `lifeos_test`, without Garmin; web: the Vite server on port 5174. Both were left running by the first session (started 14:25) and reused.
  - Headless Edge driven through its DevTools protocol on port 9334 for the live check, the measurements and the screenshots; the comparison image is an HTML page captured the same way.
- Processes I stopped, all mine: the headless Edge of the first session (30512, port 9333), then at the end my API (21944), my web server (21972) and my headless Edge (17380), each with its own process tree.
- At the end:
  - `lifeos_test` is empty with six migrations applied; the integration tests ran last on it;
  - nothing listens on 4100, 5174, 9333 or 9334;
  - nothing listens on 4000; the watcher of your `npm run dev:api` (27812) is alive in your terminal without its API process, see Status;
  - your web server on 5173 (32664) is running.

## Changes

### Documents

- `docs/specs/0017-today-direction-a.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0019-alcohol-free-timer.md`.
- `docs/design/visual-reference.md`: a "Today" section (one sheet, hairlines, size scale, no badges, plain-text deltas, hatching, figures) naming `explorations/01-today/direction-a.png` as the target.
- `docs/architecture.md`: a section "Drink instants and the alcohol-free stretch" with the table, the domain modules and the endpoint.
- `docs/reports/0017-today-direction-a.md` and `docs/reports/0017-today-direction-a/` (five images).
- `docs/reports/0017-progress.md`: created, maintained, deleted.

### Contracts

- `common/calendar.ts` (the instant schema moved here), `day/drink-times.ts` and `drinks/alcohol-free-stretch.ts` with their specs, `day/day.ts` (`drinkTimes`), `garmin/garmin.ts`, `index.ts`.

### API

- **Prisma:** `schema.prisma` (model `DrinkTime`) and the migration `20261114140000_drink_time`.
- **Domain** (`domain/day`): `drink-times.ts` (log day window, cap at now, drop outside the window, count check), `drink-instants.ts` (fallback, instants of a day), `alcohol-free-stretch.ts`, each with a spec; `day-log.ts`.
- **Application:** `drinks/get-alcohol-free-stretch.ts`, `day-log/replace-day.ts`, `day-log/day-log-repository.ts`; the demo generator sends empty drink times.
- **Infrastructure:** `prisma-day-log-repository.ts` and its integration spec.
- **Interface:** `drinks/alcohol-free-stretch.controller.ts`, `alcohol-free-stretch-response.ts`, `drinks.module.ts`, `day/day-input.ts`, `day/day-response.ts`, with the controller specs and `contracts-agreement.spec.ts`.
- **Tests:** `test/fake-day-log-repository.ts`, `test/integration/test-database.ts`.

### Web

- **Style:** `tokens/scale.ts`, `format/stretch.ts` with its test, `format/quantities.ts`, `global.css`, `index.ts`, `tokens.test.ts`.
- **Data:** `calendar/brussels-time.ts`, `calendar/stretch-parts.ts` with its test, `calendar/log-day.ts`, `endpoints/endpoints.ts`, `queries/day-queries.ts`, `queries/query-keys.ts`, `queries/saved-day.ts`, `index.ts`.
- **UI:**
  - New: `TimeField` (with `time-entry.ts`), `CrossFade`, `StretchTimer`, `DeltaText`, `card-surface.ts`.
  - Changed: `charts/ProgressBar.tsx` (`valueRest`, `valueTone`, `missing`, `entranceOrder`), `charts/charts.module.css`, `charts/TrendChart.tsx`, `charts/trend-chart-model.ts`, `charts/chart-geometry.ts`, `HeroCard`, `KpiCard` (`note`), `MilestoneCard` (`remaining`), `HighlightList` (`value`), `EntryCard`, `DeltaBadge`; the three cards take `surface="plain"`.
  - Tests: `sheet.test.tsx`.
- **Features:**
  - `today/`: `alcohol-free.ts`, `AlcoholFreeTimer.tsx`, `use-ticking-clock.ts`, `entrance.ts`, `TodayPage.tsx`, `today.module.css`, `WeekRecap.tsx`, `week-recap.ts`, `day-kpis.ts`, `garmin-kpis.ts`, `hero.ts`, `milestone.ts`; tests `alcohol-free.test.tsx` (new) and the six existing Today test files.
  - `daily-entry/`: `drink-times.ts`, `DrinksSection.tsx`, `EntryPanel.tsx`, `day-draft.ts`, `field-errors.ts`, `entry-panel.module.css`; tests `drink-times.test.ts`, `last-drink.test.tsx`, `day-draft.test.ts`, `EntryPanel.test.tsx`.
  - `style-guide/`: `SheetSection.tsx` (new), `StyleGuidePage.tsx`, `style-guide.module.css`.
- **App:** `routes.test.tsx`.
- **Test helpers:** `test/fake-api.ts`, `test/render-today.tsx`.

### Phases

| Phase | Content | Session |
| --- | --- | --- |
| 0 | Your API stopped at your request, development row counts, spec, ADR-0019, progress file | first |
| 1 | Contracts and API domain | first |
| 2 | Schema, migration, repository, migration check | first |
| 3 | Use case and routes | first |
| 4 | Web tokens, formats, ui components | first |
| 5 | Entry panel | first |
| 6 to 8 | Today sheet, "This week", motion and mobile | first, corrected and verified in the second |
| 9 | Style guide samples, visual reference, architecture | second |
| 10 | Live check, screenshots, full checks, row counts, report | second |

Changes made in the second session: the two unfinished tests of `alcohol-free.test.tsx` (the earlier weight moved before the week so that a weekly change exists; the dialog looked up once the panel is open), 7 lint errors, 17 files reformatted, the muted "Not tracked yet", the style guide section and its test, the two documents, the screenshots and this report.

## Deviations

1. **The watcher of your API lost its process during my build.** See Status. I did not foresee that building the API while your watcher runs empties the folder it starts from.
2. **A type with a recorded instant adds no fallback for its other drinks.** Three beers of which one has a time count as one instant, the recorded one. Only a type without any recorded time on that day uses the fallback, once. This was decided in the first session; it affects the timer on days that mix old and new drinks.
3. **The web app has no domain layer.** The calendar arithmetic of the stretch is in `data/calendar/stretch-parts.ts` and the three formats in `style/format/stretch.ts`, both pure and tested.
4. **The timer cross-fades digit by digit** when a minute or an hour changes; the seconds change in place.
5. **The entrance waits for the data.** On the first visit of the day the bars and the line start once every query has answered, so they do not grow from empty values.
6. **"Not tracked yet" is muted and regular**, as in the drawing, where it was in ink and medium weight. `ProgressBar` marks the value of a missing figure for that.
7. **`docs/architecture.md` gained a section**, since the document had no list of modules or endpoints to extend. `README.md` was not changed.
8. **The style guide has a new "Sheet" section** with the plain surfaces, `StretchTimer`, `DeltaText`, `CrossFade`, `TimeField` and the new `ProgressBar` options.
9. **The screenshots show Saturday 14 November**, the day of the demo data, where the drawing shows Friday 13 November.
10. **A new browser instance.** The headless Edge left by the first session had loaded extensions and a sync dialog from the Windows account into its temporary profile. I stopped it and started another with extensions and sync turned off.

## Proposals for later specs

- Tight digits in fixed-width slots for the timer, as drawn.
- A stronger hatch for the missing-data track, or one shared decision with the calendar hatch.
- One line per pillar at 390 px, with a smaller description.
- The time of each drink of a day, not only the latest of its type, and a drink history.
- A "Routes" entry for the alcohol-free stretch in `README.md`.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api`.
- The other pages on plain-text deltas and proportional figures.
- Split the bundle: it is over 750 kB.

## Open questions

1. The timer follows the spec with tabular figures, which spaces its digits more than the drawing. Do you want the tight digits of the drawing inside fixed-width slots?
2. Is the calendar hatch strong enough on the Learning track, or should it come closer to the strokes of the drawing?
3. On a day that mixes drinks with and without a time, only the timed ones of a type count (Deviations 2). Is that the behaviour you want?
4. At 390 px the descriptions of Health and Learning wrap under their label. Acceptable, or one line each with smaller text?
