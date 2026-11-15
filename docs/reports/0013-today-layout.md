# Report 0013 — Today page after the target layout

## Status

Complete. Every acceptance criterion is met, with two things to read first:

- **The development database gained one row I did not write.** `garmin_sync` went from 3 to 4 rows during the task. The fourth row is a scheduled sync started at 17:37:23 (local time) by the project lead's own API on port 3000. None of my processes ever connected to `lifeos` for writing. See Deviations 4.
- **The machine was restarted at 19:34, in the middle of the task.** After the restart Docker Desktop was not running, so the database containers were down, and the project lead's servers on ports 3000 and 5173 were gone. I started Docker Desktop and the containers with `npm run db:up`. Windows had also reserved the TCP range 2945–3744, so my API could not bind port 3100 and ran on port 4100. See Deviations 2 and 3.

The plan was approved with five answers, all applied. The work ran in seven phases (0 to 6). `docs/reports/0013-progress.md` was updated at the end of each phase; its content is folded into this report and the file is deleted.

The task resumed after a context reset. The progress file said "Phase 1 next", but Phase 1 had been started: the build and the tests were run first and showed it (Deviations 1).

## Results

### Checks

| Command                    | Result                                                   |
| -------------------------- | -------------------------------------------------------- |
| `npm run build`            | passes                                                   |
| `npm run lint`             | passes, no error and no warning                          |
| `npm run format:check`     | passes                                                   |
| `npm run test`             | contracts 7 files / 96 tests, api 53 / 803, web 42 / 831 |
| `npm run test:integration` | 6 files / 40 tests                                       |

| Moment                       | contracts | api                           | web                           | integration |
| ---------------------------- | --------- | ----------------------------- | ----------------------------- | ----------- |
| Start of the task (0012)     | 6 / 90    | 50 / 765                      | 40 / 752                      | 6 / 40      |
| On resuming after the reset  | 7 / 96    | 17 failed of 765, 2 files     | 17 failed of 752, 5 files     | not run     |
| After Phase 1                | 7 / 96    | 53 / 803                      | 40 / 752                      | not run     |
| After Phase 2                | 7 / 96    | 53 / 803                      | 40 / 774                      | not run     |
| After Phase 4                | 7 / 96    | 53 / 803                      | 42 / 830                      | not run     |
| End                          | 7 / 96    | 53 / 803                      | 42 / 831                      | 6 / 40      |

The production script is 678.51 kB (206.62 kB gzipped), the stylesheet 60.59 kB. The bundler still prints its notice about chunks over 500 kB.

### Layout (Part A)

Top to bottom, as in the target:

1. **Page header**: unchanged.
2. **Hero row**: a wide card and a narrow card, 3:1 at 1600 px and up.
   - **Weight journey** (where the evolution score stands). Left: the latest weight as the large figure, with its change since the previous weigh-in ("−0.4 kg since Thu 12 Nov"). Middle: three inline bars, each with its detail beside the label: Weight journey ("111.5 → 101 → 80 kg", 33.3 %), Running this week ("2 runs · 8.1 km left", 11.9 of 20 km), Alcohol this week ("10.1 units left", 3.9 of 14 units). Right: a compact line of every weight since the journey start, with a dashed marker dropping from the latest point and month ticks.
   - **Next milestone**: "Under 100 kg", its progress bar, "1 kg to go · about 2 weeks at your pace". Under a hairline, **Records**: "Longest run · 10 km — Sun 8 Nov", "Best sleep score in 30 nights · 88 — Thu 12 Nov", "Longest logging streak · 39 days".
   - Both cards always show the current state, whatever day is selected (approved answer 1).
3. **KPI row** of six cards: Weight ("−0.8 kg this week"), Sleep score, Steps, Resting heart rate, Alcohol this week, Streak ("5 days logged this week"). Mood and energy left the row and stay in the day cards.
4. **"This week" label row** with the compared span and "Edit goals", as before.
5. **Week row**, 2:1:
   - a recap card with four bars in two columns: Weight journey, Running this week, Alcohol this week ("10.1 units left · 11 alcohol-free days this month"), Drinks energy ("778 kcal · 0.1 kg", muted bar, "… · Water instead of beer this year: −6 kg");
   - a chart card "Running · 12 weeks": one bar per ISO week ending on the selected week, the weekly goal as limit line, the last week dark, and the note "17.5 km a week on average · goal reached in 4 of 12 weeks".
