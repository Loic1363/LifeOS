# Report 0026 — Chart insight sentences on area pages

## Status

Complete. The six acceptance criteria are met. Six things to read first:

- **Your API is stopped.** `npm run dev:api` was listening on port 4000 when the task started. At your request I ended that process tree only, at 17:44 (root of the tree 31576, API process 21848). Your terminal (24048) and your web server on 5173 (10860) were left alone; the web server is still running and already serves the new pages. Run `npm run dev:api` to start the API again. No migration is needed.
- **Every chart has its sentence and its marker.** The 14 charts of Body, Sleep, Activity, Heart, Drinks and Gym each show one sentence on their title line and one marker, with the demo data. Social and Learning are untouched, as you decided.
- **Nothing grew.** At 1920 × 1080 every chart frame, section, card and page has the position and the height it had before: 0 difference over the eight area pages.
- **One wording differs from the plan, after the live run.** Outside the 5 % band the plan said "56 last night, below your 30-night average (60)". At 1366 px that form was cut by an ellipsis in the Water and Coffee headers. It now reads "56 last night, 30-night average 60". See Deviations 1 and Open questions 1.
- **The Social tile keeps 94 px** with a 114-character outing and eight people, at 1920, 1366 and 390 px.
- **`lifeos` was not modified:** the same row counts and the same eleven migrations at 17:44 and at 18:32.

`docs/reports/0026-progress.md` was updated after each phase, except after Phase 1, where I wrote it at the end of Phase 2; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Monday 16 November 2026 between 18:28 and 18:35. The integration tests ran at 18:31 and the test database was seeded again after them. I then added one spec file (`chart-metrics.spec.ts`) and ran the build, the lint, the format check and the api tests again at 18:35; the figures below are the last ones. Port 4000 was free.

| Command                    | Result                                                        |
| -------------------------- | ------------------------------------------------------------- |
| `npm run build`            | passes                                                        |
| `npm run lint`             | passes, no error and no warning                               |
| `npm run format:check`     | passes                                                        |
| `npm run test`             | contracts 17 files / 247 tests, api 128 / 2031, web 89 / 1974 |
| `npm run test:integration` | 14 files / 198 tests                                          |

| Moment                          | contracts | api        | web       | integration |
| ------------------------------- | --------- | ---------- | --------- | ----------- |
| Start of the task (Report 0025) | 16 / 235  | 109 / 1839 | 87 / 1940 | 14 / 198    |
| After Phase 1                   | 17 / 247  | insights only, 14 / 156 | not run | not run |
| After Phase 2                   | 17 / 247  | 127 / 2021 | not run   | not run     |
| After Phase 3                   | not run   | not run    | charts and tokens, 175 tests | not run |
| After Phase 4                   | 17 / 247  | not run    | 89 / 1966 | not run     |
| After Phase 5                   | not run   | not run    | 89 / 1974 | not run     |
| End                             | 17 / 247  | 128 / 2031 | 89 / 1974 | 14 / 198    |

The production script is 962.12 kB (282.93 kB gzipped) and the stylesheet 193.22 kB.

### Rules (Part A, ADR-0027)

One domain folder, `apps/api/src/domain/insights`; every threshold is in `insight-thresholds.ts`.

| Priority | Rule | Threshold | Sentence |
| --- | --- | --- | --- |
| 1 | Record: the latest value is the best or the lowest of its last N values; N counts back to the last value at least as good or as low | N ≥ 7 nights, days or weigh-ins; N ≥ 4 weeks | "79 last night, your best in 15 nights" |
| 2 | Streak: the latest values are all strictly on one side of the average of the last 30 values | ≥ 3 | "5 nights above your average in a row" |
| 3 | Week, daily charts only: an ISO week, as the mean of its days with a value, is the best or the lowest of N weeks | N ≥ 4; a week needs 4 values | "Your best week in 6 weeks" |
| 4 | Average: within 5 % of the average of the last 30 values, or not | none | "In line with your 30-night average (60)" or "56 last night, 30-night average 60" |

