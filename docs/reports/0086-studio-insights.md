# Report 0086 — Insights in the Studio style

## Summary

Done. In Studio, Insights is one page in five tabs joined to one panel: Overview, Drivers, Aftermath, Progress and My charts. Each tab shows a value and a small chart built from its own answer. The page uses neutral Studio tokens only. Every series is drawn in the colour of its area in the sidebar, through one tested mapping.

- **Overview** opens on the matrix of links and the detail of one pair, with the former All series chart below it.
- **Drivers** has two modes, Habits and Best days.
- **Aftermath** draws four bars per outcome.
- **Progress** draws one curve per series.
- **My charts** shows the charts as tiles, with a dashed New chart tile.

The seven old addresses keep working: `/all-series` opens Overview at the series chart, and `/best-days` opens Drivers in its Best days mode. No endpoint and no API answer changed.

Atlas, Classic and Source Insights are unchanged. On the seven addresses, in both themes, at 1920 and 390 px, every element record is identical between the old build and the new one. The pixel differences match those of the old build captured against itself.

Full web, API, contracts, updater, release and integration suites pass, and so do lint, the format check and the build. ADR-0055 is recorded verbatim.

## Phases

| Phase | Content |
|---|---|
| 1 | Spec and ADR, Studio tokens, tone mapping |
| 2 | Switching by style, the five tabs, their values and minis, the addresses |
| 3 | Overview: matrix, pair detail, series board |
| 4 | Drivers (two modes), Aftermath, Progress, My charts |
| 5 | Live look at 1920 and 390 px, fixes, motion, docs |
| 6 | Comparison with the old build, screenshots, full checks |

## The lead's answers to the plan, as built

1. **Period.** The selector is on Overview only, at the top right. Drivers, Aftermath and Progress show their real period under the title, for example "Since 2 Sep · 120 days". My charts says "Each chart keeps its own period." No control is disabled.
2. **Strength.** It is shown as the word Light, Clear or Strong, with three dot sizes (12, 20 and 28 px). The scatter has no guide line; the missing coefficient is under Proposals.
3. **One series chart.** The old overlay chart is folded into the All series board: presets, legend, rows and the shared day cursor.
   - The weekday averages follow the board selection: the first four series in board order, with the line "Weekday averages of the first 4 of the N series switched on." when there are more.
   - "Show in the chart" writes the pair in the board's format.
   - The old format `series=a,b` is still read (tested).
4. **Aftermath value.** "No clear effect" when nothing is clear, "4+ days" when the effect is still clear at +3. The Drivers and Aftermath tab values always use the default measure (Sleep score) and the default habit (3 or more alcoholic drinks), whatever is chosen inside the tab (tested through the requests made).
5. **Progress mini.** Sorted by relative change, |last ÷ first − 1|; better series are lit.

## Part A — Page and tabs

- **Switching by style.**
  - The seven routes render one slot, `InsightsScreen` (`features/statistics/styled-insights.tsx`), with their address and their Classic page. The Classic page is passed with the same props as before, so the other styles render the same tree.
  - Studio overrides the slot with `StudioInsights` (`app/style-overrides.ts`).
  - Mapping of addresses to tabs: `/statistics/insights` and `/all-series` open Overview; `/drivers` opens Drivers (Habits) and `/best-days` opens Drivers (Best days); `/aftermath`, `/progress` and `/my-charts` open their tab.
  - Tab links keep `days`. The Habits / Best days control moves between `/drivers` and `/best-days`.
- **Tabs.** `StudioTabs` with no area and a new `neutral` accent (the name turns to the text colour on hover). The minis use a new `neutral` tone of `MiniBars`: grey bars (`mini-lit`), with the lit bar in the text colour (`ink`).

| Tab | Value | Mini |
|---|---|---|
| Overview | links found | the 12 strongest links, by strength word, strongest last |
| Drivers | largest clear difference for Sleep score, with a short habit name ("−7 after a drink") | the differences, largest first, clear ones lit |
| Aftermath | "N days to recover", "4+ days" or "No clear effect" | the day-by-day difference of the first outcome |
| Progress | "N of M better" | relative changes, sorted, better ones lit |
| My charts | number of charts | one neutral bar per chart, as tall as its number of series |

- **Not enough data.** A tab shows a dash and the days still needed:
  - Overview: `readiness.daysNeeded`;
  - Progress: `daysRemaining`;
  - Drivers: the fewest days a habit still needs on its two sides;
  - Aftermath: the trigger days plus the baseline days of its first outcome;
  - otherwise the tab says "not enough days yet".
