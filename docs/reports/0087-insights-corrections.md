# Report 0087 — Insights corrections in Studio

## Summary

Done. Every part of the spec is built and tested; the full checks pass.

- **Frame.** On every Studio tab page the Studio ground now starts at the sidebar line and at the top bar line. `StudioTabs` claims the whole main area itself, so the areas and Insights use one mechanism. The per-area list in `AppLayout` is gone.
- **Overview.** It ends with the matrix and the pair detail. The scatter draws its least-squares line only when the slope agrees with the link.
- **What helps.** The Drivers tab is now "What helps" in English and "Ce qui aide" in French. The addresses and the Habits / Best days control are unchanged.
- **Notes.** The notes of What helps (both modes), Aftermath and Progress sit behind an "i" button named "How this is measured", placed after the headline. It works with mouse, touch and keyboard, and focus returns to the button when it closes.
- **Progress.** Series with a verdict get a tile drawing their own 7-day average, the two 14-day windows and their averages. One quiet line names the series with too few days.
- **Aftermath.** A difference that rounds to zero reads "0".

No API, contract or database change. Atlas, Classic and Source are unchanged: 108 of 108 cases (Insights, Today, Body) have identical element records. The few differing pixel bytes match the old build captured against itself.

## Part A — The Studio frame reaches the lines

- **What was wrong.** Before the change, the area pages already filled the main area: the shell's `bleed` mode was switched on by a list of the six windowed areas in `app/AppLayout.tsx`. Insights was not in that list. Its `#111111` Studio ground sat inside the `#161616` canvas, with a gutter before the sidebar and top bar lines (pixels sampled on the before shots).
- **The fix, in one place.**
  - New `ui/AppShell/whole-main-area.ts`: the shell keeps a count of claims, and `useWholeMainArea()` claims the main area while a frame is mounted. `AppShell` bleeds while at least one claim is held.
  - `StudioTabs` calls `useWholeMainArea()`, so every Studio tab page bleeds: Drinks, Sleep, Social, Activity, Heart, Body and Insights.
  - `AppLayout` keeps `bleed` only for the calendar and Files; its `useOnWindowedArea` list is removed.
  - The content keeps the `StudioTabs` maximum width (`--studio-size-content-max`) and page padding (`--page-space`).
- **Today.** Studio Today has no Studio frame. Its ground is the page canvas, which already reaches both lines with no inner rectangle (shot `today-1920-default-dark`), so it is unchanged.
- **Tests:** two in `AppShell.test.tsx` (claim, release, no shell) and two in `studio-insights.test.tsx`:
  - Studio Insights and Body bleed, and Today does not;
  - Atlas Insights keeps its frame.

## Part B — Overview

1. **Removed from Studio Overview:** the Today / This week sentences, the "All series together" board with its presets, legend and rows, and the weekday averages. The Classic pages keep them; their modules (`all-series-view`, `SeriesLegend`, `SeriesRows`, `insights-view`, `series-selection`, `use-brought-series`) all still have Classic users.
2. **`/statistics/insights/all-series` in Studio** opens Overview at the top; nothing scrolls (tested with a `scrollIntoView` spy).
3. **Studio-only code removed:**
   - `SeriesBoard.tsx`, `WeekdayBars.tsx` and `opensAtSeries`;
   - the series parameter and scroll effect of `OverviewTab`;
   - their styles in `overview.module.css` (`.lower`, `.sentences`, `.board`, `.week*`, `.pairFoot` and their motion);
   - the messages `overview.showInChart` and `overview.firstFour` (English and French).

   The "Show in the chart" button of the pair detail only filled the removed board, so it went with it (see Deviations). No token had the removed parts as its only user.
4. **Trend line.**
   - `trendLineOf(points, direction)` in `pair-view.ts` is the one pure function. It fits the least-squares line of the placed points over the range of their first values and returns it only when the slope is positive for "together" or negative for "opposite".
   - It returns nothing for a flat line, a single first value or fewer than two points.
   - An end that would leave the plot is moved along the line to its edge.
   - `PairScatter` draws it as a path with `pathLength="1"` in `--studio-color-text` at `--studio-factor-insights-quiet` (0.75), drawn in with the other curves and still under reduced motion.
   - Tested: 6 cases in `overview-views.test.ts`, one part test, and two page cases (a falling pair draws a falling line; a rising pair opposite draws nothing).

## Part C — What helps

- **Renamed:** "What helps" / "Ce qui aide" in the tab and the phone short name.
- **Accessible name of the mode control:** "What helps mode" / "Mode de « Ce qui aide »".
- **Unchanged:** `/statistics/insights/drivers` and `/best-days`, and the Habits / Best days control.
- **No document title:** the web sets none, so there was none to change.
- **Classic:** keeps "Drivers" (`statistics.tabs.drivers`).
- **Tested:** the tab names in both languages, the tab link still going to `/drivers`, and the old addresses.

## Part D — Notes behind an information button