- **Counting.** N counts values. A period without a value is skipped: it neither counts nor breaks a record or a streak. An equal earlier value stops the count.
- **Fewer than 7 values:** no sentence.
- **History.** One year back, 365 days or nights and 52 weeks, whatever the chart shows. With the demo data the Sleep score reads "your lowest in 37 nights" on a chart of 30 nights.
- **Week rule.** The current week is the subject once it holds 4 values, otherwise the last complete week.
- **Tie rule.** Facts are ranked by priority, then by the larger N, then by the more recent period, then the good fact first. With one value per period a good and a bad fact cannot both hold for one series under rule 1 or 2. A tie can happen in two places: between the two series of the stage chart (total duration and deep sleep), and between a period in progress and the last finished one (today's steps already the highest in 10 days, yesterday's the lowest in 40: yesterday wins).
- **Period in progress.** Today (steps, water, coffee, highest Body Battery) and the current week (every weekly total) only give a fact that more data cannot undo: a high. A running day above the average extends a streak above it and ends a streak below it. The average and the week rules read finished periods only. Today's average stress is left out.
- **Wording.** "best" only for a good high; every other record uses the direction word of its metric ("lowest", "highest", "most", "fewest", "longest", "shortest", "least"); never "worst". A period is "last night", "today", "yesterday", "this week", "last week", then "on 12 Nov" or "in week 45". A spec writes every sentence of every metric, rule, direction and date with the largest values: 1,790 sentences, none above 60 characters, each with exactly one figure.

**Polarity of the 14 charts**

| Page | Chart | Period, as shown | Polarity | While in progress |
| --- | --- | --- | --- | --- |
| Body | Weight | weigh-in | toward the target of the plan, or of the goals; neutral without one | complete |
| Sleep | Sleep score per night | night, 30 | higher | complete |
| Sleep | Sleep duration by stage | night, 30; total duration and deep sleep | higher; nights under 3 h or over 12 h skipped, the rest counted up to 9 h | complete |
| Activity | Running distance per week | week, 12 | higher | grows |
| Activity | Steps per day | day, 30 | higher | grows |
| Heart | Resting heart rate | day, 90 | lower | complete |
| Heart | Average stress per day | day, 30 | lower | today left out |
| Heart | Body Battery range per day | day, 30, highest value | higher | grows |
| Drinks | Alcoholic drinks per week | week, 12 | lower | grows |
| Drinks | Alcohol-free days per week | week, 12 | higher | grows |
| Drinks | Alcohol energy per week | week, 12 | lower | grows |
| Drinks | Water per day | day, 30 | higher | grows |
| Drinks | Coffee per day | day, 30 | neutral, ink only | grows |
| Gym | Weekly volume of the selected exercise | week, 12 | higher | grows |

- **Weight.** With a plan the streak is judged against the corridor of ADR-0011 on the day of each weigh-in: inside or ahead is "on plan", short of the slow curve is "behind plan"; a weigh-in before the plan starts breaks the streak. Without a plan the streak uses the average, like the other charts.
- **Missing or zero.** A Garmin value that is null is missing. A logged day without water or coffee is zero, an unlogged day is missing, a week with no logged day is missing. A week without a run or a set is zero, from the first week that has one.

### Delivery (Part B)

- **One route per page:** `GET /api/insights/:area?date=` for `body`, `sleep`, `activity`, `heart`, `drinks` and `gym`. Each chart answers with its sentence, its parts (the figure apart), its tone (`good`, `bad`, `neutral`), its rule and its period (a day, or an ISO week). Gym answers one entry per exercise done, with its identifier. `social`, `learning` and an unknown parameter are refused with a 400.
- **The browser computes no rule.** It asks the route for the log day and hands each sentence to its chart.
- **A failed insights request** leaves the charts without a sentence and shows no error.
- **Reloaded** when a day is saved, the goals are saved, a Garmin sync ends or a workout changes.

