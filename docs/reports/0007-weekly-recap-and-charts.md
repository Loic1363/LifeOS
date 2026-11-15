# Report 0007 — Weekly recap, weight corridor and area pages

## Status

Complete. Every acceptance criterion is met. The work was resumed twice after a context reset; both reconstructions are described under Deviations. One follow-up is needed on your side: the development database `lifeos` does not have this task's migration yet (Open question 1).

## Results

### Checks

| Command                    | Result                                                    |
| -------------------------- | --------------------------------------------------------- |
| `npm run build`            | passes                                                    |
| `npm run lint`             | passes, no error and no warning                           |
| `npm run format:check`     | passes                                                    |
| `npm run test`             | contracts 4 files / 75 tests, api 27 / 521, web 29 / 538  |
| `npm run test:integration` | 3 files / 24 tests                                        |

Before the task: contracts 3 / 67, api 21 / 395, web 21 / 353, integration 3 / 18.

The production script grew from 531.64 kB (164.43 kB gzipped) to 630.05 kB (194.72 kB gzipped). The bundler's notice about a chunk larger than 500 kB is still printed; it is a notice, not a failure.

### Corridor (k = 1.5)

Tested in `apps/api/src/domain/weight/corridor.spec.ts`: both curves start at S and end at T, and the fast curve is strictly below the slow one inside the plan (and above it for a gaining plan). Values:

| Plan     | x    | fast (kg) | slow (kg) |
| -------- | ---- | --------- | --------- |
| 111.5 → 80 | 0.25 | 98.820414 | 107.383541 |
| 111.5 → 80 | 0.5  | 90.105871 | 101.394129 |
| 111.5 → 80 | 0.75 | 84.116459 | 92.679586  |
| 101 → 80   | 0.25 | 92.546943 | 98.255694  |
| 101 → 80   | 0.5  | 86.737247 | 94.262753  |
| 101 → 80   | 0.75 | 82.744306 | 88.453057  |

At mid-plan the corridor is 11.3 kg wide for 111.5 → 80 and 7.5 kg for 101 → 80; with k = 3 it was about 20 kg.

### Journey and drinks energy

- Journey progress: 111.5 → 103 → 80 gives 26.98 % (`journey.spec.ts`).
- Drinks energy: 1760 kcal gives 0.2286 kg at 7700 kcal per kg (`drink-energy.spec.ts`).
- Default energies per 100 ml (water 0, coffee 0 per cup, soda 42.4, beer 43, wine 68, spirits 237.5) are restated in contracts and checked by the agreement test.

### Live verification against the test database

The private API ran on port 3100 against `lifeos_test` and the web server on port 5174. The data was 244 days written through `PUT /api/days/:date`: weights from 111.5 kg on Mon 2 Mar 2026 down to 101 kg on Fri 13 Nov 2026, drinks every day, and evenings out over the last 90 days. The goals were 14 units a week, 25 km of running, a weight plan of 111.5 kg on 2026-03-02 → 80 kg on 2028-06-30, and −0.3 kg/week. Requests and responses (long arrays shortened):

