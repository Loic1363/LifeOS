# Report 0025 — Today day row as tiles, and pending fixes

## Status

Complete. The eight acceptance criteria are met. Six things to read first:

- **Your API is stopped.** `npm run dev:api` was listening on port 4000 when the task started. At your request I ended that process tree only, at 20:58 (API process 28192, root of the tree 28212). Your terminal (11384) and your web server on 5173 (22672) were left alone; the web server is still running and already serves the new pages. Run `npm run dev:api` to start the API again. No migration is needed.
- **Above "Day", three things changed, all asked by the spec or caused by the clock.** The "Edit last drink" link under the timer (Part B 3), the Social description "People seen" (Part D 2), and the timer digits. Every other element keeps its position, its size and its text: 468 elements compared one by one.
- **The page fits 1920 × 1080.** The nine tiles sit in one row from 930 to 1024 px; the document is exactly 1080 px tall.
- **Two faults were found in the live run and corrected before this report.** Under the development server the time field opened at rest after "Edit last drink"; and one of my own formatting runs had rewritten the generated figure stylesheet. Both are described under Deviations.
- **One call to confirm:** the "Edit last drink" link sits 4 px above the hairline of the timer block, so that nothing else moves. See Open questions 1.
- **`lifeos` was not modified:** the same row counts and the same eleven migrations at 20:58 and at 21:58.

`docs/reports/0025-progress.md` was updated after each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Sunday 15 November 2026 between 21:55 and 21:57, after the last change; the integration tests ran last. Port 4000 was free.

| Command                    | Result                                                        |
| -------------------------- | ------------------------------------------------------------- |
| `npm run build`            | passes                                                        |
| `npm run lint`             | passes, no error and no warning                               |
| `npm run format:check`     | passes                                                        |
| `npm run test`             | contracts 16 files / 235 tests, api 109 / 1839, web 87 / 1940 |
| `npm run test:integration` | 14 files / 198 tests                                          |

| Moment                          | contracts | api        | web       | integration |
| ------------------------------- | --------- | ---------- | --------- | ----------- |
| Start of the task (Report 0024) | 16 / 234  | 108 / 1811 | 84 / 1827 | 14 / 196    |
| After Phase 1                   | 16 / 235  | 109 / 1839 | not run   | not run     |
| After Phase 2                   | not run   | not run    | 86 / 1896 | not run     |
| After Phase 3                   | not run   | not run    | 87 / 1918 | not run     |
| After Phases 4 to 6             | not run   | not run    | 87 / 1940 | not run     |
| End                             | 16 / 235  | 109 / 1839 | 87 / 1940 | 14 / 198    |

The production script is 957.16 kB (281.42 kB gzipped) and the stylesheet 191.68 kB.

### Day row as tiles (Part A)

Measured with headless Edge 157 on `lifeos_test` with the demo data of Sunday 15 November 2026.

| Width | Layout | Tiles (top / bottom) | Document |
| --- | --- | --- | --- |
| 1920 × 1080 | one row of nine | 930 / 1024 | 1920 × 1080, no scrolling |
| 1366 | three columns, three rows | 1532 / 1626, 1634 / 1728, 1736 / 1830 | 1854 px tall |
| 390 | two columns, Social across both | five rows from 2504 to 3018 | 390 px wide, 3034 px tall |

- **Bottom of the last element at 1920 × 1080: 1024 px.** The natural height of the content is 1056 px, so 24 px are free.
- **Tile widths at 1920**, from their text plus an equal share of what is left: Weight 91, Sleep 125, Run 155, Heart 154, Drinks 205, Social 282, Learning 184, Gym 165, Mood and energy 199 px, 8 px apart.
- **Tile.** A 2 px top line in the area accent, the area tint mixed at 62 % with white (Body `#fef9f4`), no left edge, no colour square, square top corners, 8 px radius below. Title 13 px in grey, value 14 px in weight 500, one detail line at 12 px.
- **One row from 1800 px**, the regular grid of three columns from 768 to 1799 px, two columns below 768 px. Text is never cut: it wraps.
- **At 390 px** the order is Weight, Sleep / Run, Heart / Drinks, Learning / Social / Gym, Mood and energy, as in the drawing. The order is changed in the markup, so the keyboard follows what is seen. Tiles have 12 px of side padding there, so that "Mood 4/5 · Energy 2/5" fits on one line as drawn.
- **Empty states.** "Not logged" and "No Garmin data" keep the hatch and lose the coloured line, as in the close-up. "No outing", "No workout" and "No alcohol" are plain values.
- **Opening.** The whole tile is one control with a 2 px focus ring around it (measured: `solid 2px rgb(20, 20, 20)`, 2 px away). Weight, Drinks, Social, Learning, Gym and Mood and energy open their section of the entry panel; Sleep, Run or Activity and Heart open `/areas/sleep`, `/areas/activity` and `/areas/heart`.
- The calendar line beside "Day" is unchanged.