6. **"Day" label and the day cards**, seven in one row at 1600 px and up: Weight, Sleep, Activity or Run, Heart, Drinks, Social, Mood and energy.

The four-cell strip (Alcohol, Drinks energy, Weight change, Logged days) is removed from the page. Its information lives in the Alcohol and Drinks energy bars, the Weight KPI footer and the Streak KPI footer.

No figure is invented and nothing reads "coming soon". Each block says what is missing instead: "No weight logged", "Log two weights to see the journey", "No milestone or record yet", "No run in these 12 weeks", "Nothing on the same days last week". A page test checks a new installation.

### Data (Part D)

| Block | Source |
| --- | --- |
| Hero figure and line | `GET /api/weights` over the whole history, as the Body page reads it |
| Hero bars | `GET /api/weight-plan`, `GET /api/weeks/:week` and `GET /api/garmin/running-weeks` for the current week, `GET /api/goals` |
| Next milestone | `nextThreshold`, new on `GET /api/weight-plan` |
| Records | `GET /api/records`, new |
| Weight and Streak footers | `GET /api/weeks/:week?through=` (the change and the logged days from Monday to the selected day) |
| Alcohol-free days, beer of the year | `GET /api/drink-statistics/:date` |
| Running chart | `GET /api/garmin/running-weeks` over 12 weeks |

Two API computations were added, both in the domain layer with tests, without any schema change or migration:

- **Next threshold** (`apps/api/src/domain/weight/next-threshold.ts`). Thresholds go every 5 kg below 100 down to the target weight, then the target weight itself: for a target of 78 kg they are 100, 95, 90, 85, 80, 78. Without a target they are the fixed list 100 to 80. The answer is `null` once the target is reached (approved answer 5); both cases are tested in the domain, in the controller and on the page. The bar runs from the previous threshold, or from the journey start while above 100 kg. The estimate is the day the ADR-0013 trend line reaches the threshold; there is none without a trend, with a trend going the wrong way, when the trend line is already under the threshold, or when the day is not ahead of today.
- **Records** (`apps/api/src/domain/records/records.ts`): the longest run of the whole history (runs and trail runs only), the best sleep score of the 30 nights ending today, the longest streak of logged days. A tie goes to the most recent. A record without data is `null` and is omitted on the page.

The web app wording of the estimate: under 14 days "about 9 days", then "about 3 weeks", from 9 weeks "about 2 months", followed by "at your pace".

### Partial-day comparisons (Part B)

When the selected day is the current day, the Steps KPI no longer compares with complete days: its badge is neutral, has no arrow and reads "so far today", with no comparison text. A past day keeps "+12 % vs last week". Steps is the only cumulative Garmin value with a comparison on Today; sleep score and resting heart rate keep their comparisons. Tested in the view-model (3 tests) and on the page (2 tests, current day and past day).

### Responsiveness (Part C)

Measured in headless Edge with the demo data. Nothing overflows at any of the three sizes and the console stays empty.

| Viewport | Hero row | KPI row | Week row | Day cards | Page height |
| --- | --- | --- | --- | --- | --- |
| 1920 × 1080 | 1209 + 403 px, 243 px high | 6 × 261 px | 1075 + 537 px, 238 px high | 7 × 222 px in one row | 1080 px, no scrolling |
| 1440 × 900 | 765 + 383 px (2:1) | 2 rows of 3 × 379 px | 765 + 383 px | 5 + 2 | 1235 px |
| 390 × 844 | stacked, 358 px | 3 rows of 2 × 173 px | stacked, 358 px | 2 per row | 2385 px, document width 390 px |

Below 1280 px only the two-card rows stack; KPI cards and day cards keep wrapping (approved answer 2). The layout uses the existing breakpoints through the shell's `data-width` and `data-layout` attributes; no new breakpoint was added.

### Screenshots

In `docs/reports/0013-today-layout/`, taken on the test database seeded with the demo data:

- `today-1920.png` (1920 × 1080)
- `today-1440.png` (1440 × 900)
- `today-mobile.png` (390 px wide, full page)
- `today-vs-target.png`: the target on the left, the built page at 1920 × 1080 on the right

Remaining differences with the target:

1. **Sidebar and top bar** (not touched): no Learning, Nicotine, Evolution score, Milestones or Calendar entry; "Others" sits under the areas instead of the bottom; the top bar holds the Garmin sync control. The screenshot reads "Garmin not set up" because my API ran without a key.
2. **Header**: 9 px lower than in the target (existing shell padding). The date field shows the browser's format with a calendar glyph.
3. **Hero card**: Weight journey replaces the evolution score, with the substitutes the spec lists. The weight line goes down, so the dashed marker under the latest point is short. The card is 243 px high against 238.
4. **Milestone card**: "Records" replaces "Unlocked".
5. **KPI row**: Streak replaces English. Steps reads "so far today" where the target shows "+12 %" (Part B). Cards are 122 px high against 112 (existing KPI card).
6. **Week row**: the split is an exact 2:1 (1075 + 537 px) against about 1057 + 554 px. The chart card holds the running bars with a value axis, week labels and the goal line, instead of an axis-less weight line with an "Ahead of plan" badge. The row is 238 px high against 198: the chart frame reserves the height of a period switch in its title row.
7. **Drinks energy bar**: empty in the screenshot, because the demo data has no drink energy on Monday to Friday of last week; the target shows it partly filled.
8. **Goal label**: "Goal 20 km" sits at the right end of the limit line and overlaps a bar that passes the goal.
9. **Day cards**: seven instead of eight (no English, no Nicotine), Mood and energy last. They are 116 px high against 84, because the Drinks card keeps one line per drink.

### Style guide (Part E)

Added to the Cards section: the hero card (filled with its compact chart, and with nothing logged), the milestone card in three states (milestone and records, records only, neither), the records list, the new KPI footers and the "so far today" badge. Added to the Charts section: the progress bar inline and muted, the compact trend chart (filled and empty) and a small bar chart with a note. The style-literal guard passes, and every stylesheet uses only tokens.

New tokens: text style `hero` (44 px), chart metric `trendInset` (24 px), chart color `progressMuted`.

### Development database

Row counts of `lifeos`, read-only:

| Table | Before (17:33) | After the restart (20:01) | End (20:12) |
| --- | --- | --- | --- |
| day_log | 260 | 260 | 260 |
| drink_serving | 0 | 0 | 0 |
| goals | 1 | 1 | 1 |
| garmin_daily_summary | 208 | 208 | 208 |
| garmin_sleep | 198 | 198 | 198 |
| garmin_activity | 8 | 8 | 8 |
| garmin_sync | 3 | 4 | 4 |

The extra `garmin_sync` row is explained under Deviations 4.

### Acceptance criteria

