# Report 0081 — Activity and Heart in tabs (Studio)

## Status
Done. In Studio, Activity has two tabs, Steps and Running, and Heart has three, Resting, Stress and Body Battery. They use the frame of Social: the header with the date, tabs joined to one panel, the shared hover, the three-column grid and the same phone behaviour. Each page builds its colours from its own area token (ADR-0050). Every figure is computed in pure web view functions from the existing Garmin days, running weeks, runs, goals and score; no endpoint was added. Atlas keeps its Activity and Heart pages, unchanged element by element. ADR-0051 is recorded with the number given (it was free), with the markdown headings of ADR-0050.

## Phases
| Phase | Content |
|---|---|
| 1 | Spec and ADR-0051 written byte-exact from the session record; the web built from the untouched sources and kept as the "before" build; Activity and Heart area accents, area marks, the shared rule for better and worse values; contrast tests |
| 2 | Shared helpers, the view functions of the five tabs and their tests, messages in English and French |
| 3 | New charts (`DayLine`, `LevelStacks`, `RangeColumns`, `RunList`) and the extended parts, with motion and reduced motion |
| 4 | Data hooks, the two pages and five tabs, the slots, overrides and window, page tests |
| 5 | Live run on the preview data of "Alex", the fixes found there, measures, Atlas and Studio comparisons, screenshots |
| 6 | Architecture, full suites, builds, lint, format, report |

The progress file `docs/reports/0081-progress.md` was kept up to date at the end of each phase and is folded into this report (deleted).