**Tile content, as shown with the demo data:**

| Tile | Value | Detail |
| --- | --- | --- |
| Weight | 101 kg | |
| Sleep | 6 h 11 min | 01:30 to 07:51 |
| Run | 10 km · 5:26 /km | 09:00 to 09:54 |
| Heart | 52 to 176 bpm | lowest and highest |
| Drinks | 1 beer · 33 cl | Water 2.25 L · coffee 2 cups |
| Social | Housewarming at Julie and Sacha's | 21:15 to 00:45 · with Julie, Sacha |
| Learning | 2 episodes in English | 30 pages |
| Gym | Core and legs | 19:15 · 9 sets · 20 min |
| Mood and energy | Mood 4/5 · Energy 2/5 | |

The cases the drawing does not show follow the rules you approved: "2 runs" with the first start and the last end; "2 beers · 1 wine · 78.5 cl"; "No alcohol" with water or coffee only; "2 outings" with the first start, the last end and everyone once; "2 workouts" with the first start, every set and the whole duration; "Workout" without a routine; the pages as the value without an episode; "Resting 58 bpm" without a lowest and a highest rate.

**Values and the API.** Every value was already available: bed and wake times and the lowest and highest heart rate in `GET /api/garmin/days`, the start and the duration of a run in `GET /api/garmin/activities`, the routine, the start, the sets and the duration in `GET /api/gym/days/:date`, episodes and pages in `GET /api/learning/days/:date`. Only the end of a run is derived, in the browser: its start plus its duration, rounded to the minute.

### Above "Day": comparison with the screenshot taken before

`today-before-1920.png` was taken on the unchanged code at 21:00, before any source file was written.

| Check | Result |
| --- | --- |
| Elements above "Day", before | 468 |
| Same position, size and text after | all but the ones below |
| Page containers that hold the Day section | shorter: the document went from 1262 to 1080 px |
| New | the "Edit last drink" link (1536, 307, 77.5 × 16 px) and its paragraph |
| Changed text | the Social description, "Outings" to "People seen" (50.8 to 79.8 px wide) |
| Changed by the clock | the digits of the timer |
| Top of the "Day" section | 894 px before and after |

Pixel comparison of the 894 rows above "Day", made after Part A and before the link and the new description existed: identical outside the timer digits when the new page is captured in a 1000 px tall window, where it scrolls as the old page did. At 1080 px the new page no longer scrolls, and Edge then draws the text of the animated rows with a different antialiasing: 6,827 pixels of 1,644,352 differ, on glyph edges only, with no element moved.

### Drinks: last drink time (Part B)

- **Heading.** The entry panel reads "Alcohol · Last drink at 20:39"; the time is the editable field. It shows as soon as the day holds an alcoholic drink, and reads "--:--" when no time is recorded.
- **One time per day.** The field shows the latest instant among beer, wine and spirits. An edit moves that instant in the type that holds it. With no recorded time, the typed time goes to the first alcoholic type that holds a drink. Times stay stored per type; the API is unchanged for this.
- **Tile heights.** The time no longer sits in a tile. Measured: Beer and Wine, on one row, 110 px each; Spirits, alone on the next row, 102 px. A tile is 8 px taller when it holds a drink, because of its quantity line, as Water against Soda: that was already so.
- **"Edit last drink"** sits under the timer on Today and on Drinks, and only when a drink exists. It opens the entry panel on the log day of the latest alcoholic drink, with the time field in edit mode, focused, its text selected.
- **The day comes from the API.** `GET /api/alcohol-free-stretch` gained `lastDrinkDay`, the log day that holds the latest drink: a drink at 02:30 on Friday belongs to Thursday's log.
- **From Drinks** the link goes to Today in that state, as agreed. The request travels as navigation state and is cleared once read, so a reload does not open the panel again.

