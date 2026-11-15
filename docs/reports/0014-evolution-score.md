# Report 0014 — Evolution score v1

## Status

Complete. Every acceptance criterion is met, with one thing to read first:

- **The development database gained five rows I did not write, and Garmin received about 20 requests because of my edits.** `garmin_sync` went from 5 to 10 rows during the task. Every other table kept its count. The five rows are scheduled syncs run by the project lead's own API, which was running in watch mode (`npm run dev:api`, process 16636, started at 20:18:43, before the task). Each time I saved files under `apps/api/src`, it restarted and ran its start-up sync one minute later. Each of the five syncs made 4 requests and created or updated nothing. None of my processes connected to `lifeos` for writing. See Deviations 1.

The plan was approved with six answers, all applied. The work ran in eight phases (0 to 7), without a context reset. `docs/reports/0014-progress.md` was updated at the end of each phase; its content is folded into this report and the file is deleted.

## Results

### Checks

| Command                    | Result                                                    |
| -------------------------- | --------------------------------------------------------- |
| `npm run build`            | passes                                                    |
| `npm run lint`             | passes, no error and no warning                           |
| `npm run format:check`     | passes                                                    |
| `npm run test`             | contracts 8 files / 111 tests, api 59 / 929, web 42 / 849 |
| `npm run test:integration` | 6 files / 40 tests                                        |

| Moment                   | contracts | api      | web                       | integration |
| ------------------------ | --------- | -------- | ------------------------- | ----------- |
| Start of the task (0013) | 7 / 96    | 53 / 803 | 42 / 831                  | 6 / 40      |
| After Phase 1            | 8 / 111   | 58 / 903 | not run (did not compile) | not run     |
| After Phase 2            | 8 / 111   | 59 / 925 | not run (did not compile) | not run     |
| After Phase 4            | 8 / 111   | 59 / 925 | 42 / 841                  | not run     |
| After Phase 5            | 8 / 111   | 59 / 929 | 42 / 849                  | not run     |
| End                      | 8 / 111   | 59 / 929 | 42 / 849                  | 6 / 40      |

Between Phase 1 and Phase 4 the web app did not type-check: the weight plan contract had gained the required `headline` field and the web fixtures did not have it yet.

The production script is 683.61 kB (208.08 kB gzipped), the stylesheet 62.13 kB. The bundler still prints its notice about chunks over 500 kB.

### Score rules (Part A)

All constants live in `apps/api/src/domain/score/score-rules.ts`: the 30-day window, the 30-day change, the 104-week cap, the maximum of 1000, the pillar and criterion maxima, the 60/40 alcohol split, the full sleep score of 100, 40 km without a goal, 6 evenings and the points of each plan headline. `packages/contracts/src/score/score.ts` restates them, and `contracts-agreement.spec.ts` compares every one of them.

Each criterion is one pure function in its own module, capped between zero and its maximum:

| Criterion | Rule as built |
| --- | --- |
| Sleep (100) | Mean of the non-null Garmin sleep scores of the nights dated in the window. No night: 0. |
| Alcohol (100) | 60 × alcohol-free days / logged days, plus 40 × weeks within the limit / weeks. A week's units are those of the whole ISO week, never after the score date. Weeks without a logged day are left out of both counts. Without a limit, all 100 points follow the alcohol-free ratio. No logged day: 0. |
| Running (100) | 100 × min(1, km of runs and trail runs in the window / (weekly goal × 30 / 7)); 40 km without a goal. |
| Weight (100) | Points of the plan headline of the latest weight in the window: On track 100, Faster than planned 80, Catching up 70, Slowing down 50, Behind plan 30, Not enough data 0. No plan or no weight in the window: 0. |
| Evenings (300) | 300 × min(1, evenings out in the window / 6). |

Health is the sum of the first four. Learning is 0, "not tracked", without a criterion. Social is the evenings criterion. `evolutionScore(sources, date)` returns full-precision points for each criterion, each pillar and the total. It reads no clock and no database, and gives the same score for a date whatever was logged after it (tested).

### Plan headline, one source (approved answer 3)

The headline rule now exists only in `apps/api/src/domain/weight/plan-headline.ts`. It keeps the exact decision table the web app had, and its tests moved from `body-view.test.ts` to `plan-headline.spec.ts`.