### Chart, series, sentence (acceptance criterion 2)

Live on `lifeos_test`, built API on port 4100, Vite on 5174, headless Edge 157, Monday 16 November 2026.

**With the demo data** (each chart also shows one marker on the period named):

| Chart | Sentence | Rule, tone | Marker |
| --- | --- | --- | --- |
| Weight | 101 kg today, your lowest in 244 weigh-ins | record, good | ring, 16 Nov |
| Sleep score per night | 63 last night, your lowest in 37 nights | record, bad | tick, 16 Nov |
| Sleep duration by stage | Deep sleep 1 h 6 min last night, your least in 26 nights | record, bad | tick, 16 Nov |
| Running distance per week | 6 weeks above your average in a row | streak, good | tick, week 46 |
| Steps per day | 22,969 steps yesterday, your best in 364 days | record, good | tick, 15 Nov |
| Resting heart rate | In line with your 30-day average (56 bpm) | average, neutral | ring, 16 Nov |
| Average stress per day | 41 yesterday, 30-day average 28 | average, neutral | tick, 15 Nov |
| Body Battery range per day | 73 yesterday, your lowest in 21 days | record, bad | tick, 15 Nov |
| Alcoholic drinks per week | 7 drinks last week, your most in 4 weeks | record, bad | tick, week 46 |
| Alcohol-free days per week | 4 days last week, your fewest in 4 weeks | record, bad | tick, week 46 |
| Alcohol energy per week | 1,213 kcal last week, your highest in 4 weeks | record, bad | tick, week 46 |
| Water per day | 2.25 L yesterday, 30-day average 1.86 L | average, neutral | tick, 15 Nov |
| Coffee per day | 2 cups yesterday, 30-day average 2.2 cups | average, neutral | tick, 15 Nov |
| Weekly volume of Elevated push-up | 88 reps last week, your best in 12 weeks | record, good | tick, week 46 |

The five other exercises answer too: Push-up "24 reps last week, 12-week average 37 reps", Bodyweight squat "135 reps last week, your best in 12 weeks", Dumbbell biceps curl "600 kg last week, 12-week average 923 kg", Plank "5 min 55 s last week, your best in 12 weeks", Crunch "30 reps last week, 12-week average 55 reps". The steps, the stress, the Body Battery, the water and the coffee sentences are about yesterday and the weekly ones about last week, because today and week 47 are in progress.

**Series built to trigger each rule**, written into `lifeos_test` and read back through the page route:

| Chart | Series | Sentence |
| --- | --- | --- |
| Sleep score | 1 Nov at 85, then 14 nights between 61 and 74, last night 79 | 79 last night, your best in 15 nights (record, good) |
| Sleep score | the same with the nights of 5 and 9 Nov without a score | 79 last night, your best in 13 nights (missing nights skipped) |
| Sleep score | demo data | 63 last night, your lowest in 37 nights (record, bad) |
| Sleep score | 11 Nov at 70, then 86, 85, 86, 85, 84 | 5 nights above your average in a row (streak) |
| Sleep score | 9 to 13 Nov at 95, 14 and 15 Nov at 70, last night 85 | Your best week in 52 weeks (week; marker on Sun 15 Nov) |
| Sleep score | 10 to 16 Nov at 79, 83, 79, 83, 79, 83, 80 | In line with your 30-night average (81) (average) |
| Sleep score | 10 to 16 Nov at 79, 83, 79, 83, 74, 83, 75 | 75 last night, 30-night average 81 (average, outside the band) |
| Sleep score | every score before 11 Nov removed, six left | no sentence (fewer than seven values) |
| Weight | today 101.5 kg, plan from today | Your lowest week in 39 weeks (week, good) |
| Weight | today 101.5 kg, plan 104.5 kg on 11 Oct to 80 kg | 18 weigh-ins on plan in a row (streak, good) |
| Weight | today 101.5 kg, plan 100 kg on 11 Oct to 80 kg | 21 weigh-ins behind plan in a row (streak, bad) |
| Weight | 101 kg today, no plan and no target | 101 kg today, your lowest in 244 weigh-ins, in ink (neutral) |
| Weight | 101 kg today, target 110 kg | the same sentence, its number in red (bad) |

