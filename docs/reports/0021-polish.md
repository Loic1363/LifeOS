# Report 0021 — Body, Drinks and calendar polish, vocabulary follow-ups

## Status

Complete. The seven acceptance criteria are met. Five things to read first:

- **`lifeos` still lacks the vocabulary migration.** The spec says it was applied; `lifeos` holds eight migrations and no `learning_word` table, on 14 November and again today. Run `npm run db:migrate` before `npm run dev:api`. This task adds no migration.
- **The task ran in two sessions.** The first, on Saturday 14 November, stopped during Phase 7 without updating the progress file. Today I rebuilt its state from the files on disk: the documents, the tuned chart height and eight screenshots were already there. I measured everything again and took the eight screenshots again, so every figure below is from today.
- **I started Docker Desktop.** It was not running, so the database was down. I started it and ran `npm run db:up`; it and the two database containers are still running.
- **Nothing was listening on port 4000 or 5173** at any check today, so nothing of yours was stopped. Your API and your web server are not running.
- **The Drinks page does not fit one screen entirely, as agreed.** The three charts and the six cards end at 1030 px of 1080; Water and Coffee follow under "Last 30 days", and the page is 1324 px tall.

`lifeos` was not modified: same row counts and the same eight migrations on 14 November at 23:03 and today at 12:50 and 13:01.

`docs/reports/0021-progress.md` is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Sunday 15 November 2026 between 13:00 and 13:01, after the last change; the integration tests ran last.

