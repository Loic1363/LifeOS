# Report 0015 — Alcohol in drinks, clear periods and combined goals

## Status

Complete. Every acceptance criterion is met, with two things to read first:

- **Your API was still running when the plan was approved, and I stopped it at your request.** The approval said `npm run dev:api` was stopped, but at 21:46 it was still running in watch mode (processes 26508, 28568, 25992 and 23316, started 20:58:46, port 4000, development database). I edited nothing under `apps/api` or `packages/contracts`, asked, and you answered "Stop it for me". At 21:47 I ended processes 23316 and 25992; the two npm parents exited by themselves. I did not start it again. Your web server on port 5173 was left alone and is still running.
- **The development database does not have the migration yet.** Run `npm run db:migrate`, then `npm run dev:api`. Until then the new code cannot read the goals of `lifeos` (the units column is still there, the two new columns are not).

The development database was not modified: every table has the same row count before and after, and the goals row is untouched.

The plan was approved with seven answers, all applied. The work ran in nine phases (0 to 8), without a context reset. `docs/reports/0015-progress.md` was updated at the end of each phase; its content is folded into this report and the file is deleted.

## Results

### Checks

| Command                    | Result                                                    |
| -------------------------- | --------------------------------------------------------- |
| `npm run build`            | passes                                                    |
| `npm run lint`             | passes, no error and no warning                           |
| `npm run format:check`     | passes                                                    |
| `npm run test`             | contracts 8 files / 115 tests, api 60 / 976, web 42 / 897 |
| `npm run test:integration` | 6 files / 45 tests                                        |

| Moment                   | contracts | api                           | web                       | integration |
| ------------------------ | --------- | ----------------------------- | ------------------------- | ----------- |
| Start of the task (0014) | 8 / 111   | 59 / 929                      | 42 / 849                  | 6 / 40      |
| After Phase 1            | not run   | Garmin folders only, 41 pass  | not run                   | not run     |
| After Phase 2            | 8 / 115   | domain only, 33 / 618         | not run (did not compile) | not run     |
| After Phase 3            | 8 / 115   | 60 / 976                      | not run (did not compile) | 6 / 45      |
| After Phases 4 to 7      | 8 / 115   | 60 / 976                      | 42 / 897                  | 6 / 45      |
| End                      | 8 / 115   | 60 / 976                      | 42 / 897                  | 6 / 45      |

The production script is 690.39 kB (209.92 kB gzipped), the stylesheet 62.25 kB. The bundler still prints its notice about chunks over 500 kB.

### Goals and migration (Part B)

- Goals hold `weeklyDrinkLimit` (integer, 0 to 50) and `weeklyAlcoholFreeDays` (integer, 0 to 7), both nullable. `weeklyAlcoholUnits` is gone from the domain, the contracts, the database and the web app.
- The defaults 7 and 5 are constants of the domain, restated in contracts under the agreement test. They are used by the migration, the demo goals, the hints of the goals panel and the score when a goal is unset.
- Migration `20261113210000_alcohol_goals`, exactly as proposed in the plan: two SMALLINT columns added, `weekly_drink_limit = LEAST(50, ROUND(weekly_alcohol_units / 2))` and `weekly_alcohol_free_days = 5` where a units limit existed, the units constraint and column dropped, two range constraints added.

Migration check, done before anything else touched `lifeos_test`:

| Step | Result |
| --- | --- |
| Copy of the development goals row into `lifeos_test` (`pg_dump` of the one row, read-only on `lifeos`) | The goals row was read and copied; its values are not recorded here |
| `prisma migrate deploy` on `lifeos_test` | applied |
| Same row afterwards | `weekly_drink_limit` 7, `weekly_alcohol_free_days` 5; every other column identical, timestamps included |
| The conversion on other values (temporary table) | no limit → both stay empty; 13.5 → 7; 15 → 8; 200 → 50 |

The check was run twice, with the same result. The first run was before any other use of `lifeos_test`. The second was at the end, after I removed two comment lines from the migration file: `lifeos_test` was dropped and created again, the first three migrations deployed, the row copied, then the final migration file deployed (Deviations 22).

The integration spec of the goals repository now also checks that the database itself refuses −1 and 51 drinks, −1 and 8 days, and that the units column no longer exists.

