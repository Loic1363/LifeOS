# Report 0009 — Polish: layout, charts, projection, typeface and error pages

## Status

Complete. Every acceptance criterion is met. The plan was approved with five answers and one addition (the weight line turns red outside the corridor), all implemented. The work ran in one session without a context reset. Two things need your attention (Open questions 1 and 2): the API that was running on port 3000 stopped during the session, and the development database still holds the previous demo data.

## Results

### Checks

| Command                    | Result                                                   |
| -------------------------- | -------------------------------------------------------- |
| `npm run build`            | passes                                                   |
| `npm run lint`             | passes, no error and no warning                          |
| `npm run format:check`     | passes                                                   |
| `npm run test`             | contracts 5 files / 80 tests, api 39 / 653, web 31 / 607 |
| `npm run test:integration` | 3 files / 25 tests                                       |

Before the task: contracts 4 / 75, api 32 / 569, web 29 / 538, integration 3 / 24.

The production script is 644.35 kB (199.47 kB gzipped). The bundler still prints its notice about chunks over 500 kB. The three Onest faces weigh 14.7 to 15.4 kB each, about the same as the Plus Jakarta Sans files they replace.

### Layout at 1920×1080 (measured)

Measured in the browser on the content frame and on the page inside it:

| Page        | Main area    | Content     | Gutter | Unused beside the content |
| ----------- | ------------ | ----------- | ------ | ------------------------- |
| Today       | 232 → 1920   | 264 → 1888  | 32 px  | 0 px                      |
| Body        | 232 → 1920   | 264 → 1888  | 32 px  | 0 px                      |
| Drinks      | 232 → 1920   | 264 → 1888  | 32 px  | 0 px                      |
| Style guide | 232 → 1920   | 264 → 1888  | 32 px  | 0 px                      |
| Not found   | 232 → 1920   | 264 → 1888  | 32 px  | 0 px                      |

Before the task, Today ran from 256 to 1376 px and left 544 px empty on the right. Content is limited to 1760 px and centered from a viewport of 2056 px on. At 390×844, Today, Body and Drinks are exactly 390 px wide (no horizontal scroll).

Layout tokens:
- Gutters are 16 px below 768 px, 24 px from 768 px and 32 px from 1600 px.
- Breakpoints: narrow 768, split 1280, wide 1600.
- Content maximum: 1760 px.

The shell computes a `data-width` attribute (compact, split, wide) from these tokens. Body and Drinks switch to two columns (2fr / 1fr) from 1280 px. The KPI cards, recap figures and day cards use `auto-fit` with minimum widths: at 1920 px the seven day cards stand in one row, and at 1440 px in five and two.

### Trend and projection (ADR-0013)

Tested in `apps/api/src/domain/weight/trend.spec.ts`, `plan-position.spec.ts` and `forecast.spec.ts`:

- **Known inputs:**
  - A straight line losing 0.1 kg a day gives −0.7 kg/week and a fitted value of 100 kg at the latest weight.
  - Noisy weights 101, 100.4, 100.6 and 99.8 kg, one week apart, give −0.34 kg/week and a fitted value of 99.94 kg.
- **Window and minimums:**
  - The window covers the 28 days ending at the latest weight, and a weight older than that is ignored.
  - 3 weights do not give a trend; 4 do.
  - A span of 13 days does not give a trend; 14 days do.
- **Projected date:**
  - It is the first whole day the fitted line reaches the target: 200 days for 100 → 80 kg at −0.1 kg a day.
  - It is absent when the slope goes away from the target, when the trend is flat, without a target, and when the target is more than a century away.
  - It is the latest weight date when the fitted line is already on the target.
- **Points:**
  - They run from the window start through the latest weight date, then weekly to the projected date.
  - They stop at 52 weeks (54 points) when the target is further away or never reached.
- **Positions:**
  - A projected date 15 days early is ahead; 14 days early, on the target date or 14 days late is on track; 15 days late is behind.
  - Without a projected date the position is behind, without a trend it is no trend, and without a plan it is null.