The scores, the goals and today's weight were put back afterwards, and the database was seeded again at the end.

### Display (Part C)

- **Sentence.** In the chart caption, on the title line, aligned right, before the legend or the period switch when there is one. Muted colour at 13 px; only its figure is in ink, or in the positive green or the negative red. It carries its text as a tooltip.
- **Marker.** A short ink tick above the bar (6 px tall, 3 px above the bar, inside the 12 px top inset that already existed), or an ink ring of 7 px around the point. It is found by the period of the answer; nothing is drawn when that period is not on the chart. A week fact on a daily chart marks the last day of that week that has a value.
- **Tokens.** Three chart sizes, `insightTick`, `insightTickGap`, `insightRing`; the colours are the existing marker, text and delta tokens.
- **Phone.** Under the narrow layout the sentence sits under the title.

**Heights at 1920 × 1080, before and after** (headless Edge 157, `lifeos_test`; "before" measured at 17:46 on the unchanged code):

| Page | Document, before / after | Chart frames, top / bottom, before and after |
| --- | --- | --- |
| Body | 1080 / 1080 | Weight 144 / 938 |
| Sleep | 1080 / 1080 | score 346 / 744, stages 756 / 1034 |
| Activity | 1080 / 1080 | running 172 / 570, steps 610 / 888 |
| Heart | 1080 / 1080 | resting 172 / 570, stress 622 / 900, Body Battery 622 / 900 |
| Drinks | 1324 / 1324 | 172 / 450, 462 / 740, 752 / 1030, water and coffee 1082 / 1292 |
| Social | 2013 / 2013 | no chart |
| Learning | 1080 / 1080 | no chart |
| Gym | 1080 / 1080 | volume 586 / 864 |

Every chart caption is 32 px tall before and after. Compared element by element: 14 chart frames and 24 sections and cards, 0 difference. At 1366 px the eight documents also keep their height: 768, 1050, 904, 916, 1314, 1997, 768, 880.

**Headers at 1920 and 1366 px.** With the demo data every sentence is on the title line and none is cut. I also put the longest sentence each chart can produce into its header:

| Chart | Longest sentence, characters | Free space left of it at 1366 px |
| --- | --- | --- |
| Weight | 50 | 497 px |
| Sleep score per night | 35 | 696 px |
| Sleep duration by stage | 59 | 335 px |
| Running distance per week | 45 | 224 px |
| Steps per day | 53 | 258 px |
| Resting heart rate | 43 | 668 px |
| Average stress per day | 39 | 118 px |
| Body Battery range per day | 39 | 88 px |
| Alcoholic drinks per week | 49 | 127 px |
| Alcohol-free days per week | 43 | 144 px |
| Alcohol energy per week | 51 | 117 px |
| Water per day | 41 | 83 px |
| Coffee per day | 44 | 62 px |
| Weekly volume (Elevated push-up) | 51 | 120 px |

Nothing is cut and nothing wraps at either width; the caption stays 32 px. At 390 px the caption is 48 to 92 px tall with the sentence under the title.

### Social tile (Part D)

- The outing text keeps to two lines: the description on one, the times and the people on the other, each cut with an ellipsis.
- The whole text is the tooltip of the tile and the name of its control: "Log outings: Housewarming… · 21:15 to 00:45 · with Julie, Sacha". Without an outing the tile and its name are unchanged.
- In the one-row layout the Social tile is at most 308 px wide (280 px of text and its two insets, the new token `dayTileTextMax`), so a long description cannot squeeze the eight other tiles.
- Live, with an outing of 114 characters and eight people (the API refuses more than 120 characters):