### Domain and API (Parts A and D)

A drink is one serving that contains alcohol: a line of quantity 3 is 3 drinks, whatever its size. Units, grams and energy are computed as before.

| Route | Change |
| --- | --- |
| `GET/PUT /api/goals` | `weeklyDrinkLimit` and `weeklyAlcoholFreeDays` replace `weeklyAlcoholUnits` |
| `GET /api/days/:date` | totals gain `alcoholicDrinks`, `alcoholicDrinksByType` (beer, wine, spirits) and `sugaryKcal` |
| `GET /api/weeks…` | `alcohol` is `drinks`, `limitDrinks`, `overLimit`, `beerMl`, `unitsUsed`, `alcoholFreeDays`, `alcoholFreeDaysTarget`, `alcoholFreeWeeksInARow`; `drinksEnergy` gains `alcoholicKcal`, `alcoholicBodyWeightKg`, `sugaryKcal`; comparison figures gain `drinks`, `beerMl`, `alcoholFreeDays`, `alcoholicKcal`; changes gain `drinks`, `alcoholicKcal` |
| `GET /api/drink-statistics/:date` | `alcoholicDrinks` in month, previous month and changes (with its fraction); `sugaryKcal` and `sugaryBodyWeightKg` in month |
| `GET /api/score…` | new alcohol criterion and inputs, below |

No route was added. `limitUnits` and `remainingUnits` are gone; the unit fields remain.

Alcohol-free weeks in a row count the ISO weeks, ending with the week asked for, that each hold at least one logged day and no alcoholic drink. A week without a logged day breaks the row. The week routes load back to the week of the last alcoholic drink, 52 weeks at most, with the existing repository methods.

### Score (Part F)

The constants 50, 30 and 20 are in `score-rules.ts` and restated in contracts. The criterion, as approved:

- **50 points:** alcohol-free days × 7 / days elapsed, pooled over the counted weeks, against the target, capped at 1.
- **30 points:** weeks whose drinks are not above the max, out of the counted weeks.
- **20 points:** weeks with fewer or equal drinks than the previous week, out of the weeks that can be compared. The week in progress is compared with the same days of the previous week. A week whose previous week has no logged day is left out; with no comparable week these points are 0.
- Weeks without a logged day are left out. An unset goal is scored against 7 drinks and 5 days. A target of 0 days gives the full 50.

Tests cover: no logged day, the maximum, the three shares together, the cap at the target, a target of zero, the pooled rate on a Monday, an unlogged day, exactly at the max and one above, a max of zero, equal drinks and one more, the week in progress against the same days, no comparable week, the first week of the window against the week before it, the days before the window and after the date. The total still equals the sum of the pillars, on hand-made cases and on 41 dates of demo data.

### Live check (test database, demo data)

The built API ran on port 4100 against `lifeos_test`, seeded with the demo data (367 days, 882 servings, 390 nights, 143 runs), without a Garmin key.

- `GET /api/goals`: 7 drinks, 5 alcohol-free days, 20 km, plan 101 → 80 kg.
- `GET /api/weeks/2026-W46?through=2026-11-13`: 3 drinks of 7, 990 ml of beer, 3.90555 units, 4 alcohol-free days of 5, 0 weeks in a row; energy 777.62 kcal, of which 425.7 from alcohol and 351.92 sugary; the same days of Week 45 had 0 drinks over 5 logged days.
- `GET /api/weeks?from=2026-W35&to=2026-W46`: Week 39 has 8 drinks (over the max), Week 44 none (1 week in a row).
- `GET /api/days/2026-11-13`: 3 drinks, all beer, 425.7 kcal from alcohol, 0 sugary.
- `GET /api/drink-statistics/2026-11-13`: 6 drinks this month against 11 by 13 October (−45.5 %), 7.45605 units, 351.92 sugary kcal.
- `GET /api/score`: 617 / 1000, +93. Alcohol 88: 5 weeks, 33 days elapsed, 24 alcohol-free days (5.09 a week against 5), 5 of 5 weeks within the max, 2 of 5 weeks not above the previous one. Report 0014 gave 616 with 87 for alcohol.

### Today (Parts C and E)

Read in the browser on the demo data, current week (3 drinks) then Week 44 (alcohol-free) and Week 39 (over the max):