- `GET /api/weights?from=2026-11-01&to=2026-11-13` → 200 `{"weights":[{"date":"2026-11-01","weightKg":101.1},{"date":"2026-11-03","weightKg":100.8}, … ,{"date":"2026-11-13","weightKg":101}]}` (9 weights).
- `GET /api/weights?from=2016-11-14&to=2026-11-13` → 200, 176 weights, first `{"date":"2026-03-02","weightKg":111.5}`.
- `GET /api/weights?from=2016-11-13&to=2026-11-13` (3653 days) → 200; `from=2016-11-12` → 400 `{"error":{"code":"validation_failed","message":"The request is invalid","issues":[{"path":"to","message":"the range must cover at most 3653 days"}]}}`.
- `GET /api/weights?from=2026-11-13&to=2026-11-01` → 400, issue `{"path":"to","message":"must not be before from"}`.
- `GET /api/weight-plan` → 200 `{"plan":{"startDate":"2026-03-02","startWeightKg":111.5,"targetDate":"2028-06-30","targetWeightKg":80},"points":[{"date":"2026-03-02","fastKg":111.5,"slowKg":111.5,"middleKg":111.5},{"date":"2026-03-09","fastKg":111.0028,"slowKg":111.3877,"middleKg":111.1952}, … ,{"date":"2028-06-30","fastKg":80,"slowKg":80,"middleKg":80}],"journey":{"startDate":"2026-03-02","startWeightKg":111.5,"latestDate":"2026-11-13","latestWeightKg":101,"targetWeightKg":80,"progress":0.3333},"status":{"date":"2026-11-13","weightKg":101,"fastKg":96.7749,"slowKg":106.3408,"position":"inside","requiredKgPerWeek":-0.2471}}` (123 weekly points; the last one is the target date). The pace needed is (80 − 101) kg over the 85 weeks from today to the target date.
- `GET /api/weeks?from=2026-W44&to=2026-W46` → 200, three weeks:

  | Week | Units | kcal | kg equivalent | Weight change | Logged days | Compared span |
  | ---- | ----- | ---- | ------------- | ------------- | ----------- | ------------- |
  | W44  | 17.56 | 2,005 | 0.2604 | −1 kg   | 7 | Oct 26 – Nov 1, complete |
  | W45  | 12.43 | 1,385 | 0.1799 | −0.4 kg | 7 | Nov 2 – Nov 8, complete |
  | W46  | 1.97  | 355   | 0.0461 | +0.3 kg | 5 | Nov 9 – Nov 13 (5 days), in progress |

- `GET /api/weeks?from=2024-W46&to=2026-W46` → 400, issue `{"path":"to","message":"the range must cover at most 104 weeks"}`.
- `GET /api/weeks/2026-W46?through=2026-11-12` → 200, `"comparison":{"from":"2026-11-09","to":"2026-11-12","days":4,"complete":false,"current":{"alcoholUnits":0,"drinksKcal":0,"weightChangeKg":0.4,"loggedDays":4},"previous":{"isoWeek":"2026-W45","from":"2026-11-02","to":"2026-11-05","alcoholUnits":1.9725,"drinksKcal":354.92,"weightChangeKg":0,"loggedDays":4},"changes":{"alcoholUnits":-1.9725,"alcoholUnitsFraction":-1,"drinksKcal":-354.92,"weightChangeKg":0.4,"loggedDays":0}}`: Monday to Thursday against Monday to Thursday of the previous week.
- `PUT /api/goals` with `targetWeightDate` 2026-03-01 before `planStartDate` 2026-03-02 → 400, issue `{"path":"targetWeightDate","message":"must be after planStartDate"}`.
- `PUT /api/goals` with `weeklyRunningKm` 25.55 → 400 `"must be a multiple of 0.1"`; with 300.1 → 400 `"Too big: expected number to be <=300"`; with 25 → 200, echoed back by `GET /api/goals`.

Afterwards every seeded day was cleared and the goals reset to empty: `lifeos_test` holds no logged day, no weight and no goal.

### In the browser

Headless Microsoft Edge 157 against the private servers:

- Today recap: "This week · Mon–Fri vs last week"; Weight journey 33.3 % with "111.5 → 101 → 80 kg"; "2 of 14 units", "12 units left"; Alcohol −3.9 units · −66.7 % against 5.9 units last week; Drinks energy "355 kcal · 0.05 kg", −430 kcal; Weight change +0.3 kg; Logged days 5, 0 days.
- Body: "101 kg", −0.1 kg, "since Thu 12 Nov"; status "Inside the corridor", fast path 96.77 kg, slow path 106.34 kg, pace needed −0.25 kg/week, target "80 kg by Fri 30 Jun 2028". 30D, 90D and 1Y end today; All runs from 2 Mar 2026 to 30 Jun 2028.
- Drinks: 12 weeks W35–W46 with the 14-unit limit line (5 of the 12 weeks over it); kcal per week; 30 days of water and coffee.
- Social: 12 evenings out, newest first, from Fri 6 Nov back to Fri 4 Sep.
- Layout: at 390×844 every page is exactly 390 px wide (Today, Body, Drinks, Social); no horizontal scroll.

