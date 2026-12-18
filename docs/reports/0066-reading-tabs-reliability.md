# Report 0066 — Insights: reliable Drivers, Best days and Aftermath

## Status

Done. Every acceptance criterion is met and every check passes.

- **Slow changes and weekday habits no longer count.** On the demo data, English time no longer "goes with" 0.7 kg less.
- **Chance lines are rare.** On random data, at most 0.6 % of the lines read as clear, against 12 to 15 % before. At most 7.5 % of the tab views show one, against 59 to 79 % before.
- **Aftermath has its sentence**, such as "Clear after any alcoholic drink: a lower sleep score until the night that follows and less energy until the next day. Nothing is clear for the other outcomes."

Three things to know before you read them on your own data:

- **Far fewer lines are clear.** On the demo data, 19 of the 105 clear lines stay clear. The links planted in the demo data (drinks with the sleep score and with energy, coffee with the length of the night) are all still found. Best days for mood, its default choice, now says that nothing is clear.
- **A difference can be smaller than the real one when a habit keeps to the same weekdays.** The demo drinks fall mostly at the weekend, so part of their effect leaves with the weekday habit: the sleep score reads −13 points, where the plain averages differ by 20.
- **Series that resemble themselves from day to day stay a little above the target.** In a harder trial than the one you asked for, up to 13 % of the views showed a chance line.

## Checks

