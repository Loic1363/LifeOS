# Report 0076 — Charts: whole columns only, never cut

## Status

Done. Every acceptance criterion is met and every check passes.

- **One rule in the shared chart layer.** `ui/charts/whole-columns.ts` turns a width into a number of whole columns (`wholeColumnsIn`). It keeps the newest columns and always today (`newestColumns`). `ui/charts/use-whole-columns.ts` measures the exact width of a chart's room and gives that number.
- **The small matrices of the Drinks tabs are fixed.** They were the only chart that cut a column. Each now shows the newest whole columns its room holds. When not one column fits, the small matrix gives way to the tab's value and shows nothing.
- **The title of the tab matrices is fixed.** On Water, Coffee, Energy and Weight, "Every day since …" could name a day before the first day shown. It now names the first day shown, or the first measured day when the matrix starts in the "not logged" weeks before it.
- **Dots per week can no longer overflow.** Each week has a least width. Below about 330 px for 12 weeks, the oldest weeks are now dropped.
- **Day matrix:** it already dropped whole weeks; it now counts them with the shared helper, with the same result.
- **Nothing else changed.** 304 page pairs were compared with the build before this task. The only differences are the dropped columns (see "Unchanged pages").

Things to know before you try it:

- **At 1440 × 800 the small matrices are short.** Weight shows no column at all, Energy one or two, Alcohol three to five. Those are the columns that were whole before; the others were cut or hidden. See "Open questions".
- **I could not reproduce the cut at 1920 × 960.** With demo data, with two weeks of 34 drinks, and with scrollbars shown, the build before this task showed every small matrix whole at that size. It cut at 1440 × 800: 4 columns in English, 2 in French. The fix counts columns from each tab's room, whatever the values, so it also covers the cut you saw.
- **Nothing is released.** The version is unchanged. No migration. No new dependency.

## Checks

All ran on 23 December 2026, after the last change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4534 tests (4521 before). Contracts: 525. API: 5029 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 428 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174. The build before this task (copied before the first edit) on 5175, the new build on 5176. Headless Edge, scratch database (`127.0.0.1:5433`, `lifeos_test`, demo data). The 14 outbound variables empty, Garmin sync off. No request to an outside address |

## The charts and what happened to each

"Room" means the width a chart is given. Paths are under `apps/web/src`.

| # | Chart | File | Pages and style | Status | Why |
| --- | --- | --- | --- | --- | --- |
| 1 | Small matrix of a tab | `ui/studio/tabs/MiniColumns.tsx` | Drinks, Tabs layout, the five tabs (Studio) | **Fixed** | Fixed 7 px squares in a box that hid what overflowed, aligned right: the oldest column was cut. It now shows the newest whole columns its room holds |
| 2 | Day matrix | `ui/studio/DayMatrix.tsx`, `matrix-layout.ts` | Drinks, Tabs layout, every tab panel; Drinks, Sidebar layout, the "Every day" sub-pages (Studio); style guide | **Already whole** | It already dropped whole weeks; its count now comes from the helper, with the same result. Its title is built from the first day shown |
| 3 | Title of the tab matrices | `features/areas/studio/tabs/tab-matrices.ts` | Water, Coffee, Energy and Weight tabs (Studio) | **Fixed** | Named the first measured day even when the matrix started later |
| 4 | Dots per week | `ui/studio/DotColumns.tsx` | Drinks, Alcohol tab and Sidebar "Drinks" (Studio); style guide | **Fixed** | A week has a least width (18 to 44 px); below about 330 px for 12 weeks the row was wider than its box. Measured whole at every size tested, before and after |
| 5 | Squares per week or per day | `ui/studio/tabs/SquareColumns.tsx` | Drinks tabs: alcohol-free days, water, coffee, energy (Studio) | Already whole | The columns share the room and the squares are sized from it |
| 6 | Bar of squares | `ui/studio/tabs/SquareBar.tsx` | Alcohol counter, Weight (Studio) | Already whole | One row with no time axis; squares narrow, none is cut |
| 7 | Columns on tracks | `ui/studio/TrackColumns.tsx` | Drinks, Sidebar layout (Studio) | Already whole | The columns share the room |
| 8 | Thin columns | `ui/studio/ThinColumns.tsx` | Drinks Overview and sub-pages, Sleep (Studio) | Already whole | The columns share the room |
| 9 | Day strip | `ui/studio/DayStrip.tsx` | Drinks Overview, Sleep (Studio) | Already whole | 14 or 7 days chosen from the room; the days share it |
| 10 | Bar chart (SVG) | `ui/charts/BarChart.tsx` | Drinks, Activity, Heart, Sleep, Gym, Routines statistics, the Classic Today week (Classic, Source, Atlas); style guide | Already whole | Every bar gets its share of the room |
| 11 | Series chart, bar types (SVG) | `ui/charts/SeriesChart.tsx` | Insights, My charts (every style); style guide | Already whole | Bars sit inside their slot; days are grouped into weeks or months when bars get too thin |
| 12 | Day bars | `ui/charts/DayBars.tsx` | Atlas Today, On the road (the week) | Already whole | Seven days share the room |
| 13 | Weekday averages | `features/statistics/WeekdayAverages.tsx` | Insights Overview (every style) | Already whole | Seven bars share the room |
| 14 | Night bars | `ui/studio/NightBars.tsx` | Sleep (Studio) | Not concerned | One row per night on a clock scale |
| 15 | Difference bars, water per day | `features/statistics/ComparisonTable.tsx`, `features/areas/studio/WeekDayRows.tsx` | Insights tabs, Drinks (Studio) | Not concerned | Horizontal bars, one per row |
| 16 | Lines and areas | `LineChart`, `TrendChart`, `Sparkline`, `StackedAreaChart`, `OverlayChart`, `BoardChart`, `RadarChart`, `WeightLines` | Every style | Not concerned | No columns |
| 17 | Meters and rings | `SegmentedMeter`, `RingGauge`, `ProgressRing`, `ProgressBar` | Today, Drinks | Not concerned | No time axis |
| 18 | Calendar month, chart legends | `ui/calendar/MonthGrid`, `ui/studio/MarkLegend` | Calendar, legends | Not concerned | Not a chart of data over time |

