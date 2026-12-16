# Report 0063 — Insights: tabs, start date, All series

## Status

Done. Every acceptance criterion is met and every check passes.

- **Insights has two tabs**, Overview and All series, each with its own address. The sidebar is unchanged.
- **Statistics count from a start date.** It is the first day with an entry made by hand, or the date chosen in Settings, "Statistics". Every computation in both tabs ignores the days before it.
- **All series** shows the nineteen series on one chart, with presets, a highlight and the values of any day, then one row per series in real units.
- **Thirteen pairs are never tested for a link**, against eight before.

Two things to know before you install it:

- **Your links will mostly disappear at first.** With a start date in late November there are about three weeks of days, and a link needs 21 days with both values. With the demo data cut at 25 November, Overview says "22 days are too few for links". An earlier date in Settings brings the Garmin links back.
- **The installation adds one empty column** to `app_settings`. Your theme and style are not touched, and the start date begins as automatic.

## Checks

All ran on 16 December 2026, after the last code change, except the integration tests (after the last change to the API).

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes, twice in a row. Contracts: 497 tests (492 before). API: 4758 passed, 2 skipped (4720 and 2 before). Web: 3810 (3762 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 410 tests (407 before). Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data |

The 2 skipped API tests are the same as in Report 0062.

Some earlier full runs of the web tests failed, for two reasons outside the code:

- **The spelling of the folder.** Started from `c:\` instead of `C:\`, the test tool loads itself twice and about 1,290 tests fail. The same file fails from one and passes from the other, with the same code.
- **A busy machine.** One style guide test takes 1.5 s alone and passed its limit of 5 s twice, while Docker or a browser left open by my captures was running. My addition to that page does not change its time.

## Acceptance criteria

1. **Overview behaves as before, except Part D and the period.** "Since" is now its default, as Part B asks, instead of 90 days.
2. **The start date is respected by every computation and can be edited in Settings.** One test compares the full answer with the answer of a database that holds no earlier day: they are identical.
3. **All series shows everything asked** at 1920 (default and dark), 1440 and 390.
4. **No new dependency; colours and sizes from tokens.** The stylesheet guard passes. No browser run asked for an outside address.
5. **Screenshots** are listed below.
6. **Build, lint, format:check, test and test:integration pass.**

## What was built

### Start date

- **Automatic date.** The earliest logged day, workout, episode, video, reading mark or new word. Weights estimated by a fresh start do not count. Without any entry, it is the first Garmin day. An old entry added with a past date moves it back.
- **Settings.** "Count statistics from", with "Save" and "Use the first day". One line explains that an earlier date brings longer series and more links. A future date is refused.
- **Period.** 30, 90, 365 days, or "Since 25 Nov". The dates are always written under the tabs. A quick period that is too long adds "The period starts at your start date."
- **Sentences.** They cover 90 days, or say "Since 25 Nov" when the start date is closer.

### All series

- **Presets.** Main (the default), Sleep, Body, Habits, Learning, All, None. The selection is kept in the address.
- **Gaps.** Any missing point breaks the line. With 7-day averages, a line can pass over a missing day when the week holds at least four values; the day itself still reads "No value".
- **Touch.** A tap reads the day tapped and keeps it until the next tap elsewhere.
- **Loading.** At 1920, 1440 and 390 px, every title, button and row has the same place while loading and once ready. Only the left edge of the period chooser moves, by 11 px, when the start date becomes known.

### Performance

Measured on this PC, not on the Raspberry Pi.

| Period | Answer of the API | Size | Pointing at a day, 19 series: median, worst |
| --- | --- | --- | --- |
| 365 days | 0.42 s | 80 kB | 6 ms, 12 ms |
| 1,000 days | 0.92 s | 203 kB | 6 ms, 45 ms |

The demo data was extended to 1,000 days for this. The three learning series held only about 100 days of values.

### Pairs linked by construction

Added:

| Pair | Reason given by Garmin |
| --- | --- |
| Resting heart rate and Body Battery | [Body Battery](https://www.garmin.com/en-US/garmin-technology/health-science/body-battery/) uses heart rate, its variability and movement; the [resting heart rate](https://support.garmin.com/en-US/?faq=F8YKCB4CJd5PG0DR9ICV3A) is the lowest 30-minute average of the day |
| Steps and Body Battery, running and Body Battery | Movement is one of the inputs of [Body Battery](https://www.garmin.com/en-US/garmin-technology/health-science/body-battery/) |
| Resting heart rate and stress | [Stress](https://www.garmin.com/en-US/garmin-technology/health-science/stress-tracking/) is computed mainly from heart rate and its variability |
| Stress and sleep score | The recovery part of the [sleep score](https://www.garmin.com/en-US/blog/health/garmin-sleep-score-and-sleep-insights/) comes from the science behind all-day stress |

**How far the sources were read.** Only the sleep score page was read in full. The statements on Body Battery, stress and the resting heart rate come from search extracts of Garmin's pages, which did not open.

**Already excluded since Task 0062:** stress with Body Battery, the three sleep series with each other and with Body Battery, and steps with running.

**Still tested:** stress with sleep duration or deep sleep. I found no Garmin statement that ties them.

## Deviations and choices

1. **The start date has its own address, `/api/statistics/start`.** It is stored with the theme and the style, but it needs the first day with an entry in its answer, and the settings answer stays as it was.
2. **On a phone, the panel of a day has one column, with the average.** The plan had two columns without it. Nineteen values with their units did not fit two by two at 390 px.
3. **The weekly count in the sentence can differ from Today** when the start date falls in the middle of the week.
4. **Overview: "Show 90 days" became "Show since 25 Nov"**, hidden when that is not longer.
5. **Overview: over a few days, each date is written once under the chart.** Short periods are new, and the dates were repeated.
6. **The fourth line style, dash-dot, is used by no series today.** No area has more than three. It is in the style guide.

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433 with the demo data, removed after. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Left running:** nothing. Docker Desktop was stopped when I began; I started it and stopped it, and the development database keeps its volume.

## Screenshots

In `docs/reports/0063-insights-all-series/`:

| File | Shows |
| --- | --- |
| `all-1920-default.png`, `all-1920-dark.png`, `all-1440-default.png`, `all-390-default.png` | All series with "All" |
| `habits-1920-default.png`, `habits-1920-dark.png`, `habits-1440-default.png`, `habits-390-default.png` | All series with the preset "Habits" |
| `all-day-read-1920-default.png` | The nineteen values of one day |
| `all-highlight-1920-default.png` | Stress brought forward |
| `too-little-data-1920-default.png` | Five days of data |
| `settings-statistics-1920-default.png` | Settings, with the "Statistics" section |
| `overview-1920-default.png` | Overview |

## Proposals for later specs

1. A shorter answer for All series, without the links, if "Since" grows to several years and the Raspberry Pi feels slow.
2. A link to the setting from the line under the tabs.

## Files

New:

- `apps/api/prisma/migrations/20261216180000_statistics_start`
- API: `domain/statistics/statistics-start`, `application/statistics/` (`statistics-start-loading`, `get-statistics-start`, `change-statistics-start`), and the tests of the start date, the period and the migration
- Web, charts: `ui/charts/` (`BoardChart`, `SeriesRow`, `SeriesSwatch`, `board-model`, `day-cursor`, `day-readings`)
- Web, Insights: `features/statistics/` (`AllSeriesPage`, `InsightsFrame`, `SeriesLegend`, `SeriesRows`, `all-series-view`, `insights-period`, `insights-tabs`, `series-catalogue`, `series-selection`, `use-brought-series`), `app/InsightsRoutes.tsx`, which replaces `InsightsRoute.tsx`
- Web, Settings: `features/settings/` (`StatisticsStartSection`, `SettingsSection`, `statistics-start-view`)
- The spec, this report and its screenshots

Changed:

- API: the statistics domain, use case, route and module; `domain/settings`, `domain/goals/weekly-targets` (an optional first day), `prisma-settings-repository`, `contract-pipes`, `schema.prisma`
- Contracts: `statistics-insights.ts`, `index.ts`
- Web: `InsightsPage`, `LinksPanel`, `SeriesPicker`, `insights-view`, `OverlayChart`, `overlay-model`, `use-active-point`, `SettingsPage`, the statistics queries, routes and paths, tokens and both themes, the style guide charts
- Tests and test helpers of these modules
- Docs: `architecture.md`, `features.md`, `design/visual-reference.md`

No version change. The CHANGELOG is left to the release.