| Width | Tiles | Result |
| --- | --- | --- |
| 1920 × 1080 | one row | every tile 94 px, tops at 930, document 1080 px, Social 308 px wide |
| 1366 | three columns of 357 px | every tile 94 px |
| 390 | two columns, Social 358 px across both | every tile 94 px |

### Documentation

- `docs/decisions/ADR-0027-chart-insight-sentences.md`: the headings of ADR-0019, the text of the spec with the wording change of your approval.
- `docs/architecture.md`: a section "Chart insights"; the tile and the Social tile in "Today: the day row".
- `README.md`: a section "Chart insights" with the route.
- `docs/design/visual-reference.md`: the sentence and the marker under "Charts and numbers"; the Social tile as the exception to "Text is never cut".
- `docs/ideas.md`: the two lines under "Later".

### Screenshots

In `docs/reports/0026-chart-insights/`, taken with headless Edge 157 on `lifeos_test` between 18:24 and 18:28.

| File | Content |
| --- | --- |
| `sleep-1920.png` | Sleep at 1920 × 1080, demo data |
| `body-1920.png` | Body, the sentence beside the period switch, the ring on today's weigh-in |
| `activity-1920.png` | Activity: a streak over weeks, a record of yesterday |
| `heart-1920.png` | Heart: a ring on the line, ticks on the two bar charts |
| `drinks-1920.png` | Drinks at 1920 × 1080: the three weekly charts |
| `gym-1920.png` | Gym: the weekly volume of the selected exercise |
| `sleep-390.png` | Sleep at 390 px, full height, the sentence under the title |
| `insight-detail.png` | The header of the Sleep score chart and its tick, at 2× |
| `sleep-record-1920.png` | Extra: the built series "79 last night, your best in 15 nights" |
| `sleep-week-1920.png` | Extra: the built series "Your best week in 52 weeks", tick on Sunday |
| `today-social-long-1920.png` | Extra: Today with the long outing, one row of 94 px |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (17:44) | End (18:32) |
| ------------------------- | ------------- | ----------- |
| calendar                  | 1             | 1           |
| calendar_event            | 1             | 1           |
| day_log                   | 263           | 263         |
| drink_serving             | 12            | 12          |
| drink_time                | 11            | 11          |
| garmin_activity           | 8             | 8           |
| garmin_daily_summary      | 211           | 211         |
| garmin_sleep              | 201           | 201         |
| garmin_sync               | 24            | 24          |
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

- [x] 1. Domain tests cover each rule, its thresholds (6 and 7 nights, 3 and 4 weeks, a streak of 2 and 3), the priority, the tie rule, each polarity including the weight with and without a plan and a target, missing periods, fewer than seven values and the wording length.
- [x] 2. The 14 charts show a sentence and a marker with the demo data; a series built for each rule shows the expected sentence (tables above).
- [x] 3. No area page grows at 1920 × 1080 (0 difference); no header wraps or is cut at 1920 and 1366 px, with the demo data and with the longest sentence of each chart.
- [x] 4. The Social day tile keeps its 94 px with a long outing description.
- [x] 5. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 6. The eight screenshots are in `docs/reports/0026-chart-insights/`, plus three extras.
- [x] ADR-0027 has the headings of ADR-0019 and the wording of your approval.
- [x] No comment in the 92 code files written or changed (scanned), no Git command, no new dependency (no manifest and no lock file changed), no migration, no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

### Tests added or changed