## Measures

A script reads every square, dot, column and bar of a page. It intersects each one with the clipping boxes above it, including the 2 px of room the wave gives. It counts the items that are whole, partly visible, or fully hidden (zero-value bars, charts hidden on the phone).

| Pages | Sizes | Languages | Runs | Partly visible |
| --- | --- | --- | --- | --- |
| Drinks, Tabs layout, five tabs | 1920 × 960, 1440 × 800, 390 × 844 | EN, FR | 30 at rest | 0 |
| Same, wave on every closed tab (Alcohol open, then Water open) | 1920 × 960, 1440 × 800 | EN, FR | 8 runs, 288 frames taken 100 to 900 ms after the pointer enters | 0 |
| Drinks, Sidebar layout, 8 sub-pages | three sizes | EN, FR | 48 | 0 |
| Sleep (Studio), 6 views | three sizes | EN, FR | 36 | 0 columns. One night row of "All nights" is cut at the edge of the list, which scrolls: rows, not concerned |
| Atlas: Drinks, Sleep, Activity, Heart, Gym, Today, 7 Insights tabs; Classic and Source: Today, Drinks | three sizes | EN, FR | 102 | 0 |
| Style guide: Studio section; Charts section | 1920 × 960; 1920 × 960 and 390 × 844 | EN; EN and FR | 3 | 0 |
| Two weeks of 34 drinks, tabs | three sizes, scrollbars hidden and shown | EN, FR | 10 | 0 |

Dark theme throughout. The frames really fall mid-wave: up to 70 squares are scaled at once in one tab.

**Small matrices, columns shown (demo data, dark):**

| Size | Alcohol | Water | Coffee | Energy | Weight |
| --- | --- | --- | --- | --- | --- |
| 1920 × 960, EN and FR | 12 of 12 | 14 of 14 | 14 of 14 | 8 of 8 | 8 of 8 |
| 1440 × 800, EN | 3 | 7 | 10 | 1 | 0 |
| 1440 × 800, FR | 5 | 4 | 9 | 2 | 0 |
| 390 × 844 | hidden on the phone, as before | | | | |

- **Today and the value.** Whenever a small matrix shows a column, its last column is today. The value never overlaps the matrix: the smallest gap between them is 12.19 px, the tab's own gap. No value is cut by its ellipsis.
- **The build before this task at 1440 × 800.** The new build keeps exactly the columns that were whole there. The old one also drew partly visible columns, cut by up to 5.7 px (4 in English, 2 in French), and hid many more.
- **Day matrix titles.**
  - Tabs layout, 1920 and 1440: "Every day since 26 August", 120 days.
  - Tabs layout, phone: "Every day since 7 September", 108 days.
  - Sidebar layout, phone: "Every day since 31 August", 115 days.
  - In each case the title names the first square, and the last square is today.

## Unchanged pages

The build before this task and the new build ran side by side on the same data. Every element was compared by position, size, color, font and text. The small matrices were compared column by column, aligned from today.

| Compared | Pairs | Result |
| --- | --- | --- |
| Drinks, Tabs layout, 5 tabs; dark and default; 3 sizes; EN and FR | 60 | 40 identical. The 20 at 1440 × 800 differ only by the dropped columns: every column kept is identical, and none of those dropped was whole before. Weight's empty box has a height of 0 instead of 47 px |
| Drinks, Sidebar layout, 8 sub-pages; dark, 3 sizes, EN and FR; default, 1920 and 390, EN | 64 | Identical |
| Sleep (6 views), Body and Today in Studio; dark, 3 sizes, EN and FR | 48 | 47 identical. One Today page showed a clock one minute later between the two loads; measured again, identical |
| Atlas: Drinks, Sleep, Activity, Heart, Gym, Today, 6 Insights tabs; dark, 3 sizes, EN and FR; default, 1920 and 390, EN | 96 | Identical |
| Classic and Source: Today and Drinks; dark, 3 sizes, EN and FR | 24 | Identical |
| Style guide, Studio and Charts sections; dark, 3 sizes, EN and FR | 12 | Identical |