- **Texts.** English and French in `language/messages/{en,fr}/studio-insights.ts`.

## Part B — Overview

1. **Matrix** (`link-matrix-view.ts`, `ui/studio/insights/LinkMatrix`):
   - Rows and columns: the series that have a link in the period, in the area order of the sidebar (Body, Sleep, Activity, Heart, Drinks, Social, Learning, Gym, then Mood and Energy). Each label carries its area dot.
   - Shape: a lower triangle, each pair once; a pair without a link shows its empty cell.
   - Dots: in the together or opposite colour, popping in diagonal by diagonal (50 ms apart).
   - Interaction: each dot is a button named like "Alcoholic drinks and Sleep score, opposite, next day, strong, 212 days". A click, a tap or Enter chooses it; the strongest link (`links[0]`) is chosen first.
   - Below: the legend "together · opposite · larger = stronger".
   - Width: the matrix scrolls sideways inside its own block, never the page.
   - With no link in the period, the area shows today's message (for example "Links need 21 days with both values. The closest pair has 12: 9 more days.") and the "longer period" button.
2. **Pair detail** (`pair-view.ts`, `PairDetail`, `PairScatter`):
   - Top: the two series with their dots and the strength chip.
   - Sentence: "When one goes up, the other goes down, next day." or "They rise and fall together, same day."
   - Scatter: in the colour of the second series, axes only, no guide line.
   - Figures: Strength, Timing and Based on (days). Last line: "A link says two series move together. It is never a cause.", plus "Show in the chart".
   - Pairing: the lag comes from the API's timing (0 for `sameDay` and `followingDay`, 1 for `nextDay`, `nextNight` and `oneDayLater`, as `series-links.ts` measures it). Each value of the first series is paired with the value of the second series `lag` days later.
   - Points are placed between their lowest and highest values. No other statistic is computed.
3. **Series board** (`SeriesBoard`):
   - Order: the day and week sentences, the board chart with presets and legend, the weekday averages (bars in the series colour, values and days) and the rows in real units, with the shared day reading.
   - Studio type: the theme text tokens are remapped to the Studio ones inside the block, so the shared components keep their behaviour.

## Part C — The other tabs

1. **Drivers.**
   - Habits: the outcome selector at the top. One row per habit (`ComparedRows`) with a dumbbell on one shared axis: without in grey, with in the outcome's colour, joined by a bar. Then the difference, its interval and its days.
   - Uncertain line: drawn grey, with its difference in grey and an "Uncertain" chip.
   - Habit lacking days: says what it needs ("Needs 2 more days with it").
   - Best days: the same rows with the best-day and worst-day averages and no dumbbell (see Deviations).
   - Both modes keep their sentence and notes.