### Screenshots

In `docs/reports/0007-weekly-recap-and-charts/`:

| File                          | Content                                                    |
| ----------------------------- | ---------------------------------------------------------- |
| `today-recap-desktop.png`     | "/" at 1440×900 with the recap, 37 weeks of sample data    |
| `body-1y-desktop.png`         | Body at 1440×900, 1Y, corridor, target line, journey start |
| `drinks-desktop.png`          | Drinks at 1440×900                                         |
| `social-desktop.png`          | Social at 1440×900                                         |
| `goals-panel-desktop.png`     | Goals panel over the Body page, 1440×900                   |
| `today-mobile.png`            | "/" at 390×844                                             |
| `body-mobile.png`             | Body at 390×844, 1Y                                        |
| `weight-chart-closeup@2x.png` | Weight chart, 1Y, at device scale factor 2                 |
| `body-all-desktop.png`        | Extra: Body, All: the whole plan up to the target date     |
| `sleep-desktop.png`           | Extra: a Garmin area page                                  |
| `style-guide-charts.png`      | Extra: the Charts section of the style guide               |

### Other criteria

- ADR-0011 compared programmatically with the text of the spec after the single substitution "k = 3" → "k = 1.5": identical.
- Style guide: section "Charts" (LineChart with band, reference, annotation and last point; LineChart below two points; BarChart with limit, small, and empty; ProgressBar default, over and unknown; DeltaBadge; KpiStrip; PageHeader; EmptySurface; RecordList). The style-literal guard passes.
- No comment in hand-written files and no instruction file. New dependencies are only the six allowed packages, pinned exactly and in apps/web only. No file mentions the tools used to produce the code. On the Git rule, see Deviation 8.

## Commands

- `npm run build`, `npm run lint`, `npm run format:check`, `npm run test`, `npm run test:integration`.
- `npm run db:up`: the database containers had stopped (exit 255) shortly before the session, so the integration tests could not connect.
- Private API: `node dist/main.js` in `apps/api` with `API_PORT=3100` and `DATABASE_URL` pointing to `lifeos_test`.
- Private web server: `npx vite --port 5174 --strictPort` in `apps/web` with `API_PORT=3100`.
- Seeding, the live requests and the cleanup: Node.js scripts and curl, kept outside the repository.
- Screenshots and measurements: headless Microsoft Edge 157 driven through its DevTools protocol by a Node.js script outside the repository.
- At the end, the private API, the web server and the browser were stopped. Nothing listens on 3100 or 5174. The processes on 5173 and 3000 were not touched (see Deviation 7).

## Changes

### Part A — API and contracts

- `packages/contracts`: goals (`weeklyRunningKm` 0.0 to 300.0 with one decimal, `planStartDate`, `planStartWeightKg`); drink energies, `COFFEE_KCAL_PER_CUP`, `KCAL_PER_KG_BODY_WEIGHT`; day totals `drinksKcal` and `drinksBodyWeightKg`; week progress `drinksEnergy` and `comparison` (span, current, previous, changes); `weightsResponse`, `weightPlanResponse` (plan, points, journey, status); range limits `WEIGHT_RANGE_MAX_DAYS` 3653 and `WEEK_RANGE_MAX_WEEKS` 104.
- Domain: `day/drink-catalog.ts` and `drink-energy.ts`, `day-totals.ts`, `goals/goals.ts` (target date after plan start), `goals/weekly-progress.ts` (like-for-like comparison), `weight/weight-plan.ts`, `corridor.ts` (`CORRIDOR_STEEPNESS = 1.5`), `journey.ts`, `plan-status.ts` (inside, ahead, behind; pace needed from today to the target date with the latest weight), all with tests.
- Prisma: `schema.prisma` and the migration `20261112145248_weight_plan_and_running_goal` (new goal columns with check constraints).
- Application: `list-weights.ts`, `get-weight-plan.ts`, `list-week-progress.ts`, `get-week-progress.ts` (`through`), `week-loading.ts`, `day-date.ts`, repository interfaces.
- Infrastructure: Prisma day-log and goals repositories, with the integration spec.
- Interface: `GET /api/weights`, `GET /api/weight-plan`, `GET /api/weeks`, `GET /api/weeks/:isoWeek?through=`, goals mapping, contract pipes, HTTP tests, the contracts agreement test.