- **Component.** `ui/studio/insights/MeasureNotes` is the one shared component. It reuses the `InfoGlyph` of `InfoTip` (now exported) and its placement helper (`info-tip-place`), kept inside the tab panel and the window.
- **Placement.** `StudioReading` no longer prints the notes. It puts the button after the API sentence (What helps in both modes, Aftermath). In Progress it goes after the headline "N of M series are better…", through a new `headline` prop. The lines are the same strings as before.
- **Behaviour:**
  - Activating the button (click, tap, Enter, Space) opens a non-modal `role="dialog"` named "How this is measured", with the lines in `--studio-color-secondary` and `--studio-text-note`.
  - Focus moves into the popover, so a screen reader reads it.
  - Escape, the button, or a click or tap outside closes it, and focus goes back to the button. After a click outside, focus only comes back if nothing else took it.
  - Tab out of the popover also closes it.
- **Live probe** (`notes87.mjs`, real CDP input):

| Input | Result |
|---|---|
| Keyboard | Reached by Tab; Enter and Space open with focus in the box; Escape closes with focus on the button; Tab out closes |
| Mouse | A click inside keeps it open; a click on blank ground closes it and focus returns to the button |
| Real touch at 390 px | A tap opens; the box spans 30–370 px in a 390 px window with no page overflow; a tap on text closes it and focus returns to the button |
| Contrast of the lines | 6.26 : 1 in light, 6.58 : 1 in dark |

- **Tests:** 6 part tests and 6 page tests. The page tests check, for each of the four tabs, that no note is on the page and that every note is in the popover; they also cover Escape with focus back, the placement after the headline, and the French name "Comment c’est mesuré".

## Part E — Progress