- `GET /api/weight-plan` returns `headline: { code, tone }`, or `null` without a plan.
- The Body page reads it and only maps the six codes to their text. `planHeadline` and its table are removed from the web app.
- The score evaluates the same rule as of the latest weight in the window: the corridor on that weight's date and the trend of the 28 days ending on it.

### API (Part B)

| Route | Answer |
| --- | --- |
| `GET /api/score?date=` | `date`, `windowFrom`, `total`, `maximum`, `change`, `changeSince`, and three `pillars` with `key`, `points`, `maximum`, `state` and `criteria`. Each criterion has `key`, `points`, `maximum` and its `inputs`. |
| `GET /api/score/history?from=&to=` | `weeks`: one `{ week, date, total }` per ISO week touched by the range. `date` is the week's Sunday, or `to` for the last week when `to` falls earlier. |

- The date defaults to the API default day (the previous day before 05:00). A future date, a reversed range, a future end or more than 104 weeks gets a 400 with the issue path.
- Rounding (approved answer 2): each criterion is rounded to a whole point in the interface layer; pillars and the total are sums of the rounded criteria; the change is the difference of two rounded totals. The total therefore equals the sum of the pillars in every response. This is tested on hand-made cases and on 41 dates across a year of demo data.
- The history loads its sources once for the whole range and computes each week in memory. No table, no migration and no new repository method were added.

### Live check (test database, demo data)

The built API ran on port 4100 against `lifeos_test`, seeded with the demo data (367 days, 390 nights, 143 runs), without a Garmin key.

`GET /api/score` (default day 2026-11-13, window from 2026-10-15):

| Pillar | Points | Criteria |
| --- | --- | --- |
| Health | 366 / 400 | Sleep 79 (30 nights, average 79.27); Alcohol 87 (21 alcohol-free of 27 logged days, 5 of 5 weeks within 14 units); Running 100 (98.89 km in 15 runs against 85.71 km); Weight 100 (On track, 101 kg on 2026-11-13) |
| Learning | 0 / 300 | not tracked |
| Social | 250 / 300 | 5 evenings out of 6 |

Total 616 / 1000, change +106 since 2026-10-14. 366 + 0 + 250 = 616.

`GET /api/score/history?from=2026-05-22&to=2026-11-13` returned 26 weeks, from 2026-W21 (339 on 2026-05-24) to 2026-W46 (616 on 2026-11-13, the end date). The lowest week is 311 (2026-W35) and the highest 661 (2026-W44). The last total equals the score of the same date.

### Today hero card (Part C)

- **Left:** "Evolution score", the total as the large figure with "/ 1000", the change as a badge (green with an up arrow, red with a down arrow, neutral at zero) and "last 30 days of habits".
- **Middle:** Health "Sleep, alcohol, running, weight", Learning "English, reading, instrument practice" and Social "People seen, evenings", each with "points / maximum". Learning shows a dashed track and "Not tracked yet" instead of a fill.
- **Right:** the compact trend line over the last 26 ISO weeks, with month ticks and the dashed marker on the latest week.
- **Criteria:** each pillar is a focusable group. Hovering or focusing it opens a small panel with its criteria and their points ("Sleep 79 / 100", …); it closes on leave, blur or Escape. Learning's panel reads "No data source yet".
- **Current state:** the hero reads `/api/score` without a date and the history ending on the default day, whatever day is selected (tested: one request each after jumping to a past day).
- **Refresh:** the score is fetched again after a day is saved, after the goals are saved and after a Garmin sync (all three tested).
- **Recap only:** the weight journey, running and alcohol bars are no longer in the hero and remain in the week recap (tested). Today no longer requests the whole weight history, nor the current week a second time.
- **New installation:** "0 / 1000", the badge "0", "Not tracked yet", "No score history yet" and "No milestone or record yet". Nothing is invented.

No new design token was needed. `HeroCard` itself did not change; `ProgressBar` gained a `placeholder` and a `breakdown`.

### Small fixes (Part D)