All ran on 18 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Contracts: 522 tests, as before. API: 4988 passed, 2 skipped (4952 and 2 before). Web: 3933 (3928 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 422 tests, as before. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data |

## Acceptance criteria

1. **Tests.** A series with only a slow trend, straight or curved, gives no clear line in the three tabs; nor does a series with only a weekday habit. A planted effect of the demo size is found in each tab. Intervals are repeatable. The false discovery control is tested on its own; each tab applies it to the lines of one answer, so to one choice.
2. **Random-data targets.** Met in each tab at 21, 60 and 120 days: see below. A smaller version of this trial stays in the test suite.
3. **The demo data still shows clear lines** in Drivers (sleep score: 3 or more drinks, any drink) and in Aftermath after any alcoholic drink (sleep score, energy).
4. **Screenshots** are listed below.
5. **No new dependency; colours and sizes from tokens; no outside request.** The browser runs asked for no outside address.
6. **Build, lint, format:check, test and test:integration pass.**

## Random data

Each of the 22 demo series was shuffled on its own, so every value and every missing day stays but no link remains. 1,800 draws per length. In each draw: three Drivers measures, the three Best days choices and three Aftermath triggers. Views with nothing to compare are left out.

**Lines that read as clear (target: 2 % at most)**

| Days | Before | After | After: Drivers | Best days | Aftermath |
| --- | --- | --- | --- | --- | --- |
| 21 | 14.8 % | 0.3 % | 0.5 % | 0.04 % | 1.0 % |
| 60 | 13.3 % | 0.5 % | 0.9 % | 0.3 % | 0.7 % |
| 120 | 11.9 % | 0.6 % | 1.1 % | 0.4 % | 0.8 % |

**Tab views with at least one clear line (target: 10 % at most)**

| Days | Before | After | After: Drivers | Best days | Aftermath |
| --- | --- | --- | --- | --- | --- |
| 21 | 59.1 % | 1.6 % | 1.9 % | 0.5 % | 2.7 % |
| 60 | 79.4 % | 6.3 % | 6.7 % | 5.6 % | 6.7 % |
| 120 | 79.0 % | 7.5 % | 7.4 % | 6.9 % | 8.4 % |

Two harder trials, beyond the target:

| Trial, all tabs together | Lines at 21 / 60 / 120 days | Views at 21 / 60 / 120 days |
| --- | --- | --- |
| A trend and a weekday habit of its own added to each series | 0.2 / 0.4 / 0.6 % | 1.0 / 5.1 / 7.4 % |
| Every series resembles itself from one day to the next (0.5) | 0.5 / 1.1 / 1.3 % | 3.2 / 10.9 / 13.0 % |

In the first one at 120 days, Drivers reached 10.6 % of views and Aftermath 11.2 %.

## Cost on the demo data

All 22 measures of Drivers, the three choices of Best days, and the ten triggers of Aftermath with the default outcomes, over 120 days.

| Tab | Lines compared | Clear before | Still clear | Now uncertain |
| --- | --- | --- | --- | --- |
| Drivers | 185 | 62 | 11 | 51 |
| Best days | 63 | 24 | 4 | 20 |
| Aftermath | 74 | 19 | 4 | 15 |

No line became clear that was not.

**Still clear**

| Tab and choice | Line | Difference before | Difference now (95 % interval) |
| --- | --- | --- | --- |
| Drivers, sleep score | 3 or more drinks | −20 points | −13 points (−17 to −8 points) |
| Drivers, sleep score | Any drink | −16 points | −10 points (−13 to −7 points) |
| Drivers, sleep duration | 2 or more coffees | −22 min | −20 min (−28 to −12 min) |
| Drivers, light sleep | 2 or more coffees | −14 min | −13 min (−20 to −6 min) |
| Drivers, resting heart rate | 3 or more drinks | +3 bpm | +2 bpm (+1 to +2 bpm) |
| Drivers, resting heart rate | An outing | +2 bpm | +0.9 bpm (+0.2 to +1.6 bpm) |
| Drivers, stress | 3 or more drinks | +8 points | +6 points (+3 to +10 points) |
| Drivers, stress | An outing | +5 points | +3 points (+1 to +6 points) |
| Drivers, Body Battery | 3 or more drinks | −13 points | −9 points (−14 to −4 points) |
| Drivers, Body Battery | An outing | −9 points | −5 points (−9 to −2 points) |
| Drivers, energy | Any drink | −1.3 on 5 | −0.9 on 5 (−1.2 to −0.6 on 5) |
| Best days, energy | Alcoholic drinks | −2.3 drinks | −1.4 drinks (−2 to −0.8 drinks) |
| Best days, energy | Sleep score | +13 points | +8 points (+4 to +12 points) |
| Best days, sleep score | Alcoholic drinks | −2.3 drinks | −1.5 drinks (−2 to −1 drinks) |
| Best days, sleep score | Energy | +1 on 5 | +0.6 on 5 (+0.3 to +1 on 5) |
| Aftermath, any drink | Sleep score (night that follows) | −17 points | −10 points (−14 to −7 points) |
| Aftermath, any drink | Energy (next day) | −1.3 on 5 | −0.9 on 5 (−1.4 to −0.5 on 5) |
| Aftermath, 3 or more drinks | Sleep score (night that follows) | −20 points | −13 points (−17 to −8 points) |
| Aftermath, 3 or more drinks | Resting heart rate (next day) | +2 bpm | +2 bpm (+1 to +3 bpm) |

**Now uncertain**

- **Drivers, 51 lines.** Weight: English time, 10,000 steps, pages read. Sleep score: an outing. Sleep duration: 3 or more drinks, an outing, any drink. Deep sleep: 3 or more drinks, an outing, 2 or more coffees, 10,000 steps. Light sleep: 3 or more drinks, an outing, any drink. REM sleep: 3 or more drinks, any drink, an outing. Time awake: an outing, pages read. Steps: English time, an outing, a gym session, 2 or more coffees. Running: English time, 3 or more drinks, an outing, 2 or more coffees, a gym session. Resting heart rate: any drink, English time. Stress: any drink. Body Battery: any drink, pages read, English time. Coffee: 3 or more drinks, a run, 10,000 steps. Water: pages read. Outings: any drink, a gym session. Mood: English time. Energy: 3 or more drinks, an outing. Gym sets: 3 or more drinks, any drink, a run, an outing. English time: 10,000 steps, a run, a gym session. New words: an outing.
- **Best days, 20 lines.** Mood: stress, English time, REM sleep. Energy: light sleep, outings, sleep duration, resting heart rate, stress, water, English time. Sleep score: resting heart rate, weight, outings, English time, Body Battery, sleep duration, stress, light sleep, REM sleep, deep sleep.
- **Aftermath, 15 lines.** Any drink: energy (trigger day). 3 or more drinks: energy (next day), energy (day after), mood (trigger day). A run: sleep score (third night), energy (day after). An outing: sleep score (night that follows), resting heart rate (next day), energy (next day), mood (third day). English time: sleep score (night that follows), sleep score (second night), resting heart rate (trigger day), resting heart rate (next day), resting heart rate (day after).

Most of these shared a trend or a weekend with the habit, such as steps after a gym session. A few probably follow from a planted link and are lost: energy after 3 or more drinks, and Body Battery after any drink.

## How it works

1. **Adjustment.** The code of the links that removes the slow trend and the weekday habit is now a shared module, `time-patterns`, used by both. The links are unchanged: I compared them, old code against new, on demo data of five different dates.
2. **Interval.** Each of the 2,000 bootstrap draws is compared with its own spread. A plain bootstrap is too sure of itself on groups of 5 to 10 days.
3. **Protection.** The share of draws at least as far as the difference is its chance. The chances of all the compared lines of one tab and choice go through the same procedure as the links, at 10 %.
4. **Notes on the three pages.** "Differences leave out the slow trend and the weekday habit of each series; averages keep them." A second note explains the 95 % interval and "Uncertain". The note on slow changes is gone.

## Deviations and choices

1. **Intervals are also widened, as the links do,** for neighbouring days that resemble each other and for the days used by the adjustment. The spec does not name this. Without it, a first trial of 600 draws gave 10.1 % of views at 60 days and 10.4 % at 120, just over the target, and up to 24 % when days resemble each other.
2. **A series needs 14 days with a value** before its differences show, so that each weekday can be seen twice. Until then the line reads "Needs 14 days with a value".
3. **The groups of days stay as recorded.** Only the compared values are adjusted, so "mood 4 or more" still means what you entered.
4. **The slow trend is a straight line,** as in the links. The widening above covers a gentle curve.
5. **Best days for the sleep score counts the series measured together in its protection,** because they are shown in the same table.
6. **"Until which day" is the end of the first clear stretch.** A clear day after an uncertain one is not counted. A difference that only starts later reads "only from the day after until the third day".
7. **The number of trigger days moved to the notes of Aftermath,** since the sentence takes its place.
8. **An uncertain line can show an interval that does not cross zero,** when it only fails the protection. The note says so.
9. **Progress keeps its 90 % interval and its note.**

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433 with the demo data, removed after with its volume. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Speed.** On this PC, each route answered in 0.01 to 0.07 s with 120 days. I have not measured the Raspberry Pi.
- **Left running:** nothing. Docker Desktop was stopped when I began, and I stopped it again.

## Screenshots

In `docs/reports/0066-reading-tabs-reliability/`: `drivers-`, `best-days-` and `aftermath-`, each with `1920-default.png`, `1920-dark.png` and `390-default.png`. Aftermath is shown after any alcoholic drink.

## Proposals for later specs

1. Remove the weekday habit from the habits too, so that a weekend habit shows its full difference.
2. Protect the main lines of Best days apart from the series measured together with the sleep score.

## Files

New, in `apps/api/src/domain/statistics/`: `time-patterns`, `adjusted-comparison`, `aftermath-wording`, each with its tests, and `readings-reliability.spec`. Also the spec, this report and its screenshots.

Changed:

- API: `drivers`, `best-days`, `aftermath`, `series-links`, `rank-correlation`, `statistics-thresholds`, `read-days-since-start`, `statistics-readings-response`, `test/statistics-series.ts`, and the tests of the three tabs and of the contracts agreement
- Contracts: `statistics-readings` (the sentence of Aftermath, the 14 days) and its test, `index.ts`
- Web: `DriversPage`, `BestDaysPage`, `AftermathPage`, `ReadingFrame`, `readings-view`, `readings.module.css`, the size tokens (one unused size removed), `readings-route.test.tsx`, `reading-fixtures.ts`
- Docs: `architecture.md`, `features.md`

No version change. The CHANGELOG is left to the release.