| Place | Week with drinks | Alcohol-free week | Week over the max |
| --- | --- | --- | --- |
| KPI | "Alcohol this week · 3 drinks · 3 more than last week · 4 of 5 alcohol-free days" | "Alcohol in Week 44 · 0 drinks · Alcohol-free week · 5 of 5 alcohol-free days" | "Alcohol in Week 39 · 8 drinks · 5 more than Week 38 · 4 of 5 alcohol-free days" |
| Recap bar | "Alcohol this week · 3 of 7 max", "99 cl of beer · 4 of 5 alcohol-free days" | "Alcohol in Week 44 · 0 of 7 max", badges "Alcohol-free week" and "5 alcohol-free days" | "Alcohol in Week 39 · 8 of 7 max", red fill, badge "1 over your max", "4 L of beer · 4 of 5 alcohol-free days" |
| Energy bar | "Alcohol energy this week · 426 kcal · 0.06 kg", "Nothing on the same days last week · Water instead of beer this year: −6 kg" | "Alcohol energy in Week 44 · 0 kcal · 0 kg", "vs Week 43 · …" | "Alcohol energy in Week 39 · 1,720 kcal · 0.22 kg", "vs Week 38 · …" |
| Section label | "This week · Mon–Fri vs last week" | "Week 44 · Mon–Sun vs Week 43" | "Week 39 · Mon–Sun vs Week 38" |

- **Framing.** Below the max the bar is neutral ("3 of 7 max"); above it the fill is red and a negative badge says by how much. Good news uses the existing positive badge: "Alcohol-free so far this week", "Alcohol-free week", "2nd alcohol-free week in a row", "Fewer drinks than last week", "5 alcohol-free days" once the target is reached.
- **Periods.** Every alcohol label names its week; day cards stay under the "Day" label. On a past day of the current week, every alcohol figure covers Monday to that day (approved answer 5).
- **Drinks day card.** "3 beers · 99 cl", then "Water 2 L", "Coffee 4 cups".
- **Milestone.** At exactly a threshold the card reads "At 100 kg".
- **Learning row.** "Not tracked yet" sits in the place of the value over an empty track. Measured: the three pillar rows are 475 × 32 px each.

### Drinks page, entry panel, goals panel (Part E)

- **Drinks page.** Three weekly charts, each naming its range: "Alcoholic drinks per week · last 12 weeks" with the line "Max 7" (largest), "Alcohol-free days per week · last 12 weeks" with "Target 5", "Alcohol energy per week · last 12 weeks". Tooltips read, for example, "3 drinks · 99 cl of beer". The water and coffee charts stay and say "last 30 days".
- **Statistics column.** "Alcohol this month · 6 drinks · −5 drinks · −45.5 % · 11 drinks by 13 Oct · ≈ 7.5 standard units". A new section "Sugary drinks" holds "Sugary drinks this month · 352 kcal · 0.05 kg of body weight · soda". "≈ … standard units" is the only place where units appear.
- **Entry panel.** "Today 3 drinks · 426 kcal" and "This week 3 of 7 max"; over the max it adds "· 1 over your max"; without a max, "3 drinks · No max set".
- **Goals panel.** "Weekly drink max" and "Alcohol-free days a week", whole numbers only, each with "Suggested: 7" or "Suggested: 5". Summary "7 drinks max · 5 alcohol-free days".

### Garmin start-up sync (Part F)

The first scheduled run is skipped when the last successful sync finished less than 30 minutes ago, and the scheduler logs it. The interval timer is unchanged. Tested: skipped at 29 minutes, run at 30, run after a recent failed sync, run with no sync, and the next sync still comes one interval after the skipped one.

### "Left" wording (search)

Searched `apps/web/src`, `apps/api/src` and `packages/contracts/src` for the word "left":

- **Alcohol:** none. The only matches are tests asserting that it never appears (KPI, recap bars, entry line, Drinks page, formats).
- **Still present, not alcohol:** "8.1 km left" on the running bar and its style guide sample; a Garmin log line ("left running by a previous process").

### Screenshots

In `docs/reports/0015-alcohol-in-drinks/`, taken with headless Edge 157 on `lifeos_test` with the demo data:

| File | Content |
| --- | --- |
| `today-1920.png` | Today at 1920 × 1080, current week with 3 drinks |
| `today-alcohol-free-week-1920.png` | Today at 1920 × 1080 on Wed 28 Oct, Week 44, alcohol-free |
| `today-over-the-max-1920.png` | Extra: Today on Wed 23 Sep, Week 39, 8 of 7 max |
| `drinks-1920.png` | Drinks page, 1920 wide, full height (1432 px) |
| `entry-panel-1920.png` | Entry panel open on the drinks section |
| `goals-panel-1920.png` | Goals panel |
| `today-mobile.png` | Today at 390 × 844 viewport, full page (2369 px) |

Measured: at 1920 × 1080 Today is 1080 px high without scrolling in the three states. At 390 px the document is 390 px wide and nothing reaches beyond 374 px. The console held only the development notices of Vite and React.

### Development database

Row counts of `lifeos`, read-only:

| Table | Before (21:46) | After (22:26) |
| --- | --- | --- |
| day_log | 260 | 260 |
| drink_serving | 4 | 4 |
| goals | 1 | 1 |
| garmin_daily_summary | 208 | 208 |
| garmin_sleep | 198 | 198 |
| garmin_activity | 8 | 8 |
| garmin_sync | 11 | 11 |

The goals row still reads 14.0 units with its original timestamp, three migrations are applied, and the last sync is still the one of 20:59 local time.

### Acceptance criteria

- [x] Plan approved before implementation; the progress file was maintained after each phase and is deleted.
- [x] `npm run build`, `lint`, `format:check`, `test` and `test:integration` succeed; test counts above.
- [x] The migration applies to a copy of the development goals row without loss, on the test database. The development database itself is left for `npm run db:migrate`, by you.
- [x] No positive "left" wording for alcohol anywhere (search above); every alcohol figure on Today names its period.
- [x] Score alcohol criterion tested with its caps and boundaries; the total equals the sum of the pillars.
- [x] Screenshots with demo data: Today at 1920 × 1080 on a week with drinks and on an alcohol-free week, the Drinks page, the entry panel, the goals panel, Today at 390 × 844.
- [x] The development database was not modified (row counts above). Your API in watch mode would have written sync rows; it was stopped before any API edit.
- [x] ADR-0017 is identical to its block in the spec (compared programmatically); style guide updated; the style-literal guard passes.
- [x] No comment in hand-written files, no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format` and `npx prisma generate`.
- Stopping your API, at your request: `Stop-Process` on processes 23316 and 25992 only.
- Row counts and the goals row: `psql` inside the `lifeos-postgres-1` container, with `default_transaction_read_only` on.
- Migration check: `pg_dump --data-only --table=goals` of `lifeos` piped into `lifeos_test`, then `npx prisma migrate deploy` with `DATABASE_URL` pointing to `lifeos_test`, then `psql`. For the second run: `DROP DATABASE` and `CREATE DATABASE` of `lifeos_test` only.
- Verification, with scripts kept outside the repository:
  - seeding `lifeos_test` with the built demo seeding; the script refuses any database whose name does not end with `_test`;
  - API: the built `dist/main.js` in `apps/api`, with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0` and an empty Garmin key; `GET /api/garmin/status` answered `configured: false`;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge driven through its DevTools protocol on port 9333 for the measurements and the screenshots.
- At the end:
  - `lifeos_test` is empty, with the four migrations applied; the integration tests pass on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9333;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (16416) is still running;
  - the database containers are running (`lifeos-postgres-1` healthy, `lifeos-adminer-1`).

## Changes

### Documents

- `docs/specs/0015-alcohol-in-drinks.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0017-alcohol-goals.md`.
- `docs/reports/0015-alcohol-in-drinks.md` and `docs/reports/0015-alcohol-in-drinks/` (seven screenshots).
- `docs/reports/0015-progress.md`: created, maintained, deleted.
- `README.md`: the line describing the demo goals now reads "at most 7 alcoholic drinks and 5 alcohol-free days a week".

### Contracts

- `goals/goals.ts`: the two goals, their bounds and defaults; the units limit removed.
- `day/day.ts`, `week/week-progress.ts`, `drinks/drink-statistics.ts`: the fields listed above.
- `score/score.ts`: the three alcohol constants and the new criterion inputs.
- `index.ts` and the specs of all of them.