Live, on `lifeos_test`:

| Step | Result |
| --- | --- |
| "Edit last drink" on Today | panel on "Sun 15 Nov", field focused, "08:30" selected |
| Typing 2039, Enter | heading "Alcohol · Last drink at 20:39"; stored `beer: ["2026-11-15T19:39:00.000Z"]`; the stretch restarts from it with `lastDrinkDay` 2026-11-15 |
| "Edit last drink" on Drinks | lands on `/`, same panel, field focused with "20:39", navigation state empty afterwards |
| Drinks page layout | timer card still 172 to 305 px; rows still 172 / 450, 462 / 740, 752 / 1030 |

**Tests that changed because of ADR-0026**, as asked:

| File | Change |
| --- | --- |
| `daily-entry/drink-times.test.ts` | the cases of `moveLatestDrink` and `lastDrinkTime`, which worked per type, are replaced by cases of `lastDrinkOfDay`, `moveLastDrinkOfDay` and `holdsAlcohol`; `forgetLatestDrink` is unchanged and now checked through the day-level reading |
| `daily-entry/last-drink.test.tsx` | the field is named "Last drink at" instead of "Beer, last drink at"; "keeps a time per type" became "is one time per day"; four cases added (heading, edit across types, removal of the latest, first type that holds a drink) |
| `today/alcohol-free.test.tsx` | one existing case uses the new field name |

No API test of ADR-0019 changed its expectation, except that the stretch answers now carry `lastDrinkDay`.

### Vocabulary pages (Part C)

| Item | Result |
| --- | --- |
| Row padding | 12 px above and below; a plain row is 57 px tall, a row with a note on two lines 100 px (measured on The Office, season 3: 8 rows of 57 px, 1 of 100 px) |
| "Collapse all" | collapses every episode and leaves each season as it was. Live: seasons closed, closed, open stay so; after "Expand all" the three seasons stay open with no episode expanded |
| "Mark watched again" | accessible name and tooltip of the control of an episode already watched; an unwatched episode keeps "Mark watched" |
| "+ Word" on the book page | in the header, beside the search; opens the add panel for the book, which has the page field; the word is then listed at its page |

### Outings and people (Part D)

- **People field.** A name is stored when it is complete: at a typed comma (the names before it), at Enter, at Tab, when the field loses focus, or when a suggestion is accepted. The draft keeps the typed text and the completed names apart; only the completed names are sent, counted in the card summary and shown in the row.
- **A stored name being retyped stays stored** until one of those moments.
- Live, on today's outing ("Julie, Sacha"):

| Typed | Stored |
| --- | --- |
| ", Él", then "o", then "die", with pauses of 2.5 s | Julie, Sacha each time; no person "Él" or "Élo" exists |
| "," | Julie, Sacha, Elodie (the spelling already known) |
| " Ro" | unchanged |
| leaving the field | Julie, Sacha, Elodie, Ro |

- **Social pillar.** Its description reads "People seen"; its criterion is still "Outings".
- **05:00 rule.** One domain module, `domain/calendar/log-day-time`. A start from 00:00 to 04:59 on a log day is on the next calendar date; from 05:00 it stays. It is used for the calendar items of outings and workouts, for the latest outing end of a day (the fallback instant of a drink without a time), and for the order of the workouts of a day and the last workout of a routine. Storage, the log day, the score, the people seen and the weekly sessions are unchanged.
- Live: "Night walk by the river", 01:00 to 02:30, saved on the log day Friday 13 November, is answered by the calendar on 2026-11-14 from 01:00 to 02:30 and drawn in the "Sat 14" column.

### Gym (Part E)

Choosing a routine fills the panel and stores nothing; the footer reads "Not saved yet". The first edit saves, or "Done". The close button, Escape and the backdrop store nothing. "Log" on a routine card follows the same rule, so the typical session is still "Log", then "Done".

Live: with "Home routine" chosen and 2.5 s of waiting, the day still held 1 workout; closed with the close button, 1; chosen again and closed with Escape, 1; chosen again and "Done", 2 (the new one with 9 sets). I removed that workout afterwards.

### Documentation (Part F)