| Command                    | Result                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run build`            | passes                                                       |
| `npm run lint`             | passes, no error and no warning                              |
| `npm run format:check`     | passes                                                       |
| `npm run test`             | contracts 13 files / 188 tests, api 91 / 1531, web 68 / 1495 |
| `npm run test:integration` | 10 files / 137 tests                                         |

| Moment                          | contracts | api       | web       | integration |
| ------------------------------- | --------- | --------- | --------- | ----------- |
| Start of the task (Report 0020) | 13 / 184  | 89 / 1494 | 67 / 1459 | 10 / 135    |
| After Phases 1 and 2            | 13 / 188  | 91 / 1531 | not run   | 10 / 137    |
| After Phases 3 and 4            | 13 / 188  | 91 / 1531 | 67 / 1476 | not run     |
| After Phases 5 and 6            | 13 / 188  | 91 / 1531 | 68 / 1495 | not run     |
| Resuming, 15 November           | 13 / 188  | 91 / 1531 | 68 / 1495 | not run     |
| End                             | 13 / 188  | 91 / 1531 | 68 / 1495 | 10 / 137    |

The production script is 848.49 kB (255.92 kB gzipped) and the stylesheet 122.46 kB.

### Body (Part A)

Measured at 1920 × 1080 with headless Edge on `lifeos_test`:

| Element | Top | Bottom |
| --- | --- | --- |
| Header ("Body 101 kg −0.2 kg since Sat 14 Nov") | 88 | 120 |
| Chart card, 264 to 1888 px wide | 144 | 938 |
| Status strip | 950 | 1040 |
| Document | 0 | 1080 |

- The chart opens on "All". After choosing "30D" and reloading, "All" is selected again.
- The chart takes the full content width. From 1600 px wide its plot is 716 px tall (`chartMetricsPx.heightXl`, tuned from 700 by measurement); below, it keeps 320 px. The document is exactly 1080 px tall: no scrolling.
- The status strip is one sheet under the chart: Status, Current pace, Needed pace, Projected arrival, Remaining, Corridor today, divided by hairlines. One row at 1920 and 1366 px, three columns at 900 px, two by two at 390 px.
- The header delta is plain text with `DeltaText`; the page holds no badge.

### Drinks (Part B)

Measured at 1920 × 1080; the chart column runs from 264 to 1338.7 px, the card column from 1350.7 to 1888 px.

| Row | Chart | Chart top / bottom | Cards top / bottom | Cards |
| --- | --- | --- | --- | --- |
| 1 | Alcoholic drinks per week | 172 / 450 | 172 / 450 | Alcohol-free timer (172 to 305), Alcohol this month (317 to 450) |
| 2 | Alcohol-free days per week | 462 / 740 | 462 / 740 | Alcohol-free days this month (462 to 595), Impact on weight (607 to 740) |
| 3 | Alcohol energy per week | 752 / 1030 | 752 / 1030 | Alcohol energy this month (752 to 885), Sugary drinks this month (897 to 1030) |

- The headings "Last 12 weeks" and "This month" share one line, 144 to 160 px. The "Sugary drinks" heading is gone.
- The three charts have the same size (plot 200 px). The rows end at 1030 px; the "Last 30 days" heading starts at 1054 px and the document is 1324 px tall.
- At 1366 px the rows also line up (164 / 448, 460 / 738, 750 / 1028).
- The timer is the component of Today in its compact size, and counts: "4 h 27 min 43 s", then "4 h 27 min 45 s" two seconds later.
- "Alcohol this month" shows its change as text: "−1 drink · −9.1 %". The page holds no badge and none of the sentences "would have saved", "Beer since", "Since the last drink".
- At 390 px each chart is followed by its two cards; the document is 390 px wide.

**Impact on weight.** Computed in `domain/day/alcohol-weight-impact`, with the 7700 kcal per kilogram of ADR-0011. For the demo data on 15 November the API answers `{"monthKg":0.2,"withoutAlcohol":{"actualChangeKg":-0.8,"withoutAlcoholChangeKg":-1},"nextMonth":{"kg":0.4,"days":31}}` and the card reads:

- "Alcohol this month: 0.2 kg"
- "Without it: −1.0 kg instead of −0.8 kg"
- "At this pace: +0.4 kg next month", the number in red (`rgb(180, 35, 24)`); it is the only coloured number of the card.

Rules, each covered by a domain test (18 tests):

| Rule | Test |
| --- | --- |
| Month figure to one decimal, month so far only, alcohol only | 4 tests, including the first day of a month and a month with no alcohol |
| Weight change from the first weigh-in of the month, or the last one before it, to the latest | 3 tests |
| The weigh-in before the month counts at 30 days before the first of the month, not at 31 | 1 test |
| The line is absent with a single weigh-in, or none in the month | 1 test |
| January reaches into December | 1 test |
| Both figures are rounded before the subtraction | 1 test |
| Projection: daily energy of the last 28 days times the days of next month, divided by the logged days | 2 tests |
| Absent with fewer than 7 logged days; window of exactly 28 days | 2 tests |
| Zero without alcohol; month lengths across years and leap years | 2 tests |
| The days read for the impact start 30 days before the first of the month | 1 test |

### Calendar: holidays (Part C)

On `lifeos_test`, with an event "Armistice ceremony" created through the API on Wednesday 11 November 2026, 10:30 to 12:00:

| Check | Result |
| --- | --- |
| Week, Work week, Day | the column "Wed 11 Nov" has the background `rgb(242, 242, 242)` over its 24 hours; no other column is shaded |
| Events of that day | "Yoga" and "Armistice ceremony" drawn over the shade with their own tint `rgb(243, 241, 255)`, inside the column |
| Free hours | no hatch in the holiday column; the hatch stays in the other columns |
| All-day bar | "Armistice Day" still shown |
| Month | the cells of 1 November (All Saints' Day) and 11 November are tinted; the others are not |
| Belgian holidays switched off on the only calendar | no shaded column in the Week view, no tinted cell in the Month view; switched on again afterwards |

The tint is the new token `color.calendar.holiday` (`#f2f2f2`, `--color-calendar-holiday`). The shade is decided in the browser from the occurrences the API already returns, so it follows the source switches of ADR-0020 without any API change.

### Vocabulary follow-ups (Part D)

