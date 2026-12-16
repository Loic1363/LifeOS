# Report 0064 — Insights: My charts

## Status

Done. Every acceptance criterion is met and every check passes.

- **My charts is the third tab of Insights**, at `/statistics/insights/my-charts`. You can create, edit, move and delete charts, and they survive a reload and a restart. The sidebar is unchanged.
- **The four sleep phases are series now**: Light sleep, REM sleep and Time awake join Deep sleep, in All series and in My charts.
- **LifeOS already stored the four phases** for every night, since the first Garmin migration. No sleep migration was needed and there are no past nights to fill.
- **The installation adds one empty table**, `statistics_chart`. Nothing else in the database changes.

I could not check the stored nights on `lifeos` itself, which I did not touch. A night for which Garmin gave no phase shows "No value".

## Checks

All ran on 16 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Contracts: 510 tests (497 before). API: 4850 passed, 2 skipped (4758 and 2 before). Web: 3888 (3810 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 422 tests (410 before). Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data |

The integration tests ran after the last change to the API's code. The 2 skipped API tests are the same as in Report 0063.

## Acceptance criteria

1. **Sleep phases stored and shown, with tests on fixtures.** Nothing called Garmin.
2. **Charts can be created, changed, reordered and deleted.** I stopped the API, restarted the database and started the API again: the list was identical.
3. **Every refused combination is tested in the API and explained in the editor.** A test keeps the rules of both sides equal.
4. **Screenshots** are listed below.
5. **No new dependency; colours and sizes from tokens.** No browser run asked for an outside address.
6. **Build, lint, format:check, test and test:integration pass.**

## What was built

### What each type accepts

| Type | Series | Accepted | Scale |
| --- | --- | --- | --- |
| Lines | 1 to 4 | Any | One labelled axis when the units match, otherwise each line on its own |
| Area | 1 or 2 | Same unit, not Weight or Resting heart rate | One axis from zero |
| Bars | 1 to 4 | Same unit, not Weight or Resting heart rate | One axis from zero |
| Stacked bars | 2 to 4 | Any of the four sleep phases, or Sleep duration with Time awake | One axis from zero |

No series of drinks by type exists, so drinks cannot be stacked.

### The tab

- **Layout.** Two charts per row at 1920 and 1440 px, one at 390 px. At these three widths, titles, buttons, legends and plots have the same place while the values load and once they are shown.
- **Long periods.** Bars thinner than 3 px become one bar per week, then per month, showing the daily average. With the demo data, 120 nights stay daily at 1920 px and become weekly at 390 px.
- **Incomplete nights.** They are left out of the stack and counted in the note under the chart. Pointing at one gives the known phases and "Total, awake included: Missing".
- **Editor.** A series that does not fit stays visible with its reason. A series already ticked stays ticked when the type changes, and Save waits.
- **Moving.** The keyboard focus stays on the chart moved, and its new place is announced.
- **Empty tab.** "Sleep" and "Weight" are added in one click each. After one is added, the other stays on offer until you create a chart of your own.

### Links, before and after the three new series

Demo data on 16 December 2026. The number of link tests goes from 474 to 609. No link was lost and no strength changed.

| Period | Before | After |
| --- | --- | --- |
| 30 days | None | None |
| 90 days | 4 links | The same 4, and more coffee with less light sleep the next night (-0.46) |
| Since the start, 120 days | 6 links | The same 6, and more coffee with less light sleep (-0.46) and less REM sleep (-0.35) the next night |

### Where the phases come from

`docs/garmin/personal-api.md` records the four fields of a night. It cites Garmin's [Swagger document](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/) and marks them "confirmed by probe". I did not open Garmin's site again.

## Deviations and choices

1. **The "Sleep" preset of All series keeps its three series.** "All" includes the three new ones.
2. **A week or a month shows a bar when at least half of its days have a value.** The plan did not give this limit.
3. **An axis never goes above the highest possible value**: 5 for mood and energy, 100 for a score.
4. **A period cut by the start date reads "120 of 365 days"** instead of the longer sentence of the other tabs.
5. **The notes under the charts are shorter than in All series**, so that they fit on two lines on a phone.
6. **All series: the values in the panel of a day moved by about 2 px.** It now shares one component with My charts.
7. **One existing style guide test has a longer time limit.** It draws every section, and the four sample charts I added take it from about 1.5 s to 2.2 s alone; it passed its 5 s limit once in a full run. It now has the limit of the test beside it, which does the same work.

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433 with the demo data, removed after with its volume. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Left running:** nothing. Docker Desktop was stopped when I began, and I stopped it again.

## Screenshots

In `docs/reports/0064-my-charts/`:

| File | Shows |
| --- | --- |
| `charts-1920-default.png`, `charts-1920-dark.png`, `charts-1440-default.png`, `charts-390-default.png` | Sleep, Weight, an area and bars |
| `empty-1920-default.png`, `empty-390-default.png` | The empty tab |
| `editor-1920-default.png`, `editor-390-default.png` | The editor, with the reasons |
| `day-read-1920-default.png` | One night with its total |

## Proposals for later specs

1. Drinks by type (beer, wine, spirits) as series, which could then be stacked.
2. A lighter answer for this tab, without the links, if it feels slow on the Raspberry Pi. On this PC the answer takes about 0.3 s for 120 days.

## Files

New:

- `apps/api/prisma/migrations/20261216210000_statistics_chart`
- API: `domain/statistics/` (`chart-rules`, `statistics-chart`), `application/statistics/` (`manage-statistics-charts`, `statistics-chart-repository`), `prisma-statistics-chart-repository`, `interface/statistics/` (`statistics-charts.controller`, `statistics-charts-response`), and their tests
- Contracts: `statistics/statistics-charts.ts`
- Web, charts: `ui/charts/` (`SeriesChart`, `StrengthSwatch`, `DayPanel`, `series-chart-model`, `day-slots`)
- Web, Insights: `features/statistics/` (`MyChartsPage`, `MyChart`, `ChartEditor`, `ReadyMadeCharts`, `InsightsPeriodFrame`, `my-charts-view`, `chart-draft`, `chart-rules-view`), `data/queries/statistics-chart-queries`
- The spec, ADR-0043, this report and its screenshots

Changed:

- API: `statistic-series`, `daily-values`, `series-wording`, `statistics.module`, `repository.module`, `contract-pipes`, `fresh-start-tables`, `schema.prisma`
- Contracts: `statistics-insights.ts`, `index.ts`
- Web: `InsightsFrame`, `InsightsPage`, `AllSeriesPage`, `insights-tabs`, `insights-period`, `series-catalogue`, routes and paths, `BoardChart`, `overlay-model`, `Checkbox` (an optional description), the statistics endpoints, tokens and both themes, the style guide
- Tests and test helpers of these modules
- Docs: `README.md`, `architecture.md`, `features.md`, `design/visual-reference.md`

No version change. The CHANGELOG is left to the release.