1. **Too few days.** Series whose verdict is "too few days" get no tile. Under the tiles, one quiet line reads "Not enough days yet: Pages read" (demo data), in tile order. French: "Pas encore assez de jours : …".
2. **Each tile draws its series** (`ProgressCurve`, rewritten):
   - **Source of the values.** The Progress answer has only the two window averages, so the values come from the daily series of the Overview endpoint for the same period. `ProgressTab` calls `useStatisticsInsights(null)` (since start, the same cached query as Overview since start). `progressDailyOf` uses it only when its `from` / `to` equal the Progress `start` / `to`.
   - **7-day average.** Computed in the web by `weekAveragesOf`, with the API's own rule: 7 days, at least 4 values. The API's `averages` field is `null` for periods of 90 days or less, so it cannot be used throughout.
   - **Drawing.** A thin line (new size token `insightsProgressLine`, 1.5 px) broken at missing days, drawn with `pathLength="1"`. The first and last 14 days (the API's `slice(0, 14)` and `slice(-14)`) are two bands in `--studio-color-insights-cell`. Each band holds its average as a short segment in the text colour.
   - **Values.** The two values shown before now sit in a row under the plot: first at the left in the secondary colour, last at the right in the text colour.
   - **Kept:** the verdict word (Better, Worse, Uncertain) and the colour rule (series colour when better, grey otherwise).
   - **Removed:** the S-curve (`curveEnds`, `curvePath`, the end dots and the token `insightsCurveDot`).
3. **The "Too few days" label.** No tile can show it any more, and the message `progress.tooFew` is removed. I could not reproduce the grey block on the demo data (Time awake is "Uncertain" there), so its exact cause is unknown (Open question 1).

**Tests.** `readings-studio-view.test.ts` (18 tests) covers:
- the 7-day average;
- the placement of the windows and the levels;
- no plot without values;
- the period check;
- tiles without "too few days" and the waiting line in both languages.

The page test checks 21 tiles, no "Too few days", and two bands and two segments per tile.

## Part F — Aftermath

- `barFigure` (the one-decimal values under 1) returns the plain zero figure when the rounded value is 0.
- `signedFigure` returns the unsigned figure when the formatted value equals the formatted zero of its unit.
- Tested: 0.04, −0.04, −0.3 and 0 read "0", "0", "−0.3", "0"; ±0.2 points read "0", and −9.2 reads "−9".

## Deviations

1. **Insights is now as wide as the area pages.** At 1920 px its content was 1,576 px wide (the shell gutter of the old inset plus the page padding). It is now 1,640 px, the same width and position as Body and every other Studio tab page. The content maximum width and page padding tokens are unchanged, and Today and Body did not move. Keeping Insights narrower would have needed a padding of its own, against "fix it once … so all of them change together".
2. **"Show in the chart" is gone from the pair detail.** It only wrote the pair into the removed board.
3. **The mode control's accessible name** now reads "What helps mode", since Part C asks to rename accessible names. Its two options and its address are unchanged.
4. **The trend line is kept inside the plot.** When the fitted line would leave the range of the values at an end, that end is moved along the line to the edge of the plot.
5. **The notes popover takes the focus when it opens** and also closes on Tab. This way screen readers read it and it never stays open behind the focus.
6. **The Progress values sit under the plot** instead of beside their segments. Beside the segments they covered the line of most series at 240 × 90.
7. **Part F is done in the shared `signedFigure`,** so the What helps tab value can never show "−0" either.
8. **The Progress tiles wait for both answers** (Progress and Overview since start). If the two periods ever differ, a tile shows its values and verdict without a plot.
9. **Phone tabs.** The short tab name "What helps" / "Ce qui aide" wraps to two lines on a phone, as "My charts" already did.

## Verification

| Check | Result |
|---|---|
| Web suite | 301 files, 5,218 tests passed |
| API unit suite | 343 files, 5,183 passed, 2 skipped |
| Contracts | 35 files, 539 passed |
| Updater / release | 202 / 23 passed |
| Integration (`Database target: host 127.0.0.1:5432, database lifeos_test`) | 42 files, 429 passed |
| `npm run lint`, `npm run format:check`, `npm run build` | pass |
| Contrast and look tests (`style/studio`, stylesheet guard `test/style-literals.test.ts`, `insights-motion.test.ts`, `language/catalogues.test.ts`) | pass |

Changed test files (tests per file, each run alone):

| File | Tests |
|---|---|
| `app/studio-insights.test.tsx` | 33 |
| `ui/AppShell/AppShell.test.tsx` | 23 |
| `features/statistics/studio/overview-views.test.ts` | 18 |
| `features/statistics/studio/readings-studio-view.test.ts` | 18 |
| `ui/studio/insights/insights-parts.test.tsx` | 15 |

**Live run.**

- **Database:** a scratch `postgres:18` container on 127.0.0.1:5433 with `lifeos_test` and the preview demo data (120 days, profile "Alex").
- **API:** on 4100 with the preview environment: "Outbound variables empty: 14 of 14", "Automatic Garmin sync is off". Headless Edge blocked every non-local request (0 blocked in the comparison run).
- **Builds:** the untouched web build, made before the first edit, served on 5175; the new one on 5176.
- **Not touched:** `lifeos`, port 4000 and `.env`.
- **Clean-up:** the container, the servers and Edge were stopped at the end, the project database was brought down after the integration run, and Docker Desktop was stopped again.

**Atlas, Classic and Source comparison.**

- **Scope:** the seven Insights addresses, Today and Body, in both themes, at 1920 and 390 px, with reduced motion and the page clock frozen.
- **Result:** 108 of 108 cases have identical element records (position, size, colour, font). 99 are pixel-identical; 9 differ by 3 to 48 bytes.
- **Noise floor:** the old build captured against itself on the same pages gives the same numbers (9, 6, 20, 48), so these are drawing noise.

**Screenshots** (`docs/reports/0087-insights-corrections/`, Studio, full height unless noted):

- `overview-`, `what-helps-habits-`, `what-helps-best-days-`, `aftermath-` and `progress-`, each at `1920` and `390`, in `default` and `default-dark`. The Aftermath shots use the habit "Any alcoholic drink", which has more trigger days in the demo data.
- Popover open: `what-helps-habits-notes-open-1920-default`, `what-helps-best-days-notes-open-1920-default-dark` and `progress-notes-open-390-default`.
- The frame: `today-1920-default-dark`, `body-1920-default-dark` and `insights-frame-1920-default-dark` (the window at 1920 × 960).

## Files

- **Web, new:**
  - `ui/AppShell/whole-main-area.ts`
  - `ui/studio/insights/MeasureNotes.tsx` and `.module.css`
- **Web, changed:**
  - `app/AppLayout.tsx`
  - `ui/AppShell/AppShell.tsx`, `ui/index.ts`, `ui/studio/tabs/StudioTabs.tsx`, `ui/studio/InfoTip.tsx`
  - `ui/studio/insights/PairScatter.tsx` + css, `ProgressCurve.tsx` + css, `index.ts`
  - `features/statistics/studio/`: `OverviewTab.tsx`, `PairDetail.tsx`, `pair-view.ts`, `overview.module.css`, `studio-insights-tabs.ts`, `StudioReading.tsx`, `reading-tabs.module.css`, `DriversTab.tsx`, `AftermathTab.tsx`, `ProgressTab.tsx`, `readings-studio-view.ts`, `insights-tab-summaries.ts`
  - `style/studio/studio-tabs-tokens.ts`
  - `language/messages/{en,fr}/studio-insights.ts`
- **Web, deleted:** `features/statistics/studio/SeriesBoard.tsx`, `features/statistics/studio/WeekdayBars.tsx`
- **Web tests, changed:** the five files in the table above.
- **Docs:**
  - this spec (verbatim), this report and its screenshots;
  - `docs/architecture.md` (the main area claim, Insights in Studio);
  - `docs/features.md` (Insights in Studio).
- **Not changed:** API, contracts, database, ADRs.

## Open questions

1. **The grey "Too few days" block on Time awake.** No tile shows that label now, so it cannot come back in that form. If any grey block remains on your data, a screenshot would let me find its real cause.

## Proposals for later specs

1. **Backend redo of Insights:** let the Progress answer carry each series' daily values, or its 7-day average, for its own period. Then the Progress tab would not need the Overview answer, and the average rule would live in one place.
2. **Return `averages` for every period,** not only above 90 days, so no client recomputes the 7-day average.
3. **Show the trend line's coefficient** in the pair figures, once the API returns it (Proposal 1 of Report 0086).