### Part B — Charts (`apps/web/src/ui/charts`)

`chart-geometry.ts` (the only place d3 is called; a lint rule forbids d3 elsewhere in apps/web), `use-chart-width.ts`, `use-active-point.ts` (one focusable `role="slider"` per chart: pointer, arrow keys, Home and End, `aria-valuetext` with date and value), `ChartFrame.tsx`, `ChartAxes.tsx`, `LineChart.tsx` and `line-chart-model.ts`, `BarChart.tsx` and `bar-chart-model.ts`, `ProgressBar.tsx`, `charts.module.css`, tests. Also in `ui`: DeltaBadge (extracted from KpiCard), KpiStrip, PageHeader, EmptySurface, RecordList, LinkButton; TextField type "date"; optional SidebarSection label; Brand link.

In the last phase, after reviewing the screenshots: the line chart's reference label now sits at the left end of the line, because the latest point and its dashed marker are always at the right edge. The bar chart's limit label stays on the right. A narrow time axis now always gets at least two labels; before, 1Y at 390 px showed only "Jan 2026".

### Style layer

Chart tokens (heights, axis sizes, point and marker radii, bar radius and maximum, hatch step, tick spacing, progress height; colors for strong line, band fill and hatch, reference, progress track, fill and over). Formats with tests: `formatKilocalories` ("1,760 kcal"), `formatPercentage` ("27 %", "26.9 %"), `formatWeeklyWeightChange` ("−0.41 kg/week"), `formatWeightPath`, the changes of units, kcal, percent and days, and date formats (weekday, day and month, month and year, long date, day range, weekday span). The true minus sign (`MINUS_SIGN`) is used everywhere, including the existing weight change.

### Part C — Weekly recap on Today

`features/today/week-recap.ts` (with tests) and `WeekRecap.tsx`: the compared span, the journey and alcohol progress bars, and four figures with delta badges. The week is asked `through` the selected day. "Edit goals" opens the goals panel.

### Part D — Area pages and navigation

- `features/areas/`: `BodyPage.tsx` and `body-view.ts` (periods, chart, header, status), `DrinksPage.tsx` and `drinks-view.ts`, `SocialPage.tsx` and `social-view.ts`, `GarminPage.tsx`, `AreaPage.tsx`, `LoadFailure.tsx`, `areas.module.css`, tests (`body-view.test.ts`, `drinks-view.test.ts`, `area-pages.test.tsx`).
- `app/`: `paths.ts`, `AreaRoute.tsx` (an unknown area goes to "/"), `routes.tsx` (`/areas/:area`), `AppSidebar.tsx`. The sidebar has a "Today" row above "Areas" with the linear home icon, active on "/". Area rows are links, active on their page. The brand links to "/", and "Settings" opens the goals panel. Route tests cover all of this, including the narrow drawer.

### Part E — Goals panel

`features/goals/`: `GoalsPanel.tsx`, `goals-draft.ts`, `use-goals-entry.ts`, `GoalsPanelProvider.tsx` (`useOpenGoals`), tests. Autosave was moved to `features/autosave/` and is now shared with the entry panel.

### Data layer

Endpoints and hooks for weights, the weight plan, week ranges, the week `through` a day, and saving goals; `history-ranges.ts`; calendar helpers (`daysBetween`, `weekStartOf`, `isoWeekStart`, `addWeeks`). A saved day refreshes weights and the plan; saved goals refresh the week and the plan.

### Tests and documents