| Part | Subject | Where |
| --- | --- | --- |
| A | Record: span, 6 and 7 nights, 3 and 4 weeks, polarity, period in progress | `api/domain/insights/record-rule.spec.ts` |
| A | Streak: 2 and 3, last 30 values, polarity, period in progress, sides of the plan | `streak-rule.spec.ts` |
| A | Week: 3 and 4 weeks, a week of 3 values, current or last complete week, marker day | `week-rule.spec.ts` |
| A | Average: the 5 % band, the last 30 values, the last finished period | `average-rule.spec.ts` |
| A | Priority, tie rule, six and seven values, two series of one chart | `most-notable-fact.spec.ts` |
| A | Every sentence, its parts, "best" and the direction words, 60 characters, no judgement word | `insight-wording.spec.ts`, `insight-values.spec.ts`, `insight-when.spec.ts` |
| A | Period, polarity and growth of each chart; tones | `chart-metrics.spec.ts` |
| A | Series: missing values, sleep range and cap, zero and missing days and weeks, one year | `metric-series.spec.ts`, `garmin-series.spec.ts`, `drinks-series.spec.ts`, `gym-series.spec.ts` |
| A | Weight: toward the target, neutral, corridor sides | `weight-series.spec.ts` |
| A | The sentences of the task text, end to end | `chart-insight.spec.ts`, `area-charts.spec.ts` |
| B | Use case: log day, a given day, one year and no further, each area, the plan, gym per exercise | `api/application/insights/get-area-insights.spec.ts` |
| B | Route, refusals, contract agreement, contract | `api/interface/insights/insights.controller.spec.ts`, `insights-contracts-agreement.spec.ts`, `contracts/insights/insights.spec.ts` |
| B | Sentence handed to its chart; the six pages; a missing sentence; a failed request | `web/features/areas/insight-view.test.ts`, `area-insights.test.tsx`, `gym/gym-page.test.tsx` |
| C | Sentence in the caption, one figure, tone, tick, ring, period not on the chart; tokens; style guide | `web/ui/charts/charts.test.tsx`, `style/tokens.test.ts`, `app/routes.test.tsx` |
| D | Single lines, tooltip, name of the control, width cap, only the Social tile | `web/ui/DayTile/DayTile.test.tsx`, `features/today/day-view.test.ts`, `day-tiles-layout.test.ts`, `TodayPage.test.tsx` |

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`; `npm run build -w @lifeos/contracts` and `-w @lifeos/api` after their changes.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`; `npx eslint` and `npx prettier --write` from the repository root.
- Stopping your API, at your request: `taskkill /PID 31576 /T /F`.
- Database: `psql` inside the `lifeos-postgres-1` container. Every read of `lifeos` with `default_transaction_read_only` on. Writes on `lifeos_test` only: the sleep scores of the built series, through a backup table that I dropped afterwards.
- Seeding: `npm run db:seed -- lifeos_test`, at the start and at the end (370 days, 393 nights, 142 runs, 36 workouts).
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and empty service keys; rebuilt and restarted twice;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge 157 (`C:\Program Files (x86)\Microsoft\EdgeCore\157.0.4341.46\msedge.exe`) with its own temporary profile, extensions and sync off, on DevTools port 9346.
- Port 4000 was checked before each build and each seeding: free every time after 17:44.
- At the end:
  - `lifeos_test` holds eleven migrations and the demo data, seeded at 18:32 after the integration tests;
  - my processes are stopped; nothing listens on 4100, 5174 or 9346;
  - nothing listens on port 4000: your API stays stopped until you start it;
  - your web server on 5173 (10860) and your terminal (24048) are running;
  - Docker Desktop and the database containers are running.

## Changes

### Documents

- `docs/specs/0026-chart-insights.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0027-chart-insight-sentences.md`.
- `docs/architecture.md`, `README.md`, `docs/design/visual-reference.md`, `docs/ideas.md`.
- `docs/reports/0026-chart-insights.md` and `docs/reports/0026-chart-insights/` (eleven images).
- `docs/reports/0026-progress.md`: created, maintained, deleted.

### Contracts