## Plan answers applied
1. No number in any of the five matrices; the value is in the box of each square.
2. Longest run over the last 12 months, labelled "Longest run, 12 months".
3. Body Battery: the large figure is labelled "Today's high" (today's highest Body Battery); the bar and the tab value are unchanged. "This morning" appears nowhere.
4. Stress stacks: 12 weeks ending with the current week, counted through yesterday, the current week outlined (dashed) in the column itself.
5. Resting levels: the quartiles of the latest 90 days, the window of the line, so the levels are the same on every screen.

## What was built (web only)
| Layer | Content |
|---|---|
| Style | `StudioTabsArea` adds `activity` and `heart`, with four steps, numbers, accent text and tint in dark and light (`studioTabsAreaAccents`). `matrix.area` / `matrix.areaNumber` take the steps of the page's area. The better/worse rule of Sleep is split: `withOwnValues` (Sleep, Activity, Heart: better = accent text and tint, worse = secondary text and neutral chip) and `withSleepStages` (Sleep only); Sleep's colours are unchanged. New sizes, motions, a factor and radii for the new charts |
| UI | Marks `area-one` to `area-four` (`areaMarkOf`). New: `DayLine` (+ `day-line-model`), `LevelStacks`, `RangeColumns`, `RunList` (+ `garmin-chart-models`), `value-tone`. Extended without changing Drinks, Sleep or Social: `CounterFigure` (`toned`), `KeyFigure` (`tone`), `KeyFigures` (`rising`), `SquareBar` (`lit`), `PointsMeter` (`mark`), `MiniBars` (`tone`, `floor`, `low` per bar), `DayMatrix` (`note` in its i), `BoardRow` (`packed`) |
| Features | `features/areas/studio/garmin-tabs` (`garmin-tab-days`, `garmin-matrix`); `activity/` (`ActivityInTabs`, `StepsTab`, `RunningTab`, `activity-tabs`, `steps-view`, `running-view`, `activity-tab-summaries`, `use-activity-tab-data`); `heart/` (`HeartInTabs`, `RestingTab`, `StressTab`, `BodyBatteryTab`, `heart-tabs`, `resting-view`, `stress-view`, `body-battery-view`, `heart-tab-summaries`, `use-heart-tab-data`); slots `ActivityArea` and `HeartArea` in `styled-areas`, used by `AreaPage` |
| App | `style-overrides` (Studio overrides both slots), `AppLayout` (window for both) |
| Language | `studioActivityTabs` and `studioHeartTabs` in English and French |

**Data.** One request each, shared through the cache: Garmin days over 365 days (the key of Sleep's year), running weeks over 52 weeks through today, runs over 365 days, goals and score. Activity waits for goals and score to settle so the goal never flashes as missing.

**Rules**
- **30-day averages:** the latest 30 days with a value before the day the large figure shows: before today for steps and Body Battery, before the latest reading for resting heart rate, before yesterday for stress. So a value is never compared with an average that contains it. This follows the existing Studio rule for averages (`recent-averages`).
- **Counts and records** (best day, days at 10 000, calm days, highest day, fully charged days): the 30 days ending on the day shown.
- **Stress** leaves today out everywhere, as the insights do.
- **Levels:**

  | Measure | Bands | Brightest |
  |---|---|---|
  | Steps | under 7 000, 7 000, 9 000, 11 000 and more | most steps |
  | Stress matrix | 25, 35, 48 | calmest |
  | Body Battery high | 72, 82, 92 | highest |
  | Resting heart rate | quartiles of the latest 90 days (nearest rank) | lowest |
  | Stress stacks | Garmin's ranges: Rest 0–25, Low 26–50, Medium 51–75, High 76–100 | Rest |

- **Running:** a week runs Monday to Sunday. "Weeks at goal" counts the last 11 completed weeks. The pace of the last 10 runs is weighted by distance (total time ÷ total distance). The running criterion is the Health pillar's `running` criterion of `GET /api/score`.
- **Body Battery after a run:** the morning after a run is the high of day D+1 after a day with a run. A day whose previous day is not recorded is left out. At least 5 mornings are needed in each group, otherwise "Not enough mornings yet". The wording is descriptive only.
- **Steps reference:** a fixed 10 000 in five segments of 2 000; no step goal is stored.

## Measures
Headless Edge, preview data of "Alex", 26 December 2026, scratch API.

| Tab | 1920 × 960: scrolls | Row heights, main chart first | 390 px |
|---|---|---|---|
| Steps | no (904 of 904) | 324 ≥ 200, 212 · 252 = 252 | scrolls inside its frame, nothing cut |
| Running | no | 252 ≥ 234, 232 · 210 ≥ 188 | same |
| Resting | no | 252 ≥ 144, 232 · 324 = 324 | same |
| Stress | no | 250 ≥ 200, 232 · 324 ≥ 186 | same |
| Body Battery | no | 250 ≥ 170, 212 · 324 ≥ 186 | same |

- **Layout:** no cut text, no horizontal overflow, no overlapping value or label, and no partly drawn square, bar, stack, range, mini bar or run row, at 1920 and 390 px, in English and French.
- **Hover:** a closed tab rises and its name takes the area accent (Activity `rgb(10, 90, 74)`, Heart `rgb(118, 38, 124)` in light), and its mini bars play the wave. A day of a line, a week bar, a week of stacks and a day range dim the other marks to 40 % and show their box. A square shows its date and value. Today's stress square says "Counted once the day is over".
- **Keyboard:** the arrows, Home and End move between the tabs; Enter or Space opens (`?view=stress` reached).
- **Reduced motion:** no animation runs on any of the five tabs, nor on a hovered tab.
- **Colours:** every saturated colour drawn on the five tabs is in the hue of its area (Activity 164–169°, Heart 296–298°), in light and in dark. The one other is the area ink `#0a0c1c`, the text colour on area squares, which carries no number here. Better values use the accent text (for example "−1" bpm and the trend "−2" in `rgb(118, 38, 124)`); worse values use the secondary grey with their sign ("−8,408" steps, "above" on Stress). No green, no coral.
- **Atlas unchanged:** Activity has 183 elements at 1920 px and 165 at 390 px; Heart has 271 and 252. Each has the same text, position, colour and font in the build from before the task and in the new build (two production builds side by side).
- **Studio unchanged:** Drinks, Sleep (Last night and Duration) and Social (Outings and Score) are identical element by element too, at both widths, after the changes to the shared parts.
- **Network:** the browser made no request outside the local servers (0 blocked).

## Screenshots
In `docs/reports/0081-activity-heart-tabs/`:
- each tab at 1920 × 960 and 390 px in the default theme (`steps-`, `running-`, `resting-`, `stress-`, `body-battery-`);
- Steps at 1920 × 960 in dark (`steps-1920-default-dark.png`);
- the hover of an Activity tab and a Heart tab, a day of the steps line, a running week, a stress week and a Body Battery day (`hover-*.png`).

## Checks
Run once at the end, after the last change, except where noted.

| Check | Result |
|---|---|
| `npm run test` (every workspace) | contracts 35 files, 539 tests; API 344 files, 5,148 passed, 2 skipped (as before); updater 12 files, 202; release 1 file, 23 — all pass. The web part found 1 failure: `ui/studio/tabs/row-plot.test.tsx` looks the aligned-row rules up by their exact selectors, which I had merged with the new `packed` rows. Fixed (separate rules, test extended), then the web suite was run again whole |
| `npm run test -w @lifeos/web` (after the fix) | 280 files, 4,987 tests, all pass |
| `npm run test:integration` | 42 files, 431 tests, all pass; printed target `127.0.0.1:5432, database lifeos_test` |
| `npm run lint` | clean |
| `npm run format:check` | clean |
| Builds | `npm run build -w @lifeos/contracts`, `-w @lifeos/web` and `-w @lifeos/updater` pass (the web build prints its usual chunk-size warning). No API source changed; the API was type-checked with `tsc -p tsconfig.build.json --noEmit` (clean) and compiled into a scratch folder for the live run, removed afterwards |

**New tests**
- `garmin-tabs/garmin-tab-days.test.ts` (11): windows, averages before a day with missing days, the 30 latest values, the latest reading, the 7-day average, quartiles with 0, 1, 2 and 8 values, levels, Garmin's stress ranges, Mondays, tones and signs.
- `activity/activity-views.test.ts` (22): no data, missing days, the 10 000 reference, matrix levels and days before the first record, figures, the line with a gap, weekdays in thousands, a week without runs, no running goal, goal reached, pace, runs of 12 months, the latest runs, the criterion, French.
- `heart/heart-views.test.ts` (24): better and worse resting values, the latest recorded day, the 90-day line, the trend, quartile levels, a readable key with few values, the weekly bars; stress with today left out (counter, figures, matrix, stacks and small chart), above the average, stacks, calm days, levels, weekdays against weekends; Body Battery counter, ranges, averages, matrix, mornings after a run, fewer than 5 mornings, a missing previous day, French.
- `ui/studio/tabs/garmin-charts.test.tsx` (24): line paths with gaps, the scale, drawing, hover box, empty line, motion only without reduced motion; stacks, ranges, runs; toned lines and values; the extended parts; area marks; motion rules under `prefers-reduced-motion: no-preference`.
- `app/studio-garmin-tabs.test.tsx` (18): header, tabs with values and small charts, mouse and keyboard, every block of the five tabs, no running goal, the Garmin empty state inside the frame, French, phone, Atlas without tabs.
- `style/studio/studio-tabs-look.test.ts`: Activity and Heart in every area case, plus their better and worse values and their area marks, in both themes.
- `ui/studio/tabs/row-plot.test.tsx`: packed rows.

**Live run:**
- a scratch PostgreSQL container on 127.0.0.1:5433 (database `lifeos_test`, random password), with the preview data of "Alex" loaded through the migrations;
- the API on 4100 with all 14 outbound settings empty (Garmin "not set up");
- Vite on 5174, and previews of the old and new builds on 5175 and 5176;
- headless Edge blocking every request outside the local servers.

Everything I started was stopped and removed afterwards (servers by port, my Edge, the container with its volume, the scratch API build). I never queried port 4000; nothing listened on 4000 or 5173 at the start.

## Changes
- `app/studio-style.test.tsx`: `/areas/heart` removed from the pages Studio does not redesign.
- `docs/architecture.md`: Styles, and The Studio window (slots, Tabs, Addresses, Charts, Pages).
- `docs/reports/0081-progress.md` deleted.

## Choices
- **Steps:** the line shows 30 days including today, which counts its steps so far. Its 7-day average uses the days before the window too, so it is complete from the first day.
- **Running:**
  - The week bars write whole kilometres and keep one decimal in their box: values with a decimal touched in narrow slots.
  - The bars use slots of at least 36 px, as the Social score bars do, and show at least 12 weeks.
  - A weekly goal of 0 km is treated as no goal.
- **Resting:**
  - The small chart draws bars from a floor 3 bpm under the lowest value shown; bars from zero would all look the same.
  - The trend is the 30-day average shown above it minus the average of the first 30 days of the 90.
  - The weekly bars take the matrix's height through `BoardRow alignPlots packed`, so the row lines up without spreading the board.
  - The explanation of the quartiles is a sentence in the matrix's i.
- **Stress:**
  - The matrix ends on today, ringed like the other matrices, with "Counted once the day is over", instead of ringing yesterday.
  - The level name and "below/above your 30-day average" share one line.
- **Weekdays against weekends, and the mornings after a run:** these use `ComparedBars` (two bars with their value and day count), the brightest step being the calmer or the higher one.
- **Running score block:** it uses `StudioBlock` for its heading (`StudioFigure` is not exported from the UI layer).
- **Body Battery:** "Average high, 30 days" and "Average low, 30 days" carry their period in the label instead of a note line, so the figures stay no taller than the ranges.
- **French:**
  - Texts use the typographic apostrophe (catalogue guard).
  - The weekday title is "Selon le jour, 12 semaines": the longer title made its row 4 px taller than the line.
- **English:** the interface text says "Kilometers" (American spelling guard).

## Deviations
- **Light Activity step one.** The light Activity sidebar colour `#139c7e` reaches only 2.77 : 1 on a hovered tab, below the 3 : 1 every mark must keep. So the light scale starts with the closest shade of the same hue that passes, `#11937a` (3.07 : 1, colour distance under 5), and the test accepts that shade when the sidebar colour itself cannot pass.

  | Scale | Steps, quiet to strong | Lowest step on panel / closed tab / hovered tab |
  |---|---|---|
  | Activity dark | `#1d8b72` `#27b393` `#6fd3b9` `#b8ecdf` | 4.18 · 4.34 · 4.05 |
  | Activity light | `#11937a` `#0c7562` `#0a5a4a` `#063d31` | 3.83 · 3.30 · 3.07 |
  | Heart dark | `#b85ebd` `#ec74f0` `#f3a7f5` `#fad6fb` | 4.50 · 4.67 · 4.36 |
  | Heart light | `#bf59c6` `#9d37a4` `#76267c` `#4f1853` | 3.85 · 3.32 · 3.08 |

- **"No green".** Activity's own scale is its teal sidebar colour, as Part A3 asks. "No green" was read as no green token for better values; better values take the Activity accent text.
- **Additions to shared parts beyond the plan's list:** `DayMatrix` `note`, `BoardRow` `packed` and `TonedLine.before`. All are small and optional, and every other page is unchanged.

## Open questions
- The preview data of "Alex" never reaches the Medium or High stress levels, so the stress stacks show Rest and Low only. Every block is filled; the demo data were left unchanged.
- `apps/api/src/interface/statistics/statistics-readings.controller.spec.ts:59` has a type error that predates task 0080. It is untouched; no API source changed in this task.

## Proposals for later specs
- A step goal, stored with the other goals, replacing the fixed 10 000 reference (out of scope here).
- The chart sentences of the area insights (ADR-0027) on the Studio Activity and Heart pages.
- The facts test of Studio (`app/studio-facts.test.tsx`) could also cover the Atlas Activity and Heart pages against the Studio tabs.
- Occasional high-stress days in the preview data of "Alex", so every stress level appears in the demo.
