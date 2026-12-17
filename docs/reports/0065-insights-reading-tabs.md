# Report 0065 — Insights: Drivers, Best days, Aftermath, Progress

## Status

Done. Every acceptance criterion is met and every check passes.

Insights has four more tabs after My charts. Each has its own address and its own route, and counts from the start date:

- **Drivers**: what goes with a better or worse value of one series.
- **Best days**: what is different on the best days for mood, energy or the sleep score.
- **Aftermath**: how long a habit echoes, over four days.
- **Progress**: the first 14 days against the last 14.

The installation changes nothing in the database. The demo generator is unchanged.

Three things to know before you read them on your own data:

- **Some clear lines are chance.** I ran Drivers on random data without any real link: about 11 % of the lines still read as clear at 60 and 120 days, 14 % at 21 days, and two tabs in three showed at least one. That is what a 90 % interval means over many lines. The pages say so in a note. Trust a line more when it is large and rests on many days.
- **Slow changes are not removed.** These are plain averages, as asked. A weight that goes down for months makes every recent habit look good: on the demo data, English time "goes with" 0.6 kg less. The links of Overview remove this, these tabs do not. Drivers and Best days say so in a note.
- **With a start date in late November, Progress will wait.** It needs 28 days since the start date, and says how many remain.

## Checks

All ran on 17 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Contracts: 522 tests (510 before). API: 4952 passed, 2 skipped (4850 and 2 before). Web: 3928 (3888 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 422 tests, as before. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data |

## Acceptance criteria

1. **Every rule is tested with fixed data**: limits of the ten habits, minimum day counts, the same interval every time, the uncertain case, night dating, skipped pairs, directions of better, too little data. The test against causal and medical words covers the new sentences of the API and the text of the four pages.
2. **Screenshots** are listed below.
3. **No new dependency; colours and sizes from tokens; no outside request.** The stylesheet guard passes, and the browser runs asked for no outside address.
4. **Build, lint, format:check, test and test:integration pass.**

## What the demo data shows

| Tab | Sentence |
| --- | --- |
| Drivers, sleep score | "Unfavorable: 3 or more alcoholic drinks go with a lower sleep score the next night (−22 points)." |
| Best days, mood | "On days when your mood is 4 or more, against 3 or less: fewer alcoholic drinks the day before (−0.4 drinks) and more water the day before (+0.17 L)." |
| Aftermath, any alcoholic drink | Sleep score −13 points the night that follows; energy −1.2 on 5 the next day, then uncertain |
| Progress | "Better since 20 Aug: a lower weight (−3 kg), a lower resting heart rate (−4 bpm) and a higher sleep score (+12 points)." |

Aftermath is thin with its default trigger: the demo data has only five days with 3 or more drinks, so 10 of the 16 cells ask for more days. The tab is not empty, so I left the generator alone and added a capture with "Any alcoholic drink".

- **Loading.** At 1920, 1440 and 390 px, titles, pickers, sentences and tables have the same place while loading and once ready.
- **Speed.** On this PC, each route answered in 0.03 to 0.11 s with 120 days. I have not measured the Raspberry Pi.

## Deviations and choices

1. **Best and worst days are not always a quarter.** Mood has five values, and days with the same value are never parted. The group is the one nearest to a quarter with at least 5 days. On the demo data that gives 66 best and 44 worst days for mood; for the sleep score, 26 and 32. The page gives the limits and the counts.
2. **Best days needs 20 days with a value**, so that a quarter holds 5. When the days are too alike to part, it says so.
3. **Best days keeps the series linked by construction with the sleep score.** The spec asks for every other series, so they stay in the table, last, under their own title, and never in the sentence.
4. **In Drivers, a habit is also skipped for its own series**, such as coffees for Coffee.
5. **Aftermath counts days from the last trigger.** After drinks on Friday and Saturday, Sunday is the next day of Saturday only. Otherwise two evenings in a row would make the echo look longer. It leaves fewer days in the last columns.
6. **Baseline days have no trigger on the day itself either**, otherwise a trigger day could be compared with itself. A day without a value is not counted as calm.
7. **For sleep, the first column of Aftermath is the night that follows the trigger**, as shared rule 5 asks. Each sleep cell names its night.
8. **Progress reads "Unchanged" only when nothing moved at all.** A change whose interval crosses zero reads "Uncertain". Coffee and water read "Changed" when they move clearly, and outings do too until you set a weekly target.
9. **Progress: areas with an improvement come first**, then improvements first inside each area.
10. **The direction of the weight follows the target weight**, or the planned weekly change when no target is set.
11. **Differences are whole numbers for scores, steps, minutes and heart rate**, with one more decimal when a figure would round to zero. Averages keep one decimal.
12. **No small line chart beside the Aftermath grid.** It was optional, and the four cells already show the effect fading.
13. **The tab bar brings the current tab into view**, otherwise Progress was cut on a phone. Settings and Routines use the same bar.

## Live run and data safety

- **Database.** Temporary PostgreSQL containers on port 5433 with the demo data, removed after with their volumes. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Left running:** nothing. Docker Desktop was stopped when I began, and I stopped it again.

## Screenshots

In `docs/reports/0065-insights-reading-tabs/`:

| File | Shows |
| --- | --- |
| `drivers-`, `best-days-`, `aftermath-`, `progress-` with `1920-default.png`, `1920-dark.png`, `390-default.png` | Each tab |
| `drivers-1440-default.png`, `progress-1440-default.png` | The same at 1440 |
| `aftermath-any-drink-1920-default.png` | Aftermath after any alcoholic drink, with 33 trigger days |
| `progress-too-little-data-1920-default.png`, `best-days-too-little-data-1920-default.png` | A start date 12 days ago |

## Proposals for later specs

1. Remove the slow trend from Drivers and Best days, as the links do.
2. A stricter interval, such as 95 %, or a protection against chance over the whole tab.
3. A sentence on top of Aftermath that says when the effect is no longer clear.

## Files

New:

- Contracts: `statistics/statistics-readings.ts`
- API, domain: `domain/statistics/` (`habits`, `group-comparison`, `difference-wording`, `better-direction`, `drivers`, `best-days`, `aftermath`, `progress`)
- API, rest: `application/statistics/read-days-since-start`, `interface/statistics/` (`statistics-readings.controller`, `statistics-readings-response`), `test/cautious-words.ts`
- Web: `features/statistics/` (`ReadingFrame`, `ComparisonTable`, `DriversPage`, `BestDaysPage`, `AftermathPage`, `ProgressPage`, `reading-choices`, `readings-view`, `readings.module.css`), `data/queries/statistics-reading-queries`, `app/readings-route.test.tsx`, `test/reading-fixtures.ts`, `test/cautious-words.ts`
- The tests of these modules, the spec, this report and its screenshots

Changed:

- API: `averages`, `insight-sentences`, `series-links`, `statistics-thresholds`, `get-statistics-insights` and `statistics-start-loading` (shared loading), `statistics.module`, `contract-pipes`
- Contracts: `index.ts`
- Web: `insights-tabs`, routes and paths, `InsightsRoutes`, `SectionTabs`, the statistics endpoints and query keys, `style/format/statistics`, the size tokens, `fake-api.ts`
- Tests that list the tabs, and the contracts agreement test
- Docs: `architecture.md`, `features.md`, `design/visual-reference.md`

No version change. The CHANGELOG is left to the release.