- **Milestones.** An "Under N kg" threshold is reached only strictly below N. At exactly 100.0 kg the card still reads "Under 100 kg" with a full bar and "0 kg to go". "Target N kg" is reached at N (approved answer 5), also when the target falls on a 5 kg step.
- **Footers.** When the selected day is in another ISO week than the current one, the Weight footer reads "−7.9 kg in Week 45" and the Streak footer "2 days logged in Week 45" (approved answer 6). They read "this week" again on returning to today.
- **Drinks energy.** The bar uses the "over" tone when this week's kilocalories exceed a non-zero total for the same days of last week. With nothing last week it stays empty and muted, as before.

### Screenshots

In `docs/reports/0014-evolution-score/`, taken with headless Edge 157 on `lifeos_test` with the demo data:

| File | Content |
| --- | --- |
| `today-1920.png` | Today, 1920 × 1080 |
| `today-mobile.png` | Today, 390 × 844 viewport, full page |
| `hero@2x.png` | The hero card at device scale factor 2 |
| `hero-criteria@2x.png` | The hero card with the Health pillar focused |
| `hero-vs-target.png` | The hero of `docs/design/target/today-layout.png`, then the built hero, then the built hero with its criteria |

Measured: at 1920 × 1080 the page is 1080 px high without scrolling, and the hero row is 1209 + 403 px wide and 243 px high, as in 0013. At 390 px the document is 390 px wide, nothing reaches beyond 374 px, and the page is 2389 px high. The console stayed empty.

Remaining differences between the built hero and the target:

1. Each pillar shows "366 / 400" where the target shows a bare number, as the spec asks.
2. The pillar label and its description are separated by a space, not by "·" (the existing inline bar).
3. The Learning row is taller than the other two, because "Not tracked yet" sits under its dashed track. The three rows are therefore not evenly spaced.
4. The footer reads "last 30 days of habits", without "this month ·".
5. The trend line is smoothed and has a tick every month ("Jun 2026, Jul, …"); the target has straight segments and a tick every two months.
6. The figure column is narrower, so the bars start further left; the card is 243 px high against 238.
7. The top bar reads "Garmin not set up", because my API ran without a key.

### Style guide

The Cards section shows the score hero filled (with its pillars opening their criteria) and at zero. The Charts section shows the progress bar with a text in place of its track and the progress bar with its criteria panel. `routes.test.tsx` covers both. The style-literal guard passes.

### Development database

Row counts of `lifeos`, read-only:

| Table | Before (20:26) | After (20:55) |
| --- | --- | --- |
| day_log | 260 | 260 |
| drink_serving | 0 | 0 |
| goals | 1 | 1 |
| garmin_daily_summary | 208 | 208 |
| garmin_sleep | 198 | 198 |
| garmin_activity | 8 | 8 |
| garmin_sync | 5 | 10 |

The five extra `garmin_sync` rows are explained under Deviations 1.

### Documents and other criteria

- ADR-0016 is identical to its block in the spec (compared programmatically). The spec ends with the plan approval.
- Comments: a scan for `//` and `/*` in the source, test and script files only matches an `Accept: */*` header, a regular expression and a glob pattern, all older than this task.
- No Git command was run. No dependency was added: no `package.json` and no lock file changed.
- No instruction file addressed to development tools exists, and no file mentions the tools used to produce the code.

### Acceptance criteria