- `docs/design/visual-reference.md`: a section "Day row" with `explorations/03-today-simplified/direction-b-detail.png` as the target, and the two sentences of the Today section that described the day cards.
- `docs/ideas.md`: a "Later" heading with the ten lines.
- `docs/architecture.md`: the last drink day and the heading field, a section "Starts before 05:00", a section "Today: the day row", the people field and the gym panel.
- `README.md`: one sentence on the 05:00 rule and one on the workout panel.
- `docs/decisions/ADR-0026-day-last-drink-and-early-starts.md`: recorded with the headings of ADR-0019 and the wording of your block. ADR-0019 and ADR-0024 are untouched.

### Screenshots

In `docs/reports/0025-day-tiles-and-fixes/`, taken with headless Edge 157 on `lifeos_test` on Sunday 15 November 2026.

| File | Content |
| --- | --- |
| `today-before-1920.png` | Today at 1920 × 1080 on the unchanged code, 21:00 |
| `today-1920.png` | Today at 1920 × 1080: one row of nine tiles, no scrolling |
| `today-1366.png` | Today at 1366 px, full height: three columns, three rows |
| `today-390.png` | Today at 390 px, full height: two columns, Social across both |
| `entry-alcohol-heading.png` | The entry panel after "Edit last drink": "Alcohol · Last drink at 20:39" |
| `vocabulary-page-1920.png` | The Office vocabulary page with 12 px rows |
| `calendar-outing-after-midnight.png` | Week of 9 November: the outing of Friday's log at 01:00, drawn on Saturday 14 |
| `vocabulary-book-add-word-1920.png` | Extra: the book vocabulary page with the add panel opened by "+ Word" |

For them I changed `lifeos_test` through my own API: a time for today's beer (08:30, then 20:39 through the page), and the outing of Friday. The database was seeded again at the end.

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (20:58) | End (21:58) |
| ------------------------- | ------------- | ----------- |
| calendar                  | 1             | 1           |
| calendar_event            | 1             | 1           |
| day_log                   | 262           | 262         |
| drink_serving             | 10            | 10          |
| drink_time                | 10            | 10          |
| garmin_activity           | 8             | 8           |
| garmin_daily_summary      | 210           | 210         |
| garmin_sleep              | 200           | 200         |
| garmin_sync               | 22            | 22          |
| goals                     | 1             | 1           |
| gym_exercise              | 6             | 6           |
| gym_routine               | 0             | 0           |
| gym_routine_exercise      | 0             | 0           |
| gym_set                   | 3             | 3           |
| gym_workout               | 1             | 1           |
| learning_book             | 1             | 1           |
| learning_cover            | 1             | 1           |
| learning_episode          | 202           | 202         |
| learning_reading_progress | 0             | 0           |
| learning_sense            | 3             | 3           |
| learning_series           | 1             | 1           |
| learning_sighting         | 3             | 3           |
| learning_viewing          | 1             | 1           |
| learning_word             | 3             | 3           |
| learning_word_audio       | 2             | 2           |
| outing                    | 1             | 1           |
| outing_person             | 0             | 0           |
| person                    | 0             | 0           |
| \_prisma_migrations       | 11            | 11          |

The last migration of `lifeos` is `20261115190000_gym` at both times.

### Acceptance criteria

- [x] 1. Above "Day", Today is unchanged apart from the link and the description the spec asks for; the day row is one row of nine tiles at 1920 px; the document is 1080 px tall at 1920 × 1080.
- [x] 2. From 768 to 1799 px the nine tiles fill three rows of three; at 390 px the row follows the mobile drawing, with Social across both columns.
- [x] 3. The last drink time sits on the "Alcohol" heading and is one per day; "Edit last drink" opens the panel on the right day with the field focused, from Today and from Drinks.
- [x] 4. Vocabulary rows, "Collapse all", "Mark watched again" and "+ Word" on the book page work as described.
- [x] 5. A partly typed name is never stored; an outing at 01:00 on a log day shows on the next calendar date; choosing a routine alone stores no workout. Each was tested and run live.
- [x] 6. Tests cover every part (table below).
- [x] 7. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 8. The seven screenshots are in `docs/reports/0025-day-tiles-and-fixes/`, plus one extra.
- [x] ADR-0026 has the headings of ADR-0019 and the wording of the block of the plan approval.
- [x] No comment in the 87 code files written or changed (scanned), no Git command, no new dependency (no manifest and no lock file changed), no migration, no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

### Tests added or changed