- **HTTP:**
  - `GET /api/weight-plan` with 14 weights losing 0.1 kg a day returns −0.7 kg/week, projected date 2027-05-30, 94 days before the target date, position "ahead".
  - The first point is the window start at 102.7 kg and the last point is 80 kg.

### Weight line outside the corridor (approval addition)

`apps/web/src/ui/charts/corridor-segments.ts` splits the weight line where it crosses the band. The crossing points are interpolated linearly between weights and between the band's weekly points. The colour also changes exactly on the plan start and target dates. Tests in `corridor-segments.test.ts` cover:
- a line entirely inside (one normal segment)
- entirely above (one outside segment)
- crossing twice, split at day 0.666667 and day 3.333333 at exactly 100 kg
- below the band, and crossing a sloping edge
- days before the plan start (normal colour, red from the start day at the interpolated 117.333333 kg)
- days after the target date, and no band at all

`charts.test.tsx` checks that the outside parts carry the outside colour, that the tooltip of a measured day above the band reads "Above corridor", and that the line keeps one colour unless the chart asks for this marking. The colour is the chart token `outsideCorridor`, which takes the value of the negative delta text (#b42318).

The demo plan starts today, so the demo weights never leave the corridor and the Body All screenshot shows no red. As agreed, I added extra screenshots with the same weights and a plan from 2025-10-20 at 111.5 kg to 2027-10-20 at 80 kg (`body-all-outside-corridor-1920.png`, `body-1y-outside-corridor-1920.png`). The line is red above the slow curve for most of the year and dark where it dips back inside.

### Cursor day by day (Part B)

On 30D and 90D the chart has one stop per calendar day. Tests:
- A 7-day period with 3 weights reads, from Home to End: "Sun 8 Nov 2026: No weigh-in", "Mon 9 Nov 2026: 101 kg", "Tue 10 Nov 2026: No weigh-in", and so on through Saturday.
- Each measured day carries a 2 px point.
- On the Body page, 90D has `aria-valuemax` 90, and the day before the latest weight reads "No weigh-in" in the tooltip.

1Y and All keep moving between measured points. The middle line of the corridor is gone. The dashed dark projection appears in 1Y and All only.

### Drinks statistics (Part D)

Tested in `drink-statistics.spec.ts` (19 tests), the HTTP spec (4) and the integration spec (1):
- Days since the last alcoholic drink: 11, 0 on the same day, 517 days when the drink is older than the loaded months, absent when none was ever logged.
- **Alcohol-free days count only logged days.** The empty 3 November in the test is not counted: 4 logged days and 3 alcohol-free in the month.
- The month is compared like for like: 1–13 Nov against 1–13 Oct. 31 March is compared with 1–28 February (29 in 2028), and January with December.
- Alcoholic kcal (servings containing alcohol), beer kcal since 1 January, and the change fraction (null after a month without alcohol).

### No floating-point noise

`apps/api/src/interface/response-precision.spec.ts` loads the whole demo data set (367 days) into the fake repositories through the seeding use cases, then calls 11 GET routes. Every number must have at most 6 decimals, and at most 3 for weight fields. No body may contain a run of 7 decimals or an exponent. `rounding.spec.ts` checks −0.4000000000000057 → −0.4 and −1.42e-14 → 0, never −0. Live, `GET /api/weeks/2026-W46` now answers `"changeKg":-0.8,"differenceKg":-0.4`, and `"bodyWeightKg":0.10099` instead of 0.10098961038961038.

### Live routes against `lifeos_test`

A private API ran on port 3100 against `lifeos_test` and a web server on 5174. `lifeos_test` was seeded through `PUT /api/days/:date` and `PUT /api/goals` with the generator's data for today (367 days, demo goals). Requests and responses, shortened:

- `GET /api/weight-plan` → 200:
  - `corridorToday: null`: the plan starts today.
  - `status.requiredKgPerWeek: -0.403`, `journey.progress: 0.333333`.
  - `trend`: `{"position":"ahead","kgPerWeek":-0.637,"projectedDate":"2027-07-04","daysFromTargetDate":-132}`, 36 points from `{"date":"2026-10-17","weightKg":103.663}` and `{"date":"2026-11-13","weightKg":101.205}` to `{"date":"2027-07-04","weightKg":79.991}`.
  - Corridor points are rounded: `{"fastKg":100.233,"slowKg":100.824,"middleKg":100.529}`.
- `GET /api/weight-plan` after `PUT /api/goals` with a plan from 2025-10-20 → 200, `"corridorToday":{"date":"2026-11-13","fastKg":89.184,"slowKg":100.426}`, trend 108 days early.
- `GET /api/drink-statistics/2026-11-13` → 200 `{"lastAlcoholicDrink":{"date":"2026-11-13","daysSince":0},"month":{"from":"2026-11-01","to":"2026-11-13","loggedDays":13,"alcoholFreeDays":11,"alcoholUnits":7.45605,"alcoholicKcal":680.7,"alcoholicBodyWeightKg":0.088403},"previousMonth":{"from":"2026-10-01","to":"2026-10-13","alcoholUnits":18.7782},"changes":{"alcoholUnits":-11.32215,"alcoholUnitsFraction":-0.602941},"beerSinceNewYear":{"from":"2026-01-01","to":"2026-11-13","kcal":46096,"bodyWeightKg":5.986494}}`.
- `GET /api/drink-statistics/2026-03-31` → 200, previous month `2026-02-01` to `2026-02-28` (clamped), last drink on 2026-03-28, 3 days before.
- `GET /api/drink-statistics/2026-11-14` → 400 `{"path":"date","message":"must not be in the future"}`; `/2026-02-30` → 400 `"must be an existing calendar date"`.
- `GET /api/weeks/2026-W46?through=2026-11-13` → 200, `"weight":{"startWeightKg":101.8,"endWeightKg":101,"changeKg":-0.8,"targetChangeKg":-0.4,"differenceKg":-0.4}`.
- `GET /api/days/2026-11-07` → 200, totals rounded (`"alcoholUnits":0,"drinksKcal":0`).
- With the API stopped, the web server's proxy answered 502 and the app showed "LifeOS can't reach its server".

Afterwards every day from 2025-10-20 to 2026-11-13 was cleared with `PUT {}` and the goals reset to empty. `lifeos_test` holds no logged day, no weight and no goal.

### Typography and contrast (Part F)

- **Tabular figures:** Onest 5.3.1 supports them. Its GSUB table lists `calt ccmp locl pnum tnum`, read from the font file. The existing `font-variant-numeric: tabular-nums` declarations keep numbers aligned.
- Onest is self-hosted with weights 400, 500 and 600, the weights used before. The type scale keeps its sizes; after review no line height needed changing.
- Text colours, contrast against the surfaces they are used on:

| Token     | Old     | New     | On white (raised) | Lowest surface checked             |
| --------- | ------- | ------- | ----------------- | ---------------------------------- |
| secondary | #5c5c5c | #4d4d4d | 6.69 → 8.45       | hover #f0f0f0: 5.87 → 7.42         |
| muted     | #6b6b6b | #5c5c5c | 5.33 → 6.69       | hatch line #f0eff0: 4.65 → 5.83    |

The neutral delta badge text follows the secondary colour. The contrast tests pass (AA 4.5:1 on every surface of each usage).

### Today fixes and badge review (Part E)

| Place                         | Before                                                                 | Now                                                                 |
| ----------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Recap · Weight change         | value −1.4 kg plus a badge subtracting last week's change ("— 0 kg"; in a test, "+7.3 kg" shown as negative) | the week's change itself, coloured by the goal direction, "−1.4 kg last week" below, no badge |
| KPI · Mood · Energy, nothing logged | "– mood – energy" and "Not logged"                                | "Not logged" in the figure's place, muted                           |
| KPI · Weight, nothing logged  | "–" and "Not logged"                                                  | "Not logged" in the figure's place, the same way                    |

Kept, because each compares two values, not two changes:
- the Weight KPI badge (change since the previous weight)
- the alcohol KPI badge (units left or over)
- the recap Alcohol badge (units and percent against the same days of last week)
- the recap Drinks energy badge (kcal)
- the recap Logged days badge (days)
- the Body header badge

The new Drinks card "Alcohol this month" has one badge: the change in units against the same days of the previous month, good when lower.

### Error pages (Part G)

The glyph is Solar **BoldDuotone `ghost`** (`@solar-icons/react/bold-duotone/ghost`), 40 px. Its body uses the new token `illustration.tone` (#dcdcdc, opacity 1) and its eyes `illustration.detail` (near-black), as approved.

- **Not found:** "Page not found", "There is nothing at this address in LifeOS." and "Go to Today". It answers every unknown route and `/areas/<unknown>`.
- **Unexpected error:** "Something went wrong" with "Reload", wired as the `errorElement` of a pathless route around every page, so it shows inside the shell. The technical details (stack) are folded in a `<details>` and only given in development (`import.meta.env.DEV`). The root route has the same page as a fallback without the shell, for an error in the shell itself.
- **API unreachable:** "LifeOS can't reach its server", "Check that the LifeOS server is running, then try again." and "Retry". The layout watches the query cache for `ApiUnreachableError`; Retry refetches the failed queries and the page comes back.

Route tests cover all three, inside the shell, plus details hidden outside development and the return after Retry. The style guide has a "States" section with the three.

### Demo data (Part H)

The last 7 days are always weighed, at the trend plus 0.05 to 0.35 kg. Days −6 to −1 therefore stay above 101 kg and come down unevenly; the last day stays exactly 101 kg. For today 2026-11-13 the final week reads 101.9, 101.8, 101.6, 101.6, 101.5, 101.4 and 101 kg; before, 9 Nov already read 101 and 10–12 Nov had no weight. The tests check, for four todays: all 7 days weighed, the 6 days before today above 101, the first three days heavier on average than the last three, and at least 4 distinct values.

### Screenshots

In `docs/reports/0009-polish/`, taken with the test data:

| File                                  | Content                                                              |
| ------------------------------------- | -------------------------------------------------------------------- |
| `today-1920.png`                      | Today at 1920×1080                                                   |
| `body-90d-1920.png`                   | Body, 90D, point markers, status card                                |
| `body-all-1920.png`                   | Body, All: corridor from today, dashed projection to Jul 2027        |
| `drinks-1920.png`                     | Drinks: charts and the statistics column (1920 wide, 1142 px tall)   |
| `not-found-1920.png`                  | `/nowhere`                                                           |
| `api-unreachable-1920.png`            | `/` with the API stopped                                             |
| `today-1440.png`, `body-1440.png`     | 1440×900                                                             |
| `today-mobile.png`, `body-mobile.png`, `drinks-mobile.png` | 390×844, full height                            |
| `status-card@2x.png`                  | Status card, device scale factor 2                                   |
| `body-all-outside-corridor-1920.png`  | Extra: All with a plan from 2025-10-20, red outside the corridor     |
| `body-1y-outside-corridor-1920.png`   | Extra: the same in 1Y, extended 13 weeks ahead                       |
| `status-card-corridor-today@2x.png`   | Extra: status card with the "Corridor today 89.2–100.4 kg" row       |
| `style-guide-1920.png`, `style-guide-charts-1920.png`, `style-guide-states-1920.png` | Extra: style guide, Charts and States sections |

At 1440 px every status row stays on one line. Measured: headline, labels and values all one line each, including "Jul 2027 · 4 months early".

### Other criteria

- ADR-0012 and ADR-0013 were compared with the blocks of the spec: identical. ADR-0007's status line is exactly the given sentence; nothing else changed. ideas.md contains the Part I sections verbatim, under "Confirmed modules (planned)".
- Style guide:
  - Typography text names Onest.
  - New groups: Layout (gutters and breakpoints), Illustration colours, chart swatches (dashed projection, weight outside the corridor), "KpiCard · not logged", and the States section.
  - Charts section: the main LineChart shows the corridor, the red parts, the projection and the target; there is a new day-by-day LineChart and a large BarChart; the KpiStrip shows the coloured weight change.
  - The style-literal guard passes.
- No comments in hand-written files (scan for `//` and `/*`: only a regular expression and a glob pattern match). No Git command was run. The only dependency change is `@fontsource/onest` 5.3.1 added exactly and `@fontsource/plus-jakarta-sans` removed. No instruction file addressed to development tools, and no file mentions the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format`, `format:check`, `test`, `test:integration`, and per-workspace `npx vitest run`, `npx tsc --noEmit`, `npx eslint`.
- `npm uninstall @fontsource/plus-jakarta-sans -w @lifeos/web`, `npm install @fontsource/onest@5.3.1 --save-exact -w @lifeos/web`.
- Before the plan:
  - read-only `curl` to the API already running on 3000 (development database)
  - screenshots of the web server already on 5173
  - `npm pack @fontsource/onest` into a scratch folder to read the font's feature table
- Verification:
  - `API_PORT=3100 DATABASE_URL=…/lifeos_test node dist/main.js` in `apps/api`, and `API_PORT=3100 npx vite --port 5174 --strictPort` in `apps/web`
  - Node.js scripts outside the repository for seeding, live requests, cleanup, and screenshots with headless Microsoft Edge 157 (`EdgeCore\157.0.4341.46`) through its DevTools protocol
  - both private servers stopped at the end
- The database containers were running at the start and are still running.

## Changes

### Documents and dependencies
`docs/specs/0009-polish.md` (verbatim, with the approval), `docs/decisions/ADR-0007-design-system.md` (status line), `ADR-0012-typeface.md`, `ADR-0013-weight-trend.md`, `docs/ideas.md`, `apps/web/package.json`, `package-lock.json`.

### Contracts (`packages/contracts`)
- `weight/weight.ts`: `PLAN_POSITIONS`, `TREND_WINDOW_DAYS`, `TREND_MIN_WEIGHTS`, `TREND_MIN_SPAN_DAYS`, `PLAN_POSITION_TOLERANCE_DAYS`, `PROJECTION_MAX_WEEKS`, `weightTrendSchema`, `projectionPointSchema`, `corridorTodaySchema`; the weight plan response gains `trend` and `corridorToday`.
- `drinks/drink-statistics.ts`: the statistics response. Tests for both.

### API
- **Domain:**
  - `numbers/rounding.ts`
  - `weight/trend.ts`, `plan-position.ts`, `forecast.ts`
  - `weight/corridor.ts` (`corridorOn`)
  - `day/drink-statistics.ts`
  - with tests
- **Application:**
  - `weight/get-weight-plan.ts` loads the 28-day window and returns the forecast and the corridor of today
  - `drinks/get-drink-statistics.ts`
  - `day-log-repository.ts` gains `findLastAlcoholicDrinkOnOrBefore`
  - `demo/demo-weight.ts` and its tests
- **Infrastructure:** `prisma-day-log-repository.ts` implements the new method on `drink_serving` (alcoholic types, ABV above 0), with an integration test.
- **Interface:**
  - `precision/response-precision.ts` (weights 3 decimals, quantities 6), applied in `day/day-response.ts`, `goals/goals-mapping.ts`, `weight/weight-response.ts` and `drinks/drink-statistics-response.ts`
  - `drinks/drink-statistics.controller.ts` and `drinks.module.ts`, wired in `app.module.ts`
  - `GET /api/drink-statistics/:date`
  - tests: `contracts-agreement.spec.ts` extended, `response-precision.spec.ts`, controller specs updated to the rounded values
- **Tests:** `test/fake-day-log-repository.ts`.

### Web
- **Style:**
  - `fonts.ts` (Onest)
  - `tokens/scale.ts`: font family, `contentMax` 1760, `gutterPx`, breakpoints split and wide, media queries, `stateGlyph`, `stateText`, `dotRadius`
  - `themes/light.ts` and `tokens/theme.ts`: text colours, `illustration`, chart `projectionColor`, `projectionDash`, `outsideCorridor`
  - `custom-properties.ts`: `--gutter-*`
  - `format/quantities.ts`: `formatWeightRange`, `formatDateDifference`
  - tests
- **UI:**
  - `AppShell` (content frame, `use-width-class.ts`)
  - charts: `corridor-segments.ts`, `line-chart-model.ts` (stops, dots, projection tone, outside segments), `LineChart.tsx` (`cursor`, `markOutsideBand`, `missingValueText`), `ChartFrame.tsx` (tooltip note), `chart-geometry.ts` (calendar days), `BarChart.tsx` (size lg), CSS
  - `KpiCard` (placeholder), `KpiStrip` (tone), `StatePanel`
  - tests
- **Data:**
  - `fetchDrinkStatistics` and `useDrinkStatistics`; a saved day refreshes the statistics
  - `queries/server-reachability.ts`
- **Features:**
  - `areas/`: Body view and page (periods, projection, cursor, status card), Drinks view and page (statistics column), split grid CSS
  - `today/`: recap weight figure, KPI placeholders, auto-fit day cards, no max width
  - `errors/`: `NotFoundPage`, `ErrorPage`, `ServerUnreachablePage`, `error-details.ts`
  - `style-guide/`: the sections listed above, `StateSection.tsx`
  - tests
- **App:** `routes.tsx` (error boundaries, `*`), `RouteError.tsx`, `NotFoundRoute.tsx`, `AreaRoute.tsx` (unknown area → not found), `AppLayout.tsx` (unreachable state), route tests.
- **Tests:** `test/fake-api.ts` (statistics route, trend defaults), `test/weight-plan-fixtures.ts` (`planTrend`, `NO_TREND`, `corridorToday`).

`docs/reports/0009-progress.md` was kept up to date at the end of each of the seven phases and is now deleted.

## Deviations

1. **The projection is anchored on the regression (approval 2).**
   - The trend line is the fitted least-squares line. It is drawn across its 28-day window, from the window start to the latest weight date, then continues forward as one dashed line.
   - The projected date and the position use the fitted line, not the latest weight. The spec said "drawn from the latest point".
   - The API's trend points therefore start at the window start (for example `2026-10-17`, 103.663 kg) before the weekly points from the latest weight date.
2. **`corridorToday` was added to `GET /api/weight-plan`.** The "Corridor today" row needs the corridor on today's date. The existing `status` gives it on the latest weight's date. The field is null unless the plan started before today.
3. **Choices inside the trend rules:**
   - The projected date is the first whole day at or after the crossing.
   - A target more than 36,525 days away counts as never reached.
   - A fitted line already on the target gives the latest weight date.
   - The projection uses the target weight of the goals, so it exists even when the plan is incomplete. The position is then null.
   - Without a projected date the points still run 52 weeks: the line shows where the pace leads, even away from the target.
4. **1Y with a projection that never reaches the target.** Approval 1 extends 1Y to the projected date, capped at 13 weeks. When the projection exists but has no projected date, 1Y extends by the full 13 weeks so that the drawn projection is visible. Without any projection it ends today. All ends at the latest of today, the target date and the last projection point.
5. **Rounding of derived kilograms.** Weight-derived values (changes, differences, corridor, trend, pace, weights) have 3 decimals. The kilogram equivalents of kilocalories (`drinksBodyWeightKg`, `bodyWeightKg`, `alcoholicBodyWeightKg`) have 6, like the kilocalories they come from: with 3, 778 kcal would read 0.101 kg. Fractions (journey progress, alcohol change) have 6. Rounding is done in the interface layer only; the domain keeps full precision.
6. **"Alcoholic" means a serving that contains alcohol** (alcohol grams above 0). The ABV minimum is 0.5 %, so in practice every beer, wine and spirits serving counts.
7. **The status card no longer shows the corridor position.** "Inside / ahead of / behind the corridor" is still in the API (`status.position`) but not on the card, which follows the new design. The two can disagree: in the extra dataset the weight is above the slow curve (corridor "behind") while the 4-week pace arrives 108 days early ("Ahead of plan"). See Open question 3.
8. **Outside-corridor geometry.** The crossings are computed on straight segments between weights and between the band's weekly points. Each segment is then drawn with the same smooth curve as before. The colour changes exactly at the band edge; the curve may bend very slightly differently at a crossing than the uncut line did. This is not visible at the sizes used.
9. **Unreachable state.** It replaces the page inside the shell whenever a query fails with `ApiUnreachableError`. That includes the case where the development proxy answers 5xx without an error body, which the data layer already treats as unreachable. Page-level banners ("Couldn't load …") remain for other failures.
10. **Unknown area** (approval 5): `/areas/<unknown>` shows the not-found page instead of redirecting to Today; the old test was changed accordingly.
11. **Refinements after the screenshot review:**
    - The "Not logged" placeholder was first at display size and too loud; it is now at heading size, muted.
    - Status rows align their label and value on the baseline.
    - The "Weight" KPI uses the same placeholder as Mood · Energy for consistency.
12. **Screenshots taller than the viewport.** For pages longer than the screen, the viewport height was set to the page height before capturing, so the sticky sidebar is drawn along the whole page. `drinks-1920.png` is 1920×1142 and the mobile captures are full height. I added extra screenshots beyond the list (table above).
13. **Seeding `lifeos_test` through the API.** The generator's days carry `abvPercent: null` for alcoholic servings, which the HTTP contract refuses (it expects the field omitted). The seeding script, outside the repository, drops null fields before each `PUT`. `db:seed` is not affected: it writes through the use cases.
14. **The style guide reuses the error pages** from `features/errors` (one feature using another, as Today already does with the entry panel).

## Proposals for later specs

1. Split the bundle (style guide, area pages) to go back under 500 kB; it is now 644 kB.
2. Give the status headline a subtle tone (positive for ahead or on track, negative for behind) through a token.
3. Show the corridor position and the trend together, or explain when they disagree (Deviation 7).
4. A demo option with a plan that starts at the beginning of the demo, so the corridor and the red parts are visible with the demo data.
5. On phones, put the Drinks statistics column above the charts. The spec keeps it below, as the stacked second column.
6. A small script that seeds the test database with the demo data through the use cases, instead of an external script and `PUT` requests.
7. Use an en dash in time ranges ("19:30–23:45"), still pending from Report 0007.

## Open questions

1. **The API on port 3000 stopped during the session.** At the start an API was listening on port 3000 (PID 19164), against the development database. It was no longer listening at the end. I never stopped or restarted it. The likely cause is `npm run build`, which rebuilds `apps/api/dist` (Report 0008, Deviation 1). If you used it, restart it with `npm run dev:api`. The web server on 5173 was not touched and is still running.
2. **The development database holds the previous demo data,** plus a weight of 100 kg today that the generator never wrote (it writes 101 kg). I did not modify it, as the spec requires. To see the new final week of the generator, run `npm run db:seed` and confirm with the database name. This replaces everything, including that 100 kg entry.
3. Is it acceptable that the headline can read "Ahead of plan" while the latest weight lies above the slow curve of the corridor (Deviation 7)?