2. **Aftermath.**
   - Top: the ten habits as pill buttons, then the API's sentence ("Clear after any alcoholic drink: …").
   - Columns: one per outcome (`AftermathBars`): four bars from zero (Day, +1, +2, +3), whiskers over the interval, the value above or below, and grey when not clear. Each column ends with "Clear until the next day" (the API's moment text) or "Never clear".
   - Kept: changing, adding (up to 4) and removing outcomes, the baseline, and "measured together".
3. **Progress.**
   - Headline: "6 of 21 series are better than in your first 14 days" (the count of better series, then the line), followed by the API's sentence.
   - Tiles: one per series (`ProgressCurve`), a curve from the first average to the last, drawn up or down with the real direction. It is in the series colour when better and grey otherwise; a series with too few days shows its values with no curve.
4. **My charts.**
   - The state and actions moved into `use-my-charts.ts`, used by both the Classic page (markup unchanged) and the Studio tab.
   - Studio shows the existing `MyChart` items in two columns of tiles with their controls (up, down, edit, delete) and a dashed "New chart" tile. The ready-made charts and the editor are unchanged.

## Part D — Motion, tokens, phone

- **Motion.**
  - Entrance: blocks and rows fade up with a stagger, dots pop, bars grow and curves draw.
  - Curves: drawn with `pathLength="1"` and a 1 → 0 dash offset, never a measured length.
  - Reduced motion: every animation sits under `prefers-reduced-motion: no-preference`, checked by `insights-motion.test.ts` on all eight new stylesheets.
  - Live: with reduced motion, 0 animations on all five tabs. With motion they run (for example 64 on Progress) and all end. The curves end at dash offset 0.
- **Tokens** (`style/studio/studio-tabs-tokens.ts`):
  - colours `insights.together`, `opposite`, `cell` and `rule`;
  - sizes `insights*`, radii `insightsCell` / `insightsTile` / `insightsBar`;
  - motion `insights*`, easing `insights`;
  - factors `insightsPoint`, `insightsQuiet`, `insightsAftermathHalf`;
  - layout `insightsLabelTurn`.

| Colour | Dark | Light |
|---|---|---|
| Together | `#e9e9e9`: 14.48 on the panel, 12.46 on a cell | `#3a3a3a`: 11.37, 9.98 |
| Opposite | `#ff7a59`: 6.85, 5.89 | `#c43e1c`: 5.18, 4.55 |
| Cell / rule | `#262626` / `#2a2a2a` | `#f0f0f0` / `#e3e3e3` |

- **Series colours.**
  - `style/studio/series-tones.ts` maps a tone to `--color-area-<area>-accent` or `--color-marker-neutral`.
  - `features/statistics/studio/series-colors.ts` (`seriesColorOf`) is the one mapping from a series to that token, tested.
  - Every tone keeps at least 3 : 1 on the Studio panel in both themes: the lowest is 3.15 (Body, light) and 3.23 (Gym, light).
  - Components only pass the token through an inline `--tone`.
- **Phone (390 px).**
  - Tabs: the Studio phone pattern. On a phone a tab may show a short name (`StudioTab.shortLabel`, used only here: "Ensemble", "Graphes" in French); the full name stays for screen readers.
  - Period: the "Since start" segment reads "All" / "Tout".
  - Layout: the matrix scrolls inside its block and the pair detail goes under it. Drivers rows stack, and long habit names wrap.
  - Measured at 390 px: no horizontal page overflow on any tab.

## Deviations

1. **Period on Overview only, no guide line, one board chart:** the lead's answers 1–3. They depart from Part A.4 and Part B.1 as approved.
2. **Best days rows have no dumbbell.** Each series has its own unit, so a shared axis would mean nothing, and the Classic Best days tab has no bars either. The rows keep every figure.
3. **Order of the lower part of Overview:** sentences, board, weekday averages, rows (the rows are 22 series long, so the weekday averages come before them).
4. **Drivers tab value with no clear difference:** "No clear effect", by analogy with the lead's answer for Aftermath (the spec did not say).
5. **Uncertain rows show their difference in grey with the chip.** The Classic table shows the word "Uncertain" in place of the difference. The accessible name adds ", uncertain".
6. **The matrix is a labelled group of buttons, not an ARIA grid.** A grid promises arrow-key movement, which the spec does not ask for.
7. **New UI props:** `StudioTab.shortLabel` and the `neutral` accent and mini tone. Other Studio pages do not pass them and are unchanged.
8. **Aftermath bar values under 1** keep one decimal ("+0.3" rather than "+0").
9. **The chosen pair is not kept in the address.** It resets to the strongest link on a new visit or period.
10. **My charts has no "New chart" button in the header;** the dashed tile does it.

## Verification

| Check | Result |
|---|---|
| Web suite | 301 files, 5,188 tests passed |
| API unit suite | 343 files, 5,183 passed, 2 skipped |
| Contracts | 35 files, 539 passed |
| Updater / release | 202 / 23 passed |
| Integration (`Database target: host 127.0.0.1:5432, database lifeos_test`) | 42 files, 429 passed |
| `npm run lint`, `npm run format:check`, `npm run build` | pass |

New test files (tests per file):

| File | Tests |
|---|---|
| `app/studio-insights.test.tsx` | 25 |
| `features/statistics/studio/insights-tab-summaries.test.ts` | 17 |
| `features/statistics/studio/overview-views.test.ts` | 12 |
| `features/statistics/studio/readings-studio-view.test.ts` | 12 |
| `features/statistics/studio/insights-motion.test.ts` | 9 |
| `style/studio/studio-insights-look.test.ts` | 8 |
| `ui/studio/insights/insights-parts.test.tsx` | 7 |
| `features/statistics/studio/series-colors.test.ts` | 3 |
| `features/statistics/studio/studio-insights-period.test.ts` | 3 |

**Live run.**

- **Database:** a scratch `postgres:18` container on 127.0.0.1:5433 with `lifeos_test` and the preview demo data (120 days, 8 links, profile "Alex").
- **API:** on 4100 from `apps/api/dist` with the preview environment: "Outbound variables empty: 14 of 14", "Automatic Garmin sync is off". Headless Edge blocked every non-local request.
- **Not touched:** `lifeos`, port 4000 and `.env`.
- **Clean-up:** the container, the servers and Edge were stopped at the end, and Docker Desktop was stopped again.

**Atlas, Classic and Source comparison.**

- Scope: the seven Insights addresses, both themes, 1920 and 390 px, reduced motion, page clock frozen. The untouched build was made before the first edit, served on 5175; the new build was served on 5176.
- Result: 84 of 84 cases have identical element records (position, size, colour, font). Pixel byte differences range from 0 to 48.
- Noise floor: the untouched build captured against itself on Source gives the same numbers on the same pages (9, 24, 48), so the differences are drawing noise.

**Screenshots** (`docs/reports/0086-studio-insights/`, Studio):

- `overview-top-`, `overview-series-`, `drivers-habits-`, `drivers-best-days-`, `aftermath-`, `progress-` and `my-charts-`, each at `1920` and `390`, in `default` and `default-dark`. The Drivers, Aftermath, Progress and My charts shots are full height.
- `hover-tab-progress-1920-default` and `hover-tab-drivers-1920-default-dark`: a closed tab hovered, lifted, its mini waving.
- `motion-midway-overview-1920-default-dark` and `motion-midway-progress-1920-default`: frames taken with animations slowed to 5 %.
- The Aftermath shots use the habit "Any alcoholic drink". The default habit has only 2 trigger days in the demo data, so its tab reads "– 3 more days" (real data).

## Files

- **Web, new:**
  - `features/statistics/styled-insights.tsx`, `features/statistics/use-my-charts.ts`
  - `features/statistics/studio/`:
    - pages and frames: `StudioInsights.tsx`, `StudioInsightsPanel.tsx`, `OverviewTab.tsx`, `PairDetail.tsx`, `SeriesBoard.tsx`, `WeekdayBars.tsx`, `DriversTab.tsx`, `AftermathTab.tsx`, `ProgressTab.tsx`, `MyChartsTab.tsx`, `StudioReading.tsx`
    - views: `studio-insights-tabs.ts`, `insights-tab-summaries.ts`, `studio-insights-period.ts`, `link-matrix-view.ts`, `pair-view.ts`, `readings-studio-view.ts`, `series-colors.ts`
    - stylesheets: `overview.module.css`, `reading-tabs.module.css`, `my-charts-tab.module.css`
  - `ui/studio/insights/`: `LinkMatrix`, `PairScatter`, `ComparedRows`, `AftermathBars`, `ProgressCurve`, `ChoicePills`, `SeriesName` (with `SeriesDot`), `StrengthChip`, with their stylesheets and `index.ts`
  - `style/studio/series-tones.ts`
  - `language/messages/{en,fr}/studio-insights.ts`
- **Web, changed:**
  - `app/InsightsRoutes.tsx`, `app/style-overrides.ts`
  - `features/statistics/MyChartsPage.tsx` (uses `use-my-charts`), `features/statistics/insights-period.ts` (`datesText` exported)
  - `ui/studio/index.ts`, `ui/studio/chart-marks.ts` + `.module.css` (`mini-lit`, `ink`), `ui/studio/tabs/MiniBars.tsx` (`neutral` tone), `ui/studio/tabs/StudioTabs.tsx` + `.module.css` (`neutral` accent, `shortLabel`)
  - `style/index.ts`, `style/studio/studio-tabs-tokens.ts`, `style/studio/studio-tabs-contrast.ts`
  - `language/messages/{en,fr}/index.ts`
- **Web tests:**
  - new: the nine files above
  - changed: `app/studio-style.test.tsx` (Insights left the list of pages shown exactly as Atlas)
- **Docs:**
  - this spec with the approval, this report and its screenshots
  - `docs/decisions/ADR-0055-insights-in-the-studio-style.md`
  - `docs/architecture.md` (The Studio window; new section "Insights in Studio")
  - `docs/features.md` ("Statistics: Insights", Studio paragraph)
- **Not changed:** API, contracts, database.

## Proposals for later specs

1. **Backend redo of Insights:** return each link's coefficient, and its lag in days, with the strength word. The matrix could then size dots continuously, the pair detail could show the number, and a measured guide line could join the scatter without being invented.
2. Give Drivers, Best days, Aftermath and Progress a `days` parameter, so the period selector can apply to every tab.
3. Return the days still needed for Drivers and Aftermath, as `readiness.daysNeeded` does for links, instead of the web deriving them from group counts.
4. Arrow-key movement between the dots of the matrix (a real grid), and keep the chosen pair in the address.
5. If other French Studio pages get long tab names, use `StudioTab.shortLabel` there too.