| Part | Subject | Where |
| --- | --- | --- |
| A | Tile content for every case, what each tile opens, the order on a phone | `web/features/today/day-view.test.ts`, `garmin-today.test.ts` |
| A | The three arrangements by width and their styles | `web/features/today/day-tiles-layout.test.ts` (replaces `day-cards-layout.test.ts`) |
| A | The tile: content, empty state, control, top line, tint, focus ring, text never cut | `web/ui/DayTile/DayTile.test.tsx` |
| A | Today rendered: nine tiles in one list, the area pages, the widths | `web/features/today/TodayPage.test.tsx`, `gym/gym-entry.test.tsx`, `learning/learning-entry.test.tsx`, `app/routes.test.tsx` |
| A | Colour mix, tile tints at 62 %, contrast on the tints, tile sizes | `web/style/tokens.test.ts` |
| A, D | Minutes of a log day | `web/data/calendar/log-day.test.ts` |
| B | One time per day, edit across types, first type with a drink | `web/features/daily-entry/drink-times.test.ts`, `last-drink.test.tsx` |
| B | The link on Today, the day, the focus, strict mode, the layout of the link | `web/features/today/alcohol-free.test.tsx` |
| B | The link on Drinks, the navigation to Today, the request | `web/features/areas/area-pages.test.tsx`, `app/routes.test.tsx`, `app/last-drink-edit.test.ts` |
| B | The time field starting in edit mode | `web/ui/sheet.test.tsx` |
| B | `lastDrinkDay`: domain, route, contract | `api/domain/day/drink-instants.spec.ts`, `api/interface/drinks/alcohol-free-stretch.controller.spec.ts`, `contracts/drinks/alcohol-free-stretch.spec.ts` |
| C | Collapse, closed season, padding, "+ Word" with the page, "Mark watched again" | `web/features/learning/series-vocabulary-view.test.ts`, `learning-vocabulary-pages.test.tsx`, `learning-series.test.tsx` |
| D | Completed names in the field, in the draft and in the panel | `web/ui/NamesField/NamesField.test.tsx`, `daily-entry/outing-draft.test.ts`, `EntryPanel.test.tsx`, `day-draft.test.ts` |
| D | "People seen" | `web/features/today/hero.test.ts`, `TodayPage.test.tsx` |
| D | The 05:00 rule at 00:00, 04:59 and 05:00, and its three uses | `api/domain/calendar/log-day-time.spec.ts`, `calendars/occurrences.spec.ts`, `day/outing.spec.ts`, `day/drink-instants.spec.ts`, `gym/workout.spec.ts` |
| D | The calendar route, the stretch route and the repository order | `api/interface/calendars/calendar.controller.spec.ts`, `alcohol-free-stretch.controller.spec.ts`, `prisma-gym-repository.integration.spec.ts` (two cases) |
| E | Routine chosen then closed three ways, first edit, one save at "Done" | `web/features/gym/gym-page.test.tsx`, `gym-entry.test.tsx` |

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`; `npm run build -w @lifeos/contracts` and `-w @lifeos/api` after their changes.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`; `npx eslint` and `npx prettier --write` from the repository root.
- Figures: `npm run figures -w @lifeos/web`, once (Deviations 2).
- Stopping your API, at your request: `taskkill /PID 28212 /T /F`.
- Database: `psql` inside the `lifeos-postgres-1` container, every read of `lifeos` with `default_transaction_read_only` on.
- Seeding: `npm run db:seed -- lifeos_test`, at the start and at the end (369 days, 2 routines, 39 workouts).
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and empty service keys;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge 157 (`C:\Program Files (x86)\Microsoft\EdgeCore\157.0.4341.46\msedge.exe`) with its own temporary profile, extensions and sync off, on DevTools port 9345.
- Port 4000 was checked before each build and each seeding: free every time after 20:58.
- At the end:
  - `lifeos_test` holds eleven migrations and the demo data, seeded after the integration tests;
  - my processes are stopped; nothing listens on 4100, 5174 or 9345;
  - nothing listens on port 4000: your API stays stopped until you start it;
  - your web server on 5173 (22672) and your terminal (11384) are running;
  - Docker Desktop and the database containers are running.

## Changes

### Documents