- New `insights/insights.ts` with its spec: areas, charts, `INSIGHT_CHARTS_BY_AREA`, `CHART_WINDOWS`, the history read, the sentence length and the answer. `index.ts`.

### API

- **Domain, new `insights/`:** `insight-thresholds`, `series`, `metric`, `fact`, `record-rule`, `streak-rule`, `week-rule`, `average-rule`, `most-notable-fact`, `insight-values`, `insight-when`, `insight-wording`, `chart-metrics`, `metric-series`, `garmin-series`, `drinks-series`, `gym-series`, `weight-series`, `chart-insight`, `insight-charts`, `area-charts` (21 modules, 16 specs).
- **Application:** new `insights/get-area-insights.ts` with its spec.
- **Interface:** new `insights/insights.controller.ts`, `insights-response.ts`, `insights.module.ts`, `insights.controller.spec.ts`, `insights-contracts-agreement.spec.ts`; changed `app.module.ts`, `validation/contract-pipes.ts`.
- **Test helpers:** new `test/insight-series.ts`.

### Web

- **Style:** `tokens/scale.ts` (`insightTick`, `insightTickGap`, `insightRing`, `dayTileTextMax`), `tokens.test.ts`.
- **UI:** `charts/ChartFrame.tsx` (`insight`), `BarChart.tsx` (`insight`, `markedKey`), `LineChart.tsx` (`insight`, `markedDate`), `charts.module.css`, `charts.test.tsx`; `DayTile/DayTile.tsx` (`lines`, `tooltip`), its styles and its test; `index.ts`.
- **Data:** new `endpoints/insights-endpoints.ts`, `queries/insights-queries.ts`; changed `query-keys.ts`, `saved-day.ts`, `saved-goals.ts`, `gym-queries.ts`, `garmin-queries.ts`, `index.ts`.
- **Features:**
  - `areas/`: new `insight-view.ts` with its test and `area-insights.test.tsx`; changed `BodyPage.tsx`, `SleepPage.tsx`, `ActivityPage.tsx`, `HeartPage.tsx`, `DrinksPage.tsx`, and `sleep-view.ts`, `activity-view.ts`, `heart-view.ts`, `drinks-view.ts`, whose windows now come from `CHART_WINDOWS`;
  - `gym/GymPage.tsx` and `gym-page.test.tsx`;
  - `today/day-tiles.ts`, `TodayPage.tsx`, `today.module.css` and three test files;
  - `style-guide/ChartSection.tsx`: a group with a bar chart and a line chart carrying a sentence and a marker.
- **App and test helpers:** `app/routes.test.tsx`, `test/fake-api.ts`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, ADR-0027, `lifeos_test` seeded, heights before, progress file |
| 1 | Contracts and the domain rules |
| 2 | Series per area, use case, route |
| 3 | Tokens, the sentence in the caption, the tick and the ring |
| 4 | Data layer and the six pages; live run; wording corrected for 1366 px |
| 5 | Social tile |
| 6 | Documents, built series, screenshots, full checks, `lifeos` counts, report |

## Deviations