1. **Last meaning.** Removing the last meaning of a word removes the word. In the page, "Remove meaning" on "merger" asked `Remove this meaning and the word "merger"?`; after "Remove" the panel closed, the word answered 404 and the list went from 26 to 25 words.
2. **Sighting edit.** `PUT /api/learning/vocabulary/sightings/:id` takes the day, the line, the context note and the page. In the page, "Edit" on the sighting of "numb" in Project Hail Mary changed page 48 to 52, the day to 9 November, the line and the context note; the place did not change, and the day cannot be later than today.
3. **Book search.** A result with no cover, no page count and no language is listed after the others; the order of the catalog is kept inside each group (`bareResultsLast`, 5 domain tests, plus the controller test). Not exercised against Open Library today: see Deviation 7.
4. **Recorded decisions.** Senses with a French translation stay first; a dictionary sense whose French is rewritten while adding stays "Dictionary". No change.

### Other pages

Shared components changed: `KpiCard` (text delta option), `DeltaText` (small size), `StretchTimer` and `AlcoholFreeTimer` (compact size), the chart sizes (new `xl`). Measured at 1920 × 1080 after the change:

| Page | Result |
| --- | --- |
| Today | timer in its regular size, 48 px figures; no badge |
| Sleep, Heart, Activity, Social | document 1080 px tall; charts at 320 and 200 px as before |

I compared sizes and the absence of badges, not the images pixel by pixel. I saw no visible effect on these pages.

### Screenshots

In `docs/reports/0021-polish/`, taken with headless Edge 157 on `lifeos_test` on Sunday 15 November 2026 around 12:58. They replace the eight images of 14 November, which showed the same layout with the data of that day.

| File | Content |
| --- | --- |
| `body-1920.png` | Body at 1920 × 1080: "All", full-width chart, status strip |
| `body-390.png` | Body at 390 px, full height, strip two by two |
| `drinks-1920.png` | Drinks at 1920 × 1080: three rows of a chart and two cards |
| `drinks-alignment.png` | The same with the top and bottom edges of each row marked and measured |
| `drinks-390.png` | Drinks at 390 px, full height, cards after their chart |
| `calendar-holiday-week-1920.png` | Week of 9 November: Wednesday 11 shaded, two events over it |
| `calendar-holiday-month-1920.png` | November 2026: 1 and 11 November tinted |
| `sighting-edit.png` | Word panel of "numb" with the sighting being edited |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | 14 Nov, 23:03 | 15 Nov, 12:50 | 15 Nov, 13:01 |
| ------------------------- | ------------- | ------------- | ------------- |
| day_log                   | 261           | 261           | 261           |
| drink_serving             | 7             | 7             | 7             |
| drink_time                | 6             | 6             | 6             |
| goals                     | 1             | 1             | 1             |
| garmin_daily_summary      | 209           | 209           | 209           |
| garmin_sleep              | 199           | 199           | 199           |
| garmin_activity           | 8             | 8             | 8             |
| garmin_sync               | 17            | 17            | 17            |
| calendar                  | 1             | 1             | 1             |
| calendar_event            | 1             | 1             | 1             |
| learning_series           | 1             | 1             | 1             |
| learning_episode          | 202           | 202           | 202           |
| learning_viewing          | 1             | 1             | 1             |
| learning_book             | 1             | 1             | 1             |
| learning_reading_progress | 0             | 0             | 0             |
| learning_cover            | 1             | 1             | 1             |
| \_prisma_migrations       | 8             | 8             | 8             |

`lifeos` has no `learning_word` table.

### Acceptance criteria