### API

- Prisma: `schema.prisma` and the migration `20261113210000_alcohol_goals`.
- Domain: `goals/goals.ts`, `goals/alcohol-free-weeks.ts` (new), `goals/weekly-progress.ts`, `day/drink-catalog.ts`, `day/day-totals.ts`, `day/drink-statistics.ts`, `score/score-rules.ts`, `score/alcohol-criterion.ts`, `score/evolution-score.ts`, with their specs.
- Application: `goals/week-loading.ts` (lookback), `garmin/sync-schedule.ts` and `garmin/sync-garmin.ts` (start-up skip), `demo/generate-demo-data.ts` (demo goals 7 and 5).
- Infrastructure: `database/prisma-goals-repository.ts` and its integration spec.
- Interface: `goals/goals-mapping.ts`, `day/day-response.ts`, `drinks/drink-statistics-response.ts`, `score/score-response.ts`, `garmin/garmin-sync-scheduler.ts`; the controller, agreement and scheduler specs.
- Scripts: `scripts/demo-seed.ts` (summary line) and its spec.

### Web

- Style: `drinksParts`, `formatDrinks`, `formatDrinksOfMax`, `formatDrinksChange`, `formatStandardUnits`, `formatOrdinal`, with tests. No new token.
- UI: `charts/ProgressBar.tsx` (`badges`), `charts/charts.module.css` (`progressFoot`), `TextField` (`numeric` input mode); tests in `charts.test.tsx` and `cards.test.tsx`.
- Today: `day-kpis.ts`, `week-recap.ts`, `WeekRecap.tsx`, `day-cards.ts`, `milestone.ts`, `hero.ts`, `TodayPage.tsx`, with their tests.
- Entry panel: `entry-summaries.ts`, `DrinksSection.tsx`, `EntryPanel.tsx`, `entry-panel.module.css`, with their tests.
- Goals panel: `goals-draft.ts`, `goals-summaries.ts`, `GoalsPanel.tsx`, `goals.test.tsx`.
- Drinks page: `drinks-view.ts`, `DrinksPage.tsx`, `drinks-view.test.ts`, `area-pages.test.tsx`.
- Style guide: `ChartSection.tsx`, `SurfaceSections.tsx`, `CardSection.tsx`, `app/routes.test.tsx`.
- Data: `server-state.test.tsx` only.
- Test helpers: `test/fake-api.ts`, `test/week-fixtures.ts`, `test/score-fixtures.ts`, `test/render-today.tsx`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Spec saved, ADR-0017, progress file, development database row counts |
| 1 | Garmin start-up skip, with tests |
| 2 | Contracts, domain rules, schema, migration and its check on `lifeos_test` |
| 3 | Application, infrastructure, interface, demo goals, API tests |
| 4 | Formats and UI components |
| 5 | Today, entry panel, goals panel |
| 6 | Drinks page |
| 7 | Style guide |
| 8 | Full checks, live run, screenshots, "left" search, row counts, report |

## Deviations