## Screenshots

In `docs/reports/0076-whole-columns/`, demo data.

| Screen | Files |
| --- | --- |
| The five Drinks tabs, 1920 × 960, dark, English | `alcohol-1920x960-dark-en`, `water-1920x960-dark-en`, `coffee-1920x960-dark-en`, `energy-1920x960-dark-en`, `weight-1920x960-dark-en` |
| The same in French | `alcohol-1920x960-dark-fr`, `water-1920x960-dark-fr`, `coffee-1920x960-dark-fr`, `energy-1920x960-dark-fr`, `weight-1920x960-dark-fr` |
| Before and after, the page that changed (1440 × 800, dark) | `drinks-tabs-before-1440x800-dark-en`, `drinks-tabs-after-1440x800-dark-en`; the tab row in French, `tab-row-before-1440x800-dark-fr`, `tab-row-after-1440x800-dark-fr`, and the same enlarged twice (`-zoom`) |
| Mid-wave, Water hovered at 1440 × 800 | `tab-row-water-hovered-mid-wave-1440x800-dark-en` |
| Default theme | `alcohol-1920x960-light-en`, `alcohol-390-light-en` |

## What changed

| Area | Files |
| --- | --- |
| Shared chart layer | `ui/charts/whole-columns.ts` (new): `wholeColumnsIn({ width, column, gap })` and `newestColumns(columns, count)`. `ui/charts/use-whole-columns.ts` (new): measures the exact width of its element, keeps the chart style's fallback width while there is no layout |
| Charts | `ui/studio/tabs/MiniColumns.tsx` and `.module.css`: a measuring wrapper (`.room`) that fills the tab's chart box and keeps its alignment (`justify-content: inherit`). `ui/studio/DotColumns.tsx`: the newest weeks whose least width fits. `ui/studio/matrix-layout.ts`: the number of weeks through `wholeColumnsIn` |
| Feature | `features/areas/studio/tabs/tab-matrices.ts`: the title of the matrices padded with "not logged" weeks |
| Tests | `ui/charts/whole-columns.test.ts` (new, 6 tests), `ui/studio/tabs/mini-columns.test.tsx` (new, 4 tests); one new test each in `ui/studio/dot-columns.test.tsx`, `ui/studio/day-matrix.test.tsx` (first-day title at a narrow width) and `features/areas/studio/tabs/tabs-figures.test.ts` (first-day title of a padded matrix) |
| Documents | `docs/architecture.md` (the Tabs and Charts rows), `docs/specs/0076-whole-columns.md` (spec, verbatim) |

All paths under `apps/web/src` unless they start with `docs`.

## Deviations

- **The helper is used by the charts whose columns have a fixed or least width.** Those are the small matrices, the day matrix and the dots per week. The spec asks to use the helper "in every chart of the list", but the other charts have no least column width: they share their room, so a column gets narrower but is never cut. Giving them one would have meant new sizes, and changes in Classic and Source, which are frozen. I took the conservative reading and left them unchanged, marked "already whole".
- **A small matrix with no room for one column shows nothing.** "Today always stays" and "the matrix gives way" conflict when a tab's value takes the whole tab. I followed the sentence about tabs: the value wins. This happens at 1440 × 800 for Weight, and for Energy too with heavy data in French.
- **The squares that remain keep their heights.** The heights in a small matrix are still scaled to its 8 to 14 days, so a column looks the same whether or not older ones are dropped.
- **Padded matrices keep naming their first measured day.** The "not logged" weeks added before it (so that a tab shows twelve weeks at least) still do not move the title earlier. Only a later first shown day does.
- **The small matrices measure their exact width.** It is measured to fractions of a pixel, because a width rounded up could let one more column through. The day matrix and the dots keep the existing whole-pixel measure, and no cut was found with it.

## Open questions

- **At 1440 × 800 the small matrices of Weight and Energy are empty or nearly so.** Their values with words ("+0.2 kg from alcohol", "1,890 kcal this month") leave them 0 to 17 px. Do you want shorter words beside the value at that width? That would be a layout change, out of scope here.
- **If you still see a cut at 1920 × 960 on your own data,** a screenshot with the tab values would let me reproduce it. On the data tested here, the build before this task showed every column whole at that size.

## Proposals for later specs

- The summary that screen readers hear for "Drinks per week" still describes the 12 weeks when some are dropped (below about 330 px only). It could name the weeks shown, as the day matrix does.
- The tab values could drop their words ("from alcohol", "this month") when a tab gets narrow, so the small matrix keeps a few columns.