`test/fake-api.ts` (new routes), `test/week-fixtures.ts`, `test/weight-plan-fixtures.ts`. Documents: `docs/specs/0007-weekly-recap-and-charts.md` (with the plan approval), `docs/decisions/ADR-0011-charts-and-weight-plan.md`, this report and its eleven images. `docs/reports/0007-progress.md` was maintained and is now deleted.

## Deviations

1. **Week comparisons are like for like (approved answer 4).** While a week is in progress, Monday to the selected day is compared with Monday to the same weekday of the previous week. A complete week is compared with the complete previous week. The recap shows the span ("Mon–Thu vs last week"). For this, `GET /api/weeks/:isoWeek` accepts an optional `through` date and returns a `comparison` object.
2. **First reconstruction after a context reset (during Phase 2).** The progress file recorded Phase 1 as the last completed phase and said the API did not compile. In fact the repository already held the whole of Phase 2. The API built, the API and contracts tests passed, and the migration had been applied to `lifeos_test`. Four API files were not formatted; they were formatted on resume. The web app did not compile yet because two test files used the old shapes; that was fixed in Phase 3.
3. **Second reconstruction (at the start of Phase 7).** Build and tests matched the progress file except the web count: 483 tests instead of 482. Phase 7 had started after the file's last update: `body-view.ts` existed without page or tests, `GARMIN_LATER` was exported, and `formatLongDate` had been added with one test. Work continued from there. The 30D, 90D and 1Y ranges of `body-view.ts` covered one day too many; they now cover exactly 30, 90 and 365 days ending today.
4. **The full numbered list of plan choices is not reproduced.** It was presented before the resets, and only its summary survived in the progress file. The implementation follows that summary and the approval appended to the spec.
5. **Default period of the Body chart is 90D.** The spec does not name one; 90D shows enough weights to read the trend inside the corridor. 1Y and All also widen the scale to the target line; 30D and 90D do not, so short-term changes stay readable.
6. **Three refinements after the screenshot review**, beyond the list of the spec: the line chart's reference label is at the left (see Part B); a time axis always has at least two labels; the water chart's zero tick reads "0" instead of "0 cl". Each has a test, except the zero tick, which is a one-line tick formatter on the Drinks page.
7. **Database containers.** At the start of the session the PostgreSQL and Adminer containers had exited, so the integration tests could not connect. I started them with `npm run db:up`. At the end I stopped them, then noticed that an API had been started on port 3000 at 05:14, during the session, by someone else; it relies on the database. To avoid breaking a process I did not start, I started the containers again. They are running now.
8. **One Git command was attempted and refused.** While running the chart tests, I mistakenly added `git stash` to a command. The environment refused the command before anything ran, so no Git command was executed. I re-ran the tests without it.
9. **Edge executable.** The usual `Microsoft\Edge\Application` folder had no `msedge.exe` (an update in progress, most likely). The screenshots used `Microsoft\EdgeCore\157.0.4341.46\msedge.exe` with a temporary profile outside the repository.

## Proposals for later specs

1. Split the bundle (the style guide and the area pages are natural chunks) to return under 500 kB.
2. Use an en dash in time ranges ("22:00–02:30"), like the other ranges of the style layer; `formatTimeRange` still uses a spaced hyphen.
3. On the Body page, offer to extend 1Y beyond today to show where the corridor heads (the approval keeps it ending today).
4. Integer-only ticks for counts (coffee cups) on small charts with low values.
5. A weekly running bar chart on the Activity page once Garmin data exists, with the stored weekly running goal as its limit line.
6. Give the status card a subtle tone for "ahead" and "behind" once a design token for it exists.

## Open questions

1. The development database `lifeos` does not have the migration `20261112145248_weight_plan_and_running_goal`. The API on port 3000 therefore answers 500 on `GET /api/goals`, while other routes work. I did not apply the migration, since it changes real data. To apply it: `npx prisma migrate deploy` in `apps/api`. Restart the API on port 3000 too if it was built before this task's last changes.
2. Should the database containers be left running at the end of a verification, or returned to the state they were found in? This time they were left running because of the API on port 3000 (Deviation 7).