1. **The week is named everywhere on a past week** (approved answer 6). Beyond the alcohol labels the spec asks for, a past week now reads "Running in Week 45", the section label "Week 45", "Mon–Sun vs Week 44", "5 more than Week 38" and "Fewer drinks than Week 44". "This week" and "last week" remain only for the current week.
2. **Your API was stopped by me.** See Status. The approval stated it was stopped; it was not; I asked before touching it.
3. **The unit formats left the style layer.** `formatAlcoholUnits`, `alcoholUnitsParts` and `formatAlcoholUnitsChange` are removed, since nothing shows units as a main figure any more; `formatStandardUnits` writes the secondary detail.
4. **Sugary energy is the energy of the servings without alcohol.** Today that is soda only; water and coffee are 0. A new non-alcoholic type with energy would count as sugary.
5. **The alcohol-free days of the month left the recap bar.** It showed "11 alcohol-free days this month"; it now shows the days of the week against the target, as the spec asks. The month figure remains on the Drinks page.
6. **KPI badge rules.** With no drink and a logged day the badge states the good news instead of the comparison. With nothing logged in one of the two spans there is no badge, since there is nothing to compare.
7. **Several badges can show together** on the recap bar: for example "1 over your max" with "Fewer drinks than last week", or "Alcohol-free week" with "5 alcohol-free days". Once the target is reached, its badge replaces the "4 of 5" text. A target of 0 never shows the badge.
8. **A week is complete on its Sunday.** The existing rule (seven compared days) decides between "Alcohol-free so far this week" and "Alcohol-free week", so the Sunday of the current week already reads as complete. See Open questions 1.
9. **`alcoholFreeWeeksInARow` counts the week asked for** when it is alcohol-free so far; the web app shows it only for a complete week, from the second week on.
10. **Entry panel labels on another day.** The spec gives "Today" and "This week". On a past day the line reads "This day", and "Week 45" when that day is in a past week.
11. **Goals panel.** The two fields accept digits only (two digits, one digit). 51 to 99 drinks and 8 or 9 days can be typed and are refused by the API with its message under the field. Each field shows its suggested value as a hint. `TextField` gained the `numeric` input mode for this.
12. **Fields beyond the plan.** `sugaryBodyWeightKg` in the month statistics, `alcoholicDrinksFraction` in its changes, and `daysElapsed` in the score inputs.
13. **Week routes read further back.** To count the weeks in a row, the week routes load the days back to the week of the last alcoholic drink, 52 weeks at most. No repository method was added.
14. **Start-up skip.** The check is made when the first timer fires, one minute after the start, in a new `SyncGarmin.startAfterStartup`.
15. **Milestone at a threshold.** "At 100 kg" replaces "0 kg to go"; an estimate, when there is one, still follows it.
16. **Unused leftovers.** `ProgressBar` keeps its `placeholder` (text in place of the track), which the app no longer uses; it stays in the style guide with its test. Removing it was not asked.
17. **Small wording choices.** Day card: "1 wine · 12.5 cl", "2 spirits · 8 cl". Statistics card renamed "Alcohol-free days this month". Drinks tooltips: "4 alcohol-free days · 7 days logged". Seed summary: "alcohol 7 drinks at most and 5 alcohol-free days a week".
18. **Layout.** In the alcohol KPI the badge and the footer take two lines at 1920 px; the row keeps its height and Today still fits 1080 px. The recap badges share one line with the detail.
19. **README.** One line updated, since it described the demo goals in units.
20. **One sample label changed in a UI test** (`cards.test.tsx` used "5.4 units left" as a sample badge), so that the search finds no alcohol allowance anywhere.
21. **Extra screenshot.** `today-over-the-max-1920.png` shows the negative framing, which the two required Today screenshots do not.
22. **The test database was dropped and created again once.** I first wrote the migration with two `-- AlterTable` lines, as the generated migrations have. They are comments in a hand-written file, so I removed them. The file had already been applied to `lifeos_test`, so I rebuilt that database from the four migration files and repeated the goals check with the final file. The development database was only read.

## Proposals for later specs

- Show "Alcohol-free" on the Drinks day card of a logged day without alcohol.
- A milestone for alcohol-free weeks in a row, from the backlog in `docs/ideas.md`.
- Keep a history of the goals, so that past scores and past weeks are judged against the goals of their time.
- Show the inputs of the alcohol criterion in the score panel ("5.1 alcohol-free days a week", "2 of 5 weeks not above the previous one").
- Limit the goals panel fields to their real bounds while typing (50 drinks, 7 days).
- Remove the unused `placeholder` of `ProgressBar` and `HeroCard`, and `KpiStrip`.
- Whole-number ticks on the alcohol-free days and coffee charts.
- Drop the section labels "Last 12 weeks" and "Last 30 days" of the Drinks page, now that every chart names its range.
- An integration test that applies the migration to a seeded pre-migration database, instead of the manual check.

## Open questions

1. On the Sunday of the current week the week already reads "Alcohol-free week" (and counts in the row) before the day is over. Keep it, or wait for the Monday?
2. A week over its max can also read "Fewer drinks than last week". Keep both badges, or only the negative one?
3. When the same days of last week have no logged day, the alcohol KPI shows no badge. Is that right, or should it compare with zero?
4. Should "Suggested: 7" and "Suggested: 5" stay under the fields once a value is set, or only while they are empty?