- [x] 1. Body opens on "All" after a reload; the chart is full width; the status strip sits under it; the header has no badge; the document is 1080 px tall at 1920 × 1080.
- [x] 2. Drinks: each pair of cards has the top and bottom edges of its chart (172 / 450, 462 / 740, 752 / 1030); the timer, "Impact on weight" and the four other cards show as in Part B; no badge and no explanatory sentence remain; the "Sugary drinks" heading is gone.
- [x] 3. Impact on weight: 18 domain tests cover the month figure, the "without it" line with and without two weigh-ins, the 30-day limit, the projection with and without enough logged days, month boundaries and a month with no alcohol.
- [x] 4. Calendar: Armistice Day shades Wednesday 11 November 2026 in the Week view with an event drawn over it; the shade disappears with Belgian holidays switched off; the month cell is tinted.
- [x] 5. Vocabulary: last-meaning removal, sighting edit and book result order are tested; the first two were also run in the page.
- [x] 6. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 7. The eight screenshots are in `docs/reports/0021-polish/`.
- [x] No comment in the hand-written code (scanned), no Git command, no new dependency (no manifest and no lock file changed), no migration, no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`; `npm run build -w @lifeos/contracts` after the contract change.
- Database: Docker Desktop started, then `npm run db:up`; `psql` inside the `lifeos-postgres-1` container, every read of `lifeos` with `default_transaction_read_only` on.
- Seeding: `npm run db:seed -- lifeos_test` (369 days, 16 calendar events, The Office with 72 episodes, 4 books, 26 words).
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0`;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge with its own temporary profile, extensions and sync off, on DevTools port 9341.
- Changes made to `lifeos_test` through the API for the screenshots: a weight plan (106.3 kg on 28 July 2026 to 85 kg on 1 August 2027), 08:30 recorded for today's beer, the event "Armistice ceremony", Belgian holidays switched off and on again, the sighting of "numb" edited, the word "merger" removed. The integration tests then emptied the database.
- Port 4000 was checked before each build and before the seeding: free every time.
- At the end:
  - `lifeos_test` holds nine migrations and the empty default calendar; the integration tests ran last on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9341;
  - nothing listens on 4000 or 5173;
  - Docker Desktop and the database containers are running.

## Changes

### Documents

- `docs/specs/0021-polish.md`: the spec, verbatim, with the plan approval. It already held the approval when I resumed, so nothing was appended.
- `docs/architecture.md`: a section "Alcohol and body weight"; the last-meaning rule and `PUT /api/learning/vocabulary/sightings/:id` in the vocabulary routes; `book-search` and the edit of a sighting in the domain row.
- `README.md`: the two vocabulary route lines.
- `docs/reports/0021-polish.md` and `docs/reports/0021-polish/` (eight images).
- `docs/reports/0021-progress.md`: created, maintained, deleted.

### Contracts

- `drinks/drink-statistics.ts` and its spec: `weightImpact` (`monthKg`, `withoutAlcohol` or null, `nextMonth` or null).
- `learning/vocabulary.ts` and its spec: `sightingUpdateInputSchema`. `index.ts`.

### API

- **Domain:** `day/alcohol-weight-impact.ts` and its spec (new); `day/drink-statistics.ts` and its spec; `learning/vocabulary.ts` (`isLastSense`, `SightingEdit`, `validateSightingEdit`) and its spec; `learning/book-search.ts` and its spec (new).
- **Application:** `learning/manage-vocabulary.ts` (`removeSense` removes the word with its last sense, `updateSighting`), `learning/vocabulary-repository.ts`, `learning/manage-books.ts`.
- **Infrastructure:** `database/prisma-vocabulary-repository.ts` and its integration spec.
- **Interface:** `drinks/drink-statistics-response.ts`, `drinks/drink-statistics.controller.spec.ts`, `learning/vocabulary.controller.ts` and its spec, `learning/books.controller.spec.ts`, `validation/contract-pipes.ts`.
- **Tests:** `test/fake-learning-repositories.ts`.

### Web

- **Style:** `tokens/scale.ts` (`heightXl`), `tokens/theme.ts` and `themes/light.ts` (`color.calendar.holiday`), `format/quantities.ts` and its test (`formatWeightImpact`, `formatWeightImpactChange`), `index.ts`, `tokens.test.ts`.
- **UI:** `charts/chart-geometry.ts`, `charts/charts.module.css`, `EmptySurface`, `DeltaText`, `KpiCard`, `StretchTimer`, `index.ts`, `cards.test.tsx`, `sheet.test.tsx`; `calendar/calendar-types.ts`, `TimeGrid.tsx`, `MonthGrid.tsx`, `calendar.module.css`, `calendar.test.tsx`.
- **Data:** `endpoints/vocabulary-endpoints.ts`, `queries/vocabulary-queries.ts`.
- **Features:**
  - `areas/`: `BodyPage.tsx`, `PlanStatusStrip.tsx` (replaces `PlanStatusCard.tsx`, deleted), `body-view.ts`, `DrinksPage.tsx`, `ImpactOnWeightCard.tsx` (new), `drinks-view.ts` and its test, `AreaPage.tsx`, `areas.module.css`, `area-pages.test.tsx`;
  - `today/AlcoholFreeTimer.tsx`, `today/today.module.css`;
  - `calendar/calendar-grid-model.ts`, `calendar-models.test.ts`, `calendar-page.test.tsx`;
  - `learning/WordPanel.tsx`, `sighting-edit.ts` and its test (new), `add-word.ts`, `vocabulary-view.ts` and its test, `vocabulary.module.css`, `learning-vocabulary.test.tsx`;
  - `style-guide/CardSection.tsx`, `style-guide/SheetSection.tsx`: samples of the text delta card, the status strip, the compact timer and the small `DeltaText`.
