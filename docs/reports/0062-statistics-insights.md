# Report 0062 — Statistics: Insights page, and map alignment in the Atlas rail

## Status

Done. Every acceptance criterion is met and every check passes.

- **Insights** opens from a new "Statistics" section in the sidebar, in every style. It shows two to four series together, the strongest links, a sentence for the day and one for the week, and the weekday averages.
- **The map on Today** ends exactly on the divider under Weekly targets, on every day that has a map.

Two things to know before you use it on your own data:

- **The links list may stay short or empty for a while.** The rules are strict. In a trial on random series with a first version of these rules, a real link of strength 0.5 was found in 60 % of cases at 90 days, and always at 365 days.
- **I have not measured the speed on the Raspberry Pi.** On this PC, the longest period (365 days) answered in 0.39 s, with 120 days of demo data.

## Checks

All ran on 15 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass. Nothing was listening on 3000, 4000, 4100, 5173 or 5174 before |
| `npm run test` | Passes. Contracts: 492 tests (480 before). API: 4720 passed, 2 skipped (4585 and 2 before). Web: 3762 (3688 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data |

The 2 skipped API tests are the same as in Report 0061.

## Acceptance criteria

1. **The sidebar opens the page in every style.** Tested in Atlas, Classic and Source.
2. **Every series, link, sentence and weekday rule is tested with fixed data.** This includes too little data, eight draws of nineteen random series, series that share only a trend, and series that share only a weekday habit: none of these gives a link.
3. **No request leaves the machine, and nothing computed is stored.** The browser runs listed no outside request. One test checks that the API calls no other address, another that only reading methods are used.
4. **Screenshots** are listed below.
5. **Every colour and size comes from tokens.** The stylesheet guard passes.
6. **Build, lint, format:check, test and test:integration pass.**

## What was built

### The page

- **Chart.** Daily values at 30 days, 7-day averages at 90 and 365, and the legend then says "7-day average". The pointer and the keyboard give the real value of the day and the average.
- **Links.** Selecting one shows its two series. On the demo data, four appear at 90 days, such as "More alcoholic drinks go with a lower sleep score. Strong, the next night, 88 days".
- **Loading.** At 1920, 1440 and 390 px, with two and with four series, every block had the same place while loading and once ready.
- **Address.** The period and the chosen series are kept in the address of the page.

### The map

| Screen | Map height | Distance from the divider |
| --- | --- | --- |
| 1920, nine days | 249.8 to 269.8 px | 0 px on the eight days with a map |
| 1600 | 379.6 px | 0 px |
| 1440, four days | 425 to 445 px | 0 px on the three days with a map |
| 1280 and 390 (stacked) | 280 px, unchanged | Not aligned, as planned |

- I made the rail 257 px taller on purpose: the map stopped at 200 px and the rail went on below the divider.
- A day without a map has nothing to align. In the demo data, that is Sunday 13 December.

### The demo data

Drinks now lower the next night's sleep score and the next day's energy, and coffees shorten the next night. The other values are the same as before. The demo evolution score moved from 739 to 737 as a result.

## Deviations and choices

1. **At 30 days, a link that passes every rule is still listed.** The note then reads "30 days are too few for most links", with "Show 90 days". Without any link it reads "30 days are too few for links". One very strong demo link passes.
2. **The sentence of the week skips the link used by the sentence of the day,** so the same link is not said twice.
3. **The chart is titled "Series together".** The spec gave no title.
4. **Long menus now scroll.** The shared pill menu has a maximum height of 320 px, because nineteen series did not fit. Shorter menus look the same.
5. **A long sentence can still push the page down by a line or two on a phone.** Four lines are reserved; none of the demo sentences is longer.
6. **A generated file was reformatted by mistake, then rebuilt.** `gym-figures.css` was rebuilt by its own generator, whose tests pass.

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433 with the demo data, removed after. For the too-little-data screenshot, I cut its daily data to the last 12 days. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Left running:** nothing. Docker Desktop was stopped when I began; I started it and stopped it, and the development database keeps its volume.

## Screenshots

In `docs/reports/0062-statistics-insights/`:

| File | Shows |
| --- | --- |
| `insights-1920-default.png`, `insights-1920-dark.png` | The page at 1920 |
| `insights-1440-default.png`, `insights-390-default.png` | The same at 1440 and 390 |
| `insights-too-little-data-1920-default.png` | 12 days of data: "9 more days" |
| `today-1920-default.png` | Today, with the map aligned on the divider |
| `insights-30-days-1920-default.png` | Daily values and the note at 30 days |
| `insights-reader-1920-default.png` | Four series with the values of one day |

## Proposals for later specs

1. The sentence of the day on Today.
2. A mark on the chart that shifts the second series by one day, to see a "next night" link line up.

## Files

New:

- `packages/contracts/src/statistics/`
- `apps/api/src/domain/statistics/`, `application/statistics/`, `interface/statistics/`, `interface/statistics-contracts-agreement.spec.ts`, `apps/api/test/statistics-series.ts`
- `apps/api/scripts/preview/demo/preview-links.ts` and spec
- `apps/web/src/features/statistics/`, `app/InsightsRoute.tsx`, `app/insights-route.test.tsx`, `ui/charts/OverlayChart` (component, styles, test), `ui/charts/overlay-model.ts`, `style/format/statistics.ts` and test, `data/endpoints/statistics-endpoints.ts`, `data/queries/statistics-queries.ts`, `apps/web/test/statistics-fixtures.ts`
- `apps/web/src/features/today/atlas/use-lead-height.ts` and test
- The spec, ADR-0042, this report and its screenshots

Changed:

- API: `app.module.ts`, `contract-pipes.ts`, `preview-days.ts`, `preview-garmin.ts`; contracts `index.ts`
- Web, Today: `AtlasTodayFrame.tsx`, `AtlasRail.tsx`, `AtlasRoad.tsx`, `atlas-rail.module.css`, `atlas-road.module.css`, `atlas-road-today.test.tsx`
- Web, rest: sidebar, routes and paths, the queries that reload the page after a change, theme tokens and their test, `PillMenu.module.css`, the style guide charts, the `index.ts` of `data`, `style` and `ui`, `fake-api.ts`, the test theme, `routes.test.tsx`
- Docs: `README.md` of `docs`, `architecture.md`, `features.md`, `design/visual-reference.md`

No version change. The CHANGELOG is left to the release.