- `docs/specs/0025-day-tiles-and-fixes.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0026-day-last-drink-and-early-starts.md`.
- `docs/design/visual-reference.md`, `docs/ideas.md`, `docs/architecture.md`, `README.md`.
- `docs/reports/0025-day-tiles-and-fixes.md` and `docs/reports/0025-day-tiles-and-fixes/` (eight images).
- `docs/reports/0025-progress.md`: created, maintained, deleted.

### Contracts

- `drinks/alcohol-free-stretch.ts` and its spec: `lastDrinkDay` on the counting answer.

### API

- **Domain:** new `calendar/log-day-time.ts` with its spec; changed `calendars/outing-occurrences.ts`, `calendars/workout-occurrences.ts`, `day/outing.ts` (`outingEndMinuteOfLogDay`), `day/drink-instants.ts` (`lastDrinkDay`), `gym/workout.ts` (`oldestFirst`, order by the minute of the log day), and the specs `calendars/occurrences.spec.ts`, `day/outing.spec.ts`, `day/drink-instants.spec.ts`, `gym/workout.spec.ts`.
- **Application:** `drinks/get-alcohol-free-stretch.ts` (`AlcoholFreeStretchView`).
- **Infrastructure:** `database/prisma-gym-repository.ts` (orders with the domain rule) and its integration spec.
- **Interface:** `drinks/alcohol-free-stretch-response.ts`; the specs `drinks/alcohol-free-stretch.controller.spec.ts` and `calendars/calendar.controller.spec.ts`.

### Web

- **Style:** new `color/mix.ts`; changed `themes/light.ts` (`color.tile`, `TILE_TINT_SHARE`), `tokens/theme.ts`, `tokens/scale.ts` (tile line, tile sizes, the 1800 px breakpoint), `format/quantities.ts` (`formatTimeSpan`, `formatHeartRateRange`), `index.ts`, `tokens.test.ts`.
- **UI:** new `DayTile` (component, styles, test) and `AppShell/use-media-query.ts`; changed `TimeField/TimeField.tsx` (`startsEditing`), `NamesField/NamesField.tsx` and `names-entry.ts` (completed names) with their test, `index.ts`, `sheet.test.tsx`.
- **Data:** `calendar/log-day.ts` (`minuteOfDay`, `minuteOfLogDay`, `timeOfMinute`) with a new test; `index.ts`.
- **Features:**
  - `today/`: new `day-tiles.ts` (replaces `day-cards.ts`, deleted), `use-day-row-arrangement.ts`, `day-tiles-layout.test.ts` (replaces `day-cards-layout.test.ts`, deleted); changed `TodayPage.tsx`, `AlcoholFreeTimer.tsx`, `hero.ts`, `today.module.css` and six test files;
  - `daily-entry/`: `DrinksSection.tsx`, `drink-times.ts`, `EntryPanel.tsx`, `OutingsSection.tsx`, `outing-draft.ts`, `entry-panel.module.css` and five test files;
  - `areas/`: `DrinksPage.tsx`, `AreaPage.tsx`, `area-pages.test.tsx`;
  - `learning/`: `BookVocabularyPage.tsx`, `SeriesPanel.tsx`, `series-vocabulary-view.ts`, `library-view.ts` (`learningDayParts`), `place-vocabulary.module.css` and four test files;
  - `gym/`: `use-workout-entry.ts`, `WorkoutPanel.tsx`, two test files;
  - `style-guide/`: `CardSection.tsx` (day tile samples, "People seen"), `ColorSection.tsx` (tile tints).
- **App:** new `last-drink-edit.ts` with its test; changed `TodayRoute.tsx`, `AreaRoute.tsx`, `routes.test.tsx`.
- **Test helpers:** `test/fake-api.ts`, `test/render-today.tsx`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, ADR-0026, `lifeos_test` seeded, screenshot before, progress file |
| 1 | Contracts and API: `lastDrinkDay`, the 05:00 rule |
| 2 | Tokens, `DayTile`, the day row of Today, comparison above "Day" |
| 3 | Last drink time on the heading, "Edit last drink" |
| 4 | Vocabulary pages |
| 5 | People field, "People seen" |
| 6 | Gym panel |
| 7 | Documents, live run, screenshots, full checks, `lifeos` counts, report |

## Deviations