1. **Wording outside the 5 % band.** The plan said "56 last night, below your 30-night average (60)". Live at 1366 px, "2.25 L yesterday, above your 30-day average (1.86 L)" and the Coffee sentence were cut by the ellipsis in their half-width charts. The sentence is now "56 last night, 30-night average 60": one form for every unit, 53 characters at most, both numbers kept, no "above" or "below". The in-line sentence is unchanged.
2. **Deep sleep.** It takes part in the record, the streak and the week rules only; the comparison with the average is always about the total duration. It is named in front of its value: "Deep sleep 1 h 42 min last night, your best in 12 nights".
3. **"best" replaces "longest" and "most" for a good high**, by the wording rule you confirmed: "9 h 10 min last night, your best in 9 nights". "longest" and "most" only appear for a neutral or a lower-is-better metric.
4. **A week sentence uses "best", "highest" or "lowest"** whatever the metric: "Your lowest week in 4 weeks".
5. **The average names the values it holds:** "12-week average" for the gym in the demo data, "16-night average" with 16 nights, "30-night" from 30 values on.
6. **Averages are rounded** like values, except a weight to 0.1 kg and a gym load to 1 kg ("12-week average 923 kg").
7. **A streak is strict:** any value above the average counts, however little. A single high night lifts the average, and 14 ordinary nights then read "14 nights below your average in a row". See Proposals.
8. **The weight reads the weigh-ins of the last 365 days**, like every chart, not the whole history that "All" shows.
9. **A weigh-in before the plan starts breaks the streak against the plan.** The demo plan starts today, so the demo cannot show that streak; I showed it with a plan starting on 11 October.
10. **Gym.** A sentence exists for each exercise that ever had a set; the page shows the one of the selected exercise. Its history is 52 weeks, of which the chart shows 12.
11. **`CHART_WINDOWS` is read by the pages only.** The API reads one year and does not need the windows; `gymVolumeWeeks` is the existing `GYM_VOLUME_WEEKS`.
12. **Between 768 and 1366 px the header never wraps either.** If a sentence does not fit there, it is cut with an ellipsis and stays whole in its tooltip; a title longer than the whole header is cut last. I measured 1920 and 1366 px only.
13. **The figure of the sentence is in weight 500**, as the figure of the plain-text deltas already is.
14. **The sentence has a tooltip with its own text**, which the spec does not ask.
15. **The route takes the day as `date`** and answers for the log day without it; the pages always send it.
16. **Social tile.** "Two lines of outing text" is read as one line for the description and one for the times and people. The tooltip is on the tile. The name of the control changes only when the day has an outing. The 308 px cap applies in the one-row layout only.
17. **`docs/ideas.md` still lists "Chart insight sentences on area pages (next task)"** under "Later": I added the two lines you asked for and removed nothing.
18. **The style guide gained** one group of two charts with a sentence and a marker.
19. **Extra screenshots** (three), and writes on `lifeos_test` for the built series; the database was seeded again at the end.
20. **The progress file was not updated at the end of Phase 1.** I wrote both entries at the end of Phase 2.
21. **Not verified live:**
    - the reload of the sentences after a save, a goal change, a workout or a Garmin sync (the keys are invalidated; no test asserts the new request);
    - a marker left out because its period is not on the chart (covered by tests; every demo sentence is about a visible period);
    - the ring on the weight chart with the 30D, 90D and 1Y periods (captured on "All" only);
    - a failed insights request in the page (covered by a test);
    - the tooltip of the sentence and of the Social tile on hover (the attributes were read, not hovered);
    - a real phone, and any browser but Edge.

## Proposals for later specs

- A margin for the streak (for example the 5 % band of the average rule), so that values barely off the average do not make a streak.
- Outings per week on Social, and episodes and pages per week on Learning, each with its sentence (added to `docs/ideas.md`).
- The same sentences on Today, in notifications or as achievements, from the same module.
- A recorded note beside a sentence about deep sleep that the tick marks the whole night, or its own marker on the deep segment.
- Remove the done line "Chart insight sentences on area pages (next task)" from `docs/ideas.md`.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api` (carried over).
- Split the bundle: it is 962 kB.

## Open questions

1. Outside the band the sentence reads "56 last night, 30-night average 60". Do you keep that, or do you prefer "below your 30-night average (60)" on the full-width charts and the short form only where the room is missing?
2. A streak counts any value above or below the average, however little. Keep it strict, or add a margin?
3. On the stage chart a sentence about deep sleep names "Deep sleep" and marks the night. Is that clear enough, or should deep sleep stay out of that chart's sentence?
4. Do I remove the line "Chart insight sentences on area pages (next task)" from `docs/ideas.md`?