- **App and test helpers:** `app/routes.test.tsx`, `test/fake-api.ts`, `test/fake-vocabulary-api.ts`.

### Phases

| Phase | Content | Session |
| --- | --- | --- |
| 0 | Spec with the plan approval, `lifeos` counts, progress file | 14 November |
| 1 | Contracts and API domain | 14 November |
| 2 | API use cases and routes | 14 November |
| 3 | Body page | 14 November |
| 4 | Drinks page | 14 November |
| 5 | Calendar holiday shade | 14 November |
| 6 | Vocabulary in the web application | 14 November |
| 7 | Architecture and README, chart height tuned to 716, first screenshots | 14 November, not recorded in the progress file |
| 7 | State rebuilt from disk, build and tests compared, measurements, screenshots again, full checks, `lifeos` counts, report | 15 November |

The clock times the first session wrote in the progress file (Phase 6 at 23:45) do not match the file dates on disk: the progress file was last written at 23:26, the last screenshot at 23:31 and the last source file (`style/tokens.test.ts`) at 23:32. I relied on the file dates.

## Deviations

1. **"This month" at 390 px.** The heading of the card column comes after the first chart, in front of the first pair of cards, and appears once. The cards of rows 2 and 3 follow their chart without a heading.
2. **Body strip between the two widths of the spec.** Three columns below 1280 px, so two rows of three at 900 px. The spec only describes one strip and the 390 px layout.
3. **Body chart height below 1600 px.** The chart keeps 320 px there. At 1366 × 768 the page is exactly 768 px tall.
4. **The shade is computed in the browser.** A day is a holiday when an occurrence of kind `holiday` covers it. No API or contract change was needed for Part C.
5. **The status of the demo data is "On track", not "Catching up".** For the screenshots I set a weight plan in `lifeos_test` through the API, so that the strip shows its six figures. The status wording and its rules are unchanged.
6. **The timer of the screenshots needed a recorded time.** The demo data logs a beer today without a time and an evening out ending at 00:45. By ADR-0019 the fallback instant of that beer is the end of the evening, which is still ahead, so the timer showed "0 h 00 min" and started again at each load. I recorded 08:30 for that beer in `lifeos_test` before the screenshots. The timer rules are untouched.
7. **Not verified live:** the order of the book search results against Open Library (no request was sent to it today; the rule is covered by the domain and controller tests), and the Day and Work week views as images (measured, not captured).
8. **The first session's deviations are not recorded anywhere but in the progress file.** What it listed there is under Changes. If it made a choice it did not write down, I can only see it in the code, and I found none that contradicts the spec or the plan approval.

## Proposals for later specs

- Remove `lastAlcoholicDrink` and `beerSinceNewYear` from the drink statistics: the page no longer reads them (plan answer 7).
- Give today's alcoholic drinks of the demo data a recorded time, so that the timer of a freshly seeded database counts.
- Capture the Day and Work week views in the screenshots of a later calendar task.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api` (carried over from Report 0020).

## Open questions

1. Was the vocabulary migration meant to be applied to `lifeos` already? It is not there; `npm run db:migrate` applies it.
2. At 390 px, do you want "This month" where it is (after the first chart), or no heading at all in front of the cards?