1. **Fault corrected after the live run: the field opened at rest under the development server.** React mounts everything twice there; the simulated unmount of the panel gave the focus back to the link, and losing the focus ended the edit. The edit mode of `TimeField` now starts from an effect, and a test renders Today in strict mode. The first version passed the unit tests, which did not use strict mode; the live run is what showed it.
2. **I altered a generated file by mistake and restored it.** One formatting run started from `apps/web` did not see the root ignore list and rewrote `style/figures/gym-figures.css`. The figures test failed at the next run; `npm run figures -w @lifeos/web` restored the file and the test passes. Formatting ran from the repository root afterwards.
3. **Three differences above "Day"**, against "everything above Day stays exactly as it is": the link of Part B 3, the description of Part D 2, and the timer digits. The spec asks for the first two.
4. **The link takes no room.** It is pulled into the bottom padding of the timer block with negative margins, so the milestone, the records and everything below keep their place. It ends 4 px above the hairline. On the Drinks page it reaches 4 px into the padding of the card, whose size is unchanged.
5. **The Weight tile is titled "Weight" when nothing is logged too.** The card read "Body" in that state.
6. **A hatched tile has no coloured line**, as in the close-up of the drawing.
7. **Text wraps, so a tile can grow.** With a very long outing description the row is taller than 94 px at 1800 px and above, and the page can then exceed 1080 px. With the demo data nothing wraps at 1920 px.
8. **Tiles have 12 px of side padding below 768 px** and 14 px above; the drawing says "12 to 14 px".
9. **The end of a run is its start plus its timed duration**, so pauses are not counted.
10. **`EntryCard` is no longer used by a page.** It stays in the ui layer, its tests and the style guide.
11. **"Edit last drink" from Drinks uses navigation state**, not an address parameter; nothing shows in the address bar.
12. **`lastDrinkDay` when two drinks share the latest instant** (two fallback instants still ahead): the later log day.
13. **The alcoholic tiles are not all the same height on every day**: a tile that holds a drink is 8 px taller because of its quantity line, which this task did not touch. The time line, which was the cause named in the spec, is gone.
14. **Enter and Tab in the people field now complete the names.** They are still passed on: Enter does nothing else and Tab moves the focus.
15. **Escape in the people field closes the panel when no suggestion is open, as before**, and the unfinished name is dropped.
16. **Leaving the field stores what is typed, finished or not**, as the spec says: "Ro" was stored in the live run when I clicked elsewhere.
17. **Texts about an outing after midnight are unchanged.** The entry panel, the Social tile and the Social page show the times as typed on the log day; nothing says "next day" for a start after midnight. Only the calendar and the time computations moved.
18. **The API orders the workouts of a day in the domain**, no longer in SQL, so that a start at 01:00 comes after 23:00.
19. **"Log" on a routine card no longer saves either**, since it fills the panel in the same way. The guided mode is unchanged.
20. **`vocabulary-page-1920.png` is the series page.** The book page is the extra screenshot.
21. **The style guide gained** a group of day tiles and the group of tile tints.
22. **Not verified live:**
    - Enter, Tab and an accepted suggestion in the people field (covered by tests; the comma and the blur were run live);
    - a click on the Sleep, Run and Heart tiles (covered by the route test);
    - the backdrop as a way to close the workout panel (covered by a test; the close button and Escape were run live);
    - saving a word with its page from the book page: the panel was opened live, the save is covered by a test, and I sent no request to the dictionary services;
    - "Mark watched again" in the page (covered by a test);
    - the Month and Day views of the calendar with an outing after midnight;
    - a real phone, and any browser but Edge.

## Proposals for later specs

- Remove `EntryCard` from the ui layer and the style guide.
- Say "next day" beside an outing or a workout that starts after midnight, in the entry panel and on the Social page.
- A recorded time for today's alcoholic drinks in the demo data, so that the timer and the heading of a freshly seeded database show a time.
- A fixed number of lines per tile, or a limit to the description shown, if long outing names turn out to push the page past one screen.
- `lastAlcoholicDrink` and `beerSinceNewYear` are still unused in the drink statistics (carried over from Report 0021).
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api` (carried over).
- Split the bundle: it is 957 kB.

## Open questions

1. "Edit last drink" ends 4 px above the hairline under the timer, so that nothing moves. Do you keep that, or do you prefer the link on the "Alcohol-free for" line, at the right?
2. The Weight tile reads "Weight · Not logged" on an empty day. Do you prefer "Body", as the card said?
3. A very long outing description wraps and makes the row taller. Keep that, or limit the tile to its three lines?