- [x] Plan approved before implementation; the progress file was maintained after each phase and is deleted.
- [x] `npm run build`, `lint`, `format:check`, `test` and `test:integration` succeed; test counts above.
- [x] Every criterion tested with its caps, empty data and boundaries; the total equals the sum of the pillars in every response.
- [x] Live check against the test database with demo data reported.
- [x] Screenshots: Today at 1920 × 1080 and 390 × 844, the hero card at device scale factor 2, next to the target.
- [x] The development database was not modified by this task's processes; row counts reported, with five sync log rows added by the project lead's own API.
- [x] ADR-0016 matches its text exactly; style guide updated; the style-literal guard passes.
- [x] No comment in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint` and `npx prettier --write`.
- Row counts and the sync log metadata: `psql` inside the `lifeos-postgres-1` container, with `default_transaction_read_only` on.
- Verification, with scripts kept outside the repository:
  - seeding `lifeos_test` with the built demo seeding; the script refuses any database whose name does not end with `_test`;
  - API: the built `dist/main.js` in `apps/api`, with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and an empty Garmin key; `GET /api/garmin/status` answered `configured: false`;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge driven through its DevTools protocol on port 9333 for the measurements and the screenshots.
- At the end:
  - `lifeos_test` is empty (truncated: no day, goal, Garmin record or sync);
  - my processes are stopped; nothing listens on 4100, 5174 or 9333;
  - the project lead's processes were not touched: `npm run dev:api` (16636) and the web server on 5173 (26792) are still running;
  - the database containers are running (`lifeos-postgres-1` healthy, `lifeos-adminer-1`).

## Changes

### Documents

- `docs/specs/0014-evolution-score.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0016-evolution-score.md`.
- `docs/reports/0014-evolution-score.md` and `docs/reports/0014-evolution-score/` (five screenshots).
- `docs/reports/0014-progress.md`: created, maintained, deleted.

### Contracts

- `score/score.ts` (new) and its spec: constants, query schemas, the criterion, pillar, score and history schemas.
- `weight/weight.ts`: `PLAN_HEADLINES`, `PLAN_HEADLINE_TONES`, `planHeadlineSchema`, `headline` on the weight plan response; `remainingKg` of the next threshold may be 0. Spec updated.
- `index.ts`.

### API

- Domain, `domain/score/`: `score-rules.ts`, `score-window.ts`, `sleep-criterion.ts`, `alcohol-criterion.ts`, `running-criterion.ts`, `weight-criterion.ts`, `evenings-criterion.ts`, `evolution-score.ts`, `score-history.ts`, with `score-rules.spec.ts`, `criteria.spec.ts`, `evolution-score.spec.ts` and `score-history.spec.ts`.
- Domain, `domain/weight/`: `plan-headline.ts` and its spec (new); `next-threshold.ts` (`isThresholdReached`) and its spec.
- Application: `score/score-sources.ts`, `score/get-score.ts`, `score/list-score-history.ts`; `weight/get-weight-plan.ts` returns the headline.
- Interface: `score/score-response.ts`, `score.controller.ts`, `score.module.ts`, `score.controller.spec.ts`; `app.module.ts`, `validation/contract-pipes.ts`, `weight/weight-response.ts`, `weight/weight.controller.spec.ts`, `contracts-agreement.spec.ts`, `response-precision.spec.ts` (three score routes added).
- Test helper: `test/score-days.ts`.

### Web

- Style: `formatPointsOutOf` and `formatWeekName`, with tests. No new token.
- UI: `charts/ProgressBar.tsx` (`placeholder`, `breakdown`), `charts/charts.module.css`, `index.ts`; tests in `charts.test.tsx` and `cards.test.tsx`.
- Data: `fetchScore`, `fetchScoreHistory`, `useScore`, `useScoreHistory`, the score query keys, `weekDaysEndingOn`; the score is invalidated in `saved-day.ts`, `saved-goals.ts` and `garmin-queries.ts`. Tests in `server-state.test.tsx` and `app/garmin-sync.test.tsx`.
- Today: `hero.ts` rewritten for the score, with `hero.test.ts`; `TodayPage.tsx` (hero sources, the region is now named "Progress", three queries removed, `today` passed to the KPIs); `day-kpis.ts` (`weekPhrase`, `loggedInWeek`); `week-recap.ts` (energy tone); `TodayPage.test.tsx`, `day-view.test.ts`, `week-recap.test.ts`, `milestone.test.ts`.
- Areas: `body-view.ts` reads `plan.headline` through `PLAN_HEADLINE_TEXT`; `body-view.test.ts`, `area-pages.test.tsx`.
- Style guide: `CardSection.tsx`, `ChartSection.tsx`, `app/routes.test.tsx`.
- Test helpers: `test/score-fixtures.ts` (new), `test/fake-api.ts` (score routes, headline), `test/weight-plan-fixtures.ts`, `test/render-today.tsx`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Spec saved, ADR-0016, progress file, development database row counts |
| 1 | Contracts, domain rules, plan headline in the domain and in the weight plan response, tests |
| 2 | Use cases, controller, rounding, agreement and precision tests |
| 3 | Progress bar placeholder and criteria panel, tests |
| 4 | Web data layer, hero view-model, Today assembly, Body page reading the headline, tests |
| 5 | Part D |
| 6 | Style guide |
| 7 | Full checks, live run, screenshots, row counts, report |

## Deviations

1. **Five sync log rows and about 20 Garmin requests caused by my edits.** At the start I saw that nothing listened on port 3000 and concluded that the project lead's API was not running. That was wrong: `npm run dev:api` was running in watch mode since 20:18:43, on another port or without one. It restarts whenever a file under `apps/api/src` changes, and runs its start-up sync one minute after each start. Rows 6 to 10 of `garmin_sync` were started at 20:31:47, 20:34:28, 20:38:03, 20:39:51 and 20:48:49 (local time), each about a minute after one of my batches of API edits. Each made 4 requests to Garmin and created or updated no record. I did not stop that process. Row 5 (20:19:47) predates the task.
2. **Weight plan contract changed** (approved answer 3). `GET /api/weight-plan` gains the required field `headline`. The Body page shows "No weight plan" when it is `null`.
3. **Next threshold with nothing left.** The strict rule makes `remainingKg` 0 when the weight is exactly on an "Under N kg" threshold, so the contract now accepts 0, and the card reads "0 kg to go".
4. **Fields beyond the spec in the score response.** `windowFrom` and `changeSince` say which dates the total and the change cover; the running inputs also carry the number of runs.
5. **Alcohol details.** A week is within the limit when its units are not above it, without rounding, as the weekly progress rule already does. A logged day without any alcoholic drink counts as alcohol-free, also when only a weight or a mood was logged that day (the existing `isAlcoholFree` rule).
6. **Running with a goal of 0 km** gives 100 points.
7. **Weight details.** A weight logged before the plan starts is read from the trend alone, as on the Body page. Without a weight in the window the headline is `null` and the criterion gives 0, even when older weights exist.
8. **Goals have no history.** Past scores and the change use today's goals, so changing a goal moves past scores, as the ADR says for rules.
9. **Change without earlier data.** The score 30 days earlier is computed like any other; with nothing logged then, the change equals the total.
10. **History range of the web app.** Today asks for the 26 ISO weeks ending on the default day (from 175 days earlier). The chart shows "No score history yet" when every week is 0 or when there is a single week.
11. **Criteria panel.** It is built into `ProgressBar` with React state, not CSS alone, so it can be tested and closed with Escape. It is a `role="tooltip"` linked with `aria-describedby`. It shows the criteria and their points, not their inputs.
12. **Wording where the plan left it open.** Criteria: "Sleep", "Alcohol", "Running", "Weight plan", "Evenings out". Panel title: "Health · last 30 days of habits".
13. **Hero region.** Its accessible name changed from "Journey" to "Progress", since it no longer holds the weight journey.
14. **Unused leftovers.** The `placeholder` figure of `HeroCard` and the `weightDelta` helper are no longer used by the app. They stay, with their tests; removing them was not asked.
15. **Footers.** Only the two footers named in the spec change. The section label "This week" and the labels "Alcohol this week" and "Running this week" still read "this week" on a past week.
16. **No integration test for the score.** It adds no repository code; the live check exercised it on PostgreSQL.
17. **README.** Not changed. Its route table lists only the Garmin routes.

## Proposals for later specs

- Skip the start-up Garmin sync when the last successful sync is recent, so that a restart in watch mode does not call Garmin.
- Put "Not tracked yet" in the place of the pillar's value, or give the three pillar rows the same height.
- Show the inputs of each criterion in the panel ("average 79 over 30 nights", "98.9 of 85.7 km").
- A score page with the history, the criteria over time and the rules.
- Keep a history of the goals, so that past scores do not move when a goal changes.
- Name the week in the section label and the other "this week" labels when a past week is selected.
- An integration test of the two score routes on PostgreSQL with the demo data.
- Add the score, weight plan and records routes to the README table.
- Remove the unused `placeholder` of `HeroCard`, `weightDelta` and `KpiStrip`.

## Open questions

1. A day with only a weight or a mood counts as alcohol-free in the score. Is that right, or should only days with a drinks entry count?
2. Is "0 kg to go" the right wording at exactly 100.0 kg, or would "Just at 100 kg" read better?
3. Should the Learning row keep "Not tracked yet" under a dashed track, which makes it taller than the other two?
4. Do you want the start-up sync kept as it is in watch mode, given that every API edit triggers one?