- [x] Plan approved before implementation; the progress file was maintained after each phase and is deleted.
- [x] `npm run build`, `lint`, `format:check`, `test` and `test:integration` succeed; test counts above.
- [x] No invented value and no "coming soon" placeholder on the page.
- [x] Partial-day rule tested.
- [x] Screenshots stored next to the report, with demo data, and the remaining differences listed.
- [x] The development database was not modified by this task's processes; row counts reported, with one row added by the project lead's own API.
- [x] Style guide updated; the style-literal guard passes.
- [x] No comment in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code. The package manifests and the lock file are untouched.

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint` and `npx prettier --write`.
- After the restart: `docker desktop start`, then `npm run db:up`.
- Row counts: `psql` inside the `lifeos-postgres-1` container, with `default_transaction_read_only` on.
- Verification, with scripts kept outside the repository:
  - seeding `lifeos_test` with the built demo seeding, and emptying it at the end;
  - API: the built `dist/main.js` in `apps/api`, with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and an empty Garmin key, so no request could reach Garmin;
  - web: the Vite server on port 5174 with `--strictPort`, with `API_PORT=4100`;
  - headless Edge driven through its DevTools protocol on port 9333 for the measurements and the screenshots;
  - the side-by-side image composed from the two PNG files.
- At the end:
  - `lifeos_test` is empty: no day, goal, Garmin record or sync.
  - My processes are stopped; nothing listens on 3100, 4100, 5174 or 9333.
  - Nothing listens on 3000 or 5173. I did not stop those servers: they disappeared with the restart, and I did not start them again.
  - The database containers are running (`lifeos-postgres-1` healthy, `lifeos-adminer-1`).

## Changes

### Documents

- `docs/specs/0013-today-layout.md`: the spec, verbatim, with the plan approval.
- `docs/reports/0013-today-layout.md` and `docs/reports/0013-today-layout/` (four screenshots).
- `docs/reports/0013-progress.md`: created, maintained, deleted.

### Contracts

- `weight/weight.ts`: `nextThresholdSchema`, `nextThreshold` on the weight plan response, the three threshold constants.
- `records/records.ts` (new): `recordsResponseSchema`, `BEST_SLEEP_NIGHTS`.
- `index.ts`, and the specs of both.

### API

- Domain: `weight/next-threshold.ts`, `records/records.ts`, with specs.
- Application: `records/get-records.ts`; `weight/get-weight-plan.ts` gives the next threshold.
- Interface: `records/` (controller, module, response mapping, controller spec), `weight/weight-response.ts`, `app.module.ts`; `weight.controller.spec.ts`, `contracts-agreement.spec.ts` and `response-precision.spec.ts` extended.

### Web

- Style: text style `hero`, chart metric `trendInset`, chart color `progressMuted`, token tests.
- UI: `HeroCard`, `MilestoneCard`, `HighlightList` (the records list), `charts/TrendChart` with its model, `ProgressTrack`; `ProgressBar` gains `layout: "inline"` and `tone: "muted"`; `ChartFrame` and `BarChart` gain a `note` under the plot. Tests in `cards.test.tsx`, `charts.test.tsx`, `chart-models.test.ts`.
- Data: `fetchRecords`, `useRecords`, the `records` query key; the records are fetched again after a day is saved and after a Garmin sync.
- Today: `hero.ts` and `milestone.ts` (new, with tests); `day-kpis.ts` (three manual KPIs, week footers, no Mood · Energy card); `garmin-kpis.ts` (partial-day rule); `week-recap.ts` (four bars, running chart, no strip figures); `day-cards.ts` (order); `WeekRecap.tsx`, `TodayPage.tsx`, `today.module.css`; `TodayPage.test.tsx` (33 tests).
- Areas: `activity-view.ts` exports `runningWeekBar` and `runningLimit`, reused by Today.
- Style guide: `CardSection.tsx`, `ChartSection.tsx`, `routes.test.tsx`.
- Test helpers: `fake-api.ts` (records, next threshold), `weight-plan-fixtures.ts`, `render-today.tsx`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Spec saved, progress file, development database row counts |
| 1 | API: contracts, next threshold, records, `GET /api/records`, tests |
| 2 | Tokens and UI components, with tests |
| 3 | Web data layer and Today view-models, with tests |
| 4 | Today page assembly, responsive styles, strip removed, page tests |
| 5 | Style guide |
| 6 | Verification, live run, screenshots, row counts, report |

## Deviations

1. **Reconstructed progress.** After the context reset the progress file named Phase 1 as the next step, but the repository was ahead: the contracts were written, and `next-threshold.ts` existed without its test. `npm run build` failed in the web app (3 type errors) and 17 API tests and 17 web tests failed, all because `nextThreshold` was required by the contract and nothing provided it yet. Nothing else differed. I recorded that state in the progress file and completed Phase 1 from there, without redoing the contracts.
2. **Machine restart, Docker started by me.** The machine was restarted at 19:34. Docker Desktop was not running afterwards, so nothing listened on 5432. I started Docker Desktop and ran `npm run db:up`; the existing volume was reused and the data is intact (row counts above). The project lead's servers on ports 3000 and 5173 (processes 31692 and 12500) no longer existed after the restart; I did not stop them and did not start them again.
3. **Port 4100 instead of 3100.** After the restart Windows reserves the TCP range 2945–3744. My API failed on port 3100 with `EACCES`, so it ran on port 4100; the web server stayed on 5174. Port 3000 is inside the same reserved range: `npm run dev:api` may fail the same way until the reservation changes.
4. **One more row in `garmin_sync`.** The fourth row is a scheduled sync of 2026-11-10 to 2026-11-13, started at 17:37:23 local time, four minutes after my first count. It can only come from the project lead's API on port 3000, the only process holding the Garmin key against `lifeos`. That API starts a sync one minute after it starts, and I saved an API source file at 17:36:21, so its watch mode very probably restarted it because of my edit. I cannot prove the cause. The other tables kept their counts; the sync may have refreshed the Garmin rows of those four days.
5. **Current day of the partial-day rule.** As in the approved plan, the current day is the API default day. Between midnight and 05:00 the default day is still the previous calendar day, whose steps are complete but read "so far today". See Open questions 1.
6. **Longest run.** It is searched from 2000-01-01 to today through the existing `findActivities(from, to)`, so the repository interface did not change.
7. **Week footers.** "−0.8 kg this week" and "5 days logged this week" cover Monday to the selected day, like the label "Mon–Fri vs last week". The Weight footer is coloured by the weekly target, or by the target weight seen from the weight before the week. A weighed day without an earlier weight reads "No earlier weight". A day without a weight keeps the change of the week beside "Not logged".
8. **Wording where the plan left it open.**
   - Milestone: "Under 100 kg"; the last one reads "Target 80 kg".
   - Records: "Longest run · 10 km", "Best sleep score in 30 nights · 88", "Longest logging streak · 39 days". A record from another year shows its year.
   - Drinks energy: "vs same days last week" (approved answer 3); when last week had none, the bar is empty and reads "Nothing on the same days last week".
   - Chart note: "17.5 km a week on average · goal reached in 4 of 12 weeks", or "· No weekly goal set".
9. **Running chart.** It is the existing bar chart in its small size, with its value axis and week labels, plus the new note. It reads Garmin weeks whole, as the running bar already did. With no run in the 12 weeks it shows a hatched surface with a message instead of twelve empty bars.
10. **Components beyond the three named in Part E.** The layout also needed the compact trend chart, the bare progress track of the milestone, two progress bar variants and the chart note. All are in the style guide.
11. **Heading level.** The labels of the hero and milestone cards are level-3 headings, like every other card, so the page outline keeps "This week" and "Day" as its only level-2 headings.
12. **KPI strip.** `KpiStrip` is no longer used on Today. It stays in the UI layer and the style guide; removing a component was not asked.
13. **Style guide samples.** The Today KPI samples were replaced by the new footers. The two-figure KPI sample no longer reads "Mood · Energy", since that card left the page; it shows a generic pair.
14. **Screenshots without a Garmin key.** My API ran with an empty key, so the top bar reads "Garmin not set up" in the screenshots.
15. **README.** Not changed. Its route table lists only the Garmin routes.

## Proposals for later specs

- Bring the day cards to the target density: one line per card (drinks joined on one line, the time of the weigh-in).
- A chart frame without the reserved control height for small cards, to bring the week row from 238 px to the target's 198 px.
- Place the goal label of small bar charts where it cannot overlap a bar.
- Read the longest run with a dedicated repository query instead of loading every activity.
- Base the partial-day rule on the real local date, or on the time of the last Garmin sync.
- Make the compact weight line readable point by point, like the large charts.
- A dark-theme value for the muted progress fill.
- Show the "Ahead of plan" badge of the target on a weight card, once the evolution score takes the hero card.

## Open questions

1. Between midnight and 05:00 the steps of the day that just ended still read "so far today", because the API default day has not moved yet. Keep it, or switch to the real calendar day?
2. A weight of exactly 100.0 kg counts as "Under 100 kg" reached, and the next milestone becomes 95 kg. Is that right, or must the weight be strictly below?
3. The Weight and Streak footers read "this week" even when a day of a past week is selected, like the section label "This week". Should they name the week instead?
4. When this week's drinks energy passes last week's, the Drinks energy bar is simply full, in its muted colour. Should it turn to the "over" colour, as the alcohol bar does above its limit?
5. Is "Best sleep score in 30 nights" the right wording, and should the hero's three bars keep the same details as the recap card ("2 runs · 8.1 km left"), or shorter ones?
