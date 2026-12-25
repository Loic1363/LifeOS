# Report 0079 — Studio polish series 2

## Status of the series

Done. The three parts of the spec are in, and the final check passes with no failure: nothing had to be fixed. Nothing is released; the version stays 0.19.0.

| Part | What it brought | Status |
| --- | --- | --- |
| 1 | Last night's bottom row: the hours of 14 nights as bars coloured by their score, the score of 6 weeks as a list of bars | Done |
| 2 | Duration's top row: a 30-night strip under the 7-night average, record bars for the last 30 nights, the matrix header with its key and marked nights, a loupe on hover; "Go to a night" no longer scrolls the page | Done |
| 3 | Stages' top row: deep sleep as a ring of the night's four stages, REM, Light and Awake as rows with their difference against the 30-night share and 7-night mini bars | Done |

## Final check

Run on 25 December 2026, once, after Part 3.

| Check | Result |
| --- | --- |
| `npm run test` | Contracts 532 of 532 (34 files); API 5,064 passed and 2 skipped of 5,066 (333 files); web 4,779 of 4,779 (267 files); updater 202 of 202 (12 files); release 23 of 23 (1 file) |
| `npm run test:integration` | 429 of 429 (42 files), on "Database target: host 127.0.0.1:5432, database lifeos_test". 31 migrations found, none pending: this series adds no migration |
| Build | Passes, built in parts because your preview was running (see below) |
| `npm run lint`, `npm run format:check` | Pass |

**No failure.** Every suite passed on its first run, so nothing was fixed.

**How the build ran.** Your preview was running (API 4000, web 5173), and its API runs from `apps/api/dist`, which the full `npm run build` empties. As the series rules ask, and as in Task 0078:

- `npm run build -w @lifeos/contracts`, `-w @lifeos/web` and `-w @lifeos/updater` ran as usual and passed;
- the API was compiled with its build configuration (`tsc -p tsconfig.build.json`, the builder of `nest build`) into a scratchpad folder, with no message and `main.js` included;
- `prisma generate` was not run: this series changes neither the schema nor the API.

**Not touched:** `lifeos`, `.env`, port 4000 and your preview. Every live run used a scratch container (`127.0.0.1:5433`) with every outbound setting cleared, and was removed afterwards. Docker stays on for your preview.

## Part 1 — Last night bottom row: hours coloured by score, weeks as a bar list

### Status

Done. The two square-column charts of Last night's bottom row are replaced. "Score every night" is unchanged.

- **"Hours and score per night"** (French « Heures et score par nuit »):
  - one rounded bar per night for the last 14 nights, 24 px wide with 6 px corners;
  - the height is the hours slept on a scale from 0 to 10 h;
  - the colour is the night's score level, with the four coral levels of the matrix:
    - a night without a score takes the grey of "No score";
    - a night not recorded has no bar, only an outlined empty slot.
  - The nightly goal is a dashed line, labelled "8 h" at its right end. There is no line while no goal is set.
  - Under each bar, on one baseline across the chart: the hours with one decimal in bold, then the day of the month in grey, the night shown in bold.
- **"Score per week"** is a list of the last 6 weeks, one row each:
  - the week label (W47) in grey;
  - a bar with rounded ends on a track: the score on a fixed scale from 0 to 100, in the Sleep coral, the current week in the brighter coral;
  - the average score in bold at the end.
  - "in progress" appears only in the box of the current week.
- **The Part 6 alignment rule holds** (measures below):
  - each block has the top and the bottom of "Score every night";
  - the bars' plot and their two label lines fit that height;
  - the week rows are spread evenly over it.
- **The animation:**
  - on first display, and when another night is chosen, the bars grow from the baseline one after another (700 ms, 35 ms apart, `cubic-bezier(.2,.8,.2,1)`);
  - the week bars grow from the left, 60 ms apart.
- **Hover or focus on a bar or a week:**
  - the others fade to 40 %;
  - a box shows the date, the hours and the score, for example "Mon 21 Dec, 7.5 h, score 76", or the week and its average, "W51, avg score 78".
  - A tap shows the box on a touch screen.
  - With reduced motion, nothing moves.
- **Removed, because nothing uses it any more:**
  - the fitted mode of the square columns (Task 0078 Part 6) and its `columnFoot` token;
  - the old "Score per week" chart model;
  - its "Average · nights scored" wording.
- **Kept:**
  - the square columns themselves, which Duration, Stages, Schedule and Drinks still use;
  - "Hours per night" on Duration.

### Measures (headless Edge, demo data, 25 December)

Blocks, plot tops and bottoms in page pixels; "plot top" is the matrix's first row of squares, the top of the bars' plot and the top of the first week row.

| Window | Language | Blocks, top to bottom (all three) | Plot tops (matrix, bars, weeks) | Bottoms (matrix last row, bars' labels, last week row) | Hours / day baselines | Under the row |
| --- | --- | --- | --- | --- | --- | --- |
| 1920 × 960 | English | 730 to 924 | 780, 780, 780 | 924, 924, 924 | 903 / 920 | 24 px |
| 1920 × 960 | French | 730 to 924 | 780, 780, 780 | 924, 924, 924 | 903 / 920 | 24 px |
| 1440 × 800 | English | 650 to 875 | 724, 724, 724 | 875, 875, 875 | 854 / 871 | 24 px |
| 1440 × 800 | French | 668 to 893 | 742, 742, 742 | 893, 893, 893 | 872 / 889 | 24 px |
| 1920 × 960, light | English | 730 to 924 | 780, 780, 780 | 924, 924, 924 | 903 / 920 | 24 px |

- **Bars:**
  - 24 px wide with 6 px corners, at both sizes;
  - the slots are 51.7 px at 1920 and 34.1 px at 1440, and no hours label overlaps another;
  - the plot of the bars is 104 px at 1920: the matrix's 144 px less the two label lines (40 px).
- **Goal line:** labelled "8 h" (the demo goal is 480 min). It is 1 px from its computed height, half the line's thickness. It ends 14 px after the last bar, and its label sits in the room kept at the right.
- **Weeks:** six rows from 780 to 924 at 1920, 4.8 px apart (6.2 px at 1440). Past weeks are drawn in `#e2674f` and the current week in `#ff8a73` in dark; in light, `#bf4a30` and `#e2674f`.
- **The page** still fits 1920 × 960 without scrolling. At 1440 × 800 it is taller than the window, as before this part.
- **Boxes:** every bar and every week opens its box at both sizes and in both languages. Examples:
  - "Fri 25 Dec | 8.0 h | score 83";
  - "W52 · in progress | avg score 81";
  - « ven. 25 déc. | 8,0 h | score 83 »;
  - « S52 · en cours | score moyen 81 ».
- **Fade:** with a bar hovered, the bars are at opacity 0.4 and 1, the week tracks at 1. With a week hovered, the tracks are at 0.4 and 1. At rest, everything is at 1.
- **Animation, read from `document.getAnimations()`:**
  - on first display, 20 animations: 14 bars with delays 0 to 455 ms in steps of 35, and 6 weeks with delays 0 to 300 ms in steps of 60;
  - each lasts 700 ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`.
  - After choosing another night (22 December), the 20 animations start again, all ended by 1,150 ms, and the day of the 22nd is the one in bold.
- **Reduced motion:** no animation, and no transition (0 s).
- **Touch:** with touch emulation and real touch events, a tap shows "Wed 23 Dec | 7.0 h | score 83" on a bar and "W49 | avg score 71" on a week, and the box stays after the finger lifts.
- **Phone (390):** the row stays stacked and is not aligned. The bars' plot is 120 px and the list 168 px. Nothing overflows sideways.
- **Outbound requests:** none.

### Screenshots

- `part-1-bottom-row-1920x960-dark.png`
- `part-1-bottom-row-1920x960-light.png`
- `part-1-mid-animation-1920x960-dark.png`: first display, about 260 ms into the growth.
- `part-1-bar-hovered-1920x960-dark.png`: Monday 21 December hovered, the other bars at 40 %.
- `part-1-bottom-row-390-dark.png`: the phone.

### Checks

Run on 25 December 2026. Your preview was not running (4000 and 5173 free, checked before each build), so the full build ran.

| Check | Result |
| --- | --- |
| Tests of the touched modules | 121 of 121 files, 2,095 of 2,095 tests (`ui`, `features/areas/studio`, `style`, `language`, the Sleep, facts, Drinks tabs, Drinks layout, Studio style and style guide page tests, the stylesheet and American spelling guards) |
| Whole web suite, by accident | One earlier run, before the last two small changes, matched every web test file: 263 of 263 files, 4,721 of 4,721 tests |
| New tests | `ui/studio/tabs/rounded-bars.test.tsx` 18, `features/areas/studio/sleep/last-night-bars.test.ts` 10 |
| Rewritten | `ui/studio/tabs/row-plot.test.tsx` 4: the bars take the matrix's height less their two label lines, and the list the whole height; elsewhere, their own heights |
| Updated | `studio-tabs-look.test.ts` 31: foot of 40 px, bar sizes, motion and fade tokens, week colours on the panel. `french-formats.test.ts` 61: one decimal. `app/studio-sleep-tabs.test.tsx` 32. `app/studio-facts.test.tsx` 50 |
| `npm run build`, `npm run lint`, `npm run format:check` | Pass |
| Full suites (`test`, `test:integration`) | Not run: at the final check of the series, as the spec says |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`, demo data), API on 4100 ("Outbound variables empty: 14 of 14", "Automatic Garmin sync is off"), web on 5174, headless Edge. All stopped, the container and its volume removed, Docker Desktop stopped again as it was |

What the tests cover, in the spec's order:

- **The colour of a bar from its score:**
  - the band edges 59/60, 79/80, 89/90 and 100 give the four levels, and no score gives "zero";
  - each bar carries the matrix mark, and the marks map to the matrix's colour tokens;
  - on the page, the last six nights read missing, zero, three of level two, and level three.
- **The goal line:**
  - drawn at 0.8 of the scale for 480 min, labelled "8 h", and "7.75 h" for 465 min;
  - with room kept at the right for its label;
  - on the page, only with a goal set.
- **A night without a score:** a grey bar, its box "no score".
- **A night not recorded:** an outlined slot, no bar, an empty hours line on the same baseline, its day kept.
- **The week bar widths:** 0.64 and 0.81 for averages of 64 and 81; no bar for a week without a score; the current week flagged.
- **The animation:**
  - delays of 35 ms by place, the place of a night not recorded included;
  - 60 ms for weeks;
  - 700 ms with the spec's easing;
  - a new growth when another night is chosen, none on another render;
  - nothing with reduced motion.
- **Hover and touch:**
  - the box, the fade state and the reading from the keyboard;
  - a tapped box kept when the finger leaves.
- **The facts test** keeps every fact:
  - the hours of a night: "Tue 17 Nov: 7.2 h · score 79";
  - a night without a score;
  - a past week, "W46: avg score 7…";
  - the current week, "W47 · in progress: avg score 79";
  - the goal "8 h".
  - It also reads the score of each of the 13 recorded nights from its bar's box and checks it against the matrix.

### What changed

- **Style:**
  - `style/studio/studio-tabs-tokens.ts`:
    - colours `weekBars` (track, past, current);
    - sizes `nightBar`, `nightBarGapLeast`, `nightBarRoom`, `nightBarsPlot`, `nightBarsFoot`, `goalLabel`, `weekBar`, `weekLabel`, `weekValue`, `weekRow`;
    - radius `nightBar`;
    - durations `barGrow`, `barGrowStep`, `weekGrowStep`, `barFade`;
    - easing `barGrow`, factor `barFaded`, text `barValueSmall`;
    - `columnFoot` removed.
  - `studio-tabs-contrast.ts`: both week colours checked on the panel.
  - `style/index.ts`.
  - `style/format/formats.ts`: `formatOneDecimal`.
- **UI** (`ui/studio/tabs/`):
  - `RoundedBars` and `BarList`, each with its stylesheet (new);
  - `use-bar-growth.ts` and `use-touchable-point.ts` (new);
  - `row-plot.ts`: the fitted squares removed;
  - `SquareColumns.tsx` and its stylesheet: the fitted mode removed;
  - `ui/studio/index.ts`.
- **Sleep feature** (`features/areas/studio/sleep/`):
  - `last-night-bars.ts` (new): the two chart models;
  - `sleep-matrices.ts`: `scoreMarkOf`, shared with the matrix;
  - `sleep-columns.ts`: the old week chart removed;
  - `LastNightTab.tsx`.
- **Wording:** `language/messages/en|fr/studio-sleep-tabs.ts`.
- **Docs:** `docs/features.md` and `docs/architecture.md`.
- **Tests:** listed above.

### Choices

1. **The box is the one every Studio chart uses:** the date in grey, then the value in bold, then the detail in grey, on three short lines. The spec's "Wed 24 Dec · 9.5 h · score 47" reads in that order, and the screen reader hears "Wed 24 Dec: 9.5 h · score 47".
2. **The night in bold is the night shown.** It is last night until another night is chosen, as it was in the old chart. It uses the strong label style (weight 500), as before.
3. **"The brighter coral" for the current week:**
   - in dark, the Sleep coral `#e2674f` for past weeks and the bright coral mark `#ff8a73` for the current week;
   - in light, a brighter coral than `#e2674f` would fall under 3 : 1 on the white panel, so past weeks take the deeper `#bf4a30` (the matrix's second level) and the current week `#e2674f`;
   - the track reuses the grey of empty squares, so no new grey is added.
4. **The scales are fixed:**
   - a night longer than 10 h fills the plot to its top;
   - a goal above 10 h (the goal allows up to 12 h) is drawn at the top.
5. **A night not recorded** is an outlined slot the full height of the plot, in the matrix's "Not recorded" outline. Its hours line stays empty and its day stays.
6. **A week without a score** keeps an empty track, with "–" at the end and "No score" in its box.
7. **Only the marks fade:** the bars, and the tracks of the weeks. The hours, days and averages stay legible.
8. **Weeks evenly spaced:** the first row starts on the matrix's first row and the last row ends on its last row, with equal gaps between them.
9. **Hours keep one decimal**, whole hours included ("8.0"). The goal label is not a measure, so it reads "8 h", or "7.75 h" for a quarter hour.
10. **Narrow slots, on the phone:** the hours take an 11 px bold text on the same 20 px line, so they no longer run into each other ("7.86.77.5" before) and the baseline does not move. At 1920 and 1440 the slots are wide enough for the regular text.
11. **The growth clips each bar from its end** (Web Animations, `clip-path` with round corners), so the rounded top keeps its shape while the bar rises.
12. **One reader per chart**, as in every Studio chart: Tab reaches the chart and the arrow keys move from night to night or from week to week, rather than 20 separate stops.
13. **The mid-animation screenshot is the first display.** Opening "Go to a night" scrolls the page (see the finding), which would have shifted that picture. The growth after choosing another night is measured above.

### Deviations

None.

### Finding (fixed in Part 2, D)

1. **Opening "Go to a night" scrolls the whole page down 66 px** in headless Edge at 1920 × 960, while its date field has focus. The page comes back to 0 when the box closes. This part does not touch it, and I did not change it.

### Proposals for later specs

1. The goal label "8 h" is part of the drawing, which screen readers skip. The chart's summary could say "Goal 8 h".
2. The hours under the bars could hide every other value on a narrow phone, if 11 px proves too small for you.

## Part 2 — Duration tab: 30-night strip, record bars, matrix header and loupe hover

### Status

Done. The top row of Duration is rebuilt from the prototype, and "Go to a night" no longer scrolls the page.

- **A. "Average, 7 nights"** keeps its large "7 h 05 min". The two chips are gone. Under the figure:
  - the line "Last 30 nights against your 8 h goal", in grey;
  - 30 thin rounded bars, the oldest night on the left:
    - green for a night that reached the goal;
    - a coral level deeper the further the night fell below it;
    - an outlined slot for a night not recorded.
  - One row under the bars: "1 at goal", the number in green, on the left; "−55 min a night", the value in coral, on the right.
  - Hover, focus or a tap on a bar gives its date and hours. The bars come in one after another, 18 ms apart.
  - **Without a goal**, the bars take the matrix's hour levels, the line reads "Last 30 nights", and the row says "No target".
- **B. "Last 30 nights"** (column 3):
  - "Average" in grey, then "7 h 04 min" in large figures;
  - "Longest" and "Shortest", each with the label on the left and the date on the right, the value in large figures, and a thin bar on a scale from 0 to 9 h:
    - the longest in the bright coral, the shortest in the deep coral;
    - each crossed by a short line at the 30-night average.
  - The bars grow from the left. Hovering the line or the bar, focusing it or tapping it shows "30-night average 7 h 04". There is no sentence under the block.
- **C. "Hours every night"**:
  - its header works as on Last night: the title with the round "i", and on hover, focus or tap, "avg 7 h 04 · longest 8 h 02 · 7 n 7 h 05" slides in;
  - the night counts are real: "29 n" beside the average and "6 n" for the week when a night is missing;
  - the "i" holds the key in two columns: the four hour levels and "Not recorded" on the left, the four markers on the right;
  - the legend row is gone from view.
  - The nights carry the corner badges of Last night (holiday or eve, day off, outing, drinks), with their reasons in the box of the square.
  - **The loupe:**
    - the square pointed at scales to 1.32, its neighbours to 1.14 and the next ring to 1.05, in 180 ms with `cubic-bezier(.2,.8,.2,1)`;
    - the square pointed at is on top, and everything returns when the pointer leaves;
    - the keyboard and a tap do the same;
    - with reduced motion nothing scales, and only the box shows.
- **D. "Go to a night"** opens without moving the page:
  - **The cause:** the picker's box is placed "under" the nearest positioned ancestor. The header's row of actions was not positioned, so the box attached to the whole page frame and opened below the bottom of the window, at 968 px in a 960 px window. That made the page 66 px taller, and focusing the date field scrolled down to it.
  - **The fix:** that row is now positioned (`position: relative`), one line in the tabs stylesheet. The box opens right under its button, 110 to 168 px from the top with its right edge on the button's. The page stays at 0.
  - The picker works as before: it opens on click, focuses the date field, chooses a night, and closes on Escape or an outside click.

### Measures (headless Edge, demo data, 25 December, goal 8 h)

| Window | Language | Strip | Records (track, bar, average line) | Header figures | Page |
| --- | --- | --- | --- | --- | --- |
| 1920 × 960 | English | 30 bars, 11 × 32 px, 3 px apart; 1 green, 1 deepest | 300 px track; longest 267.8, shortest 190.5, line at 235.3 | avg 7 h 04, longest 8 h 02, 7 n 7 h 05 | no scroll, no cut text |
| 1920 × 960 | French | the same; « 1 à l’objectif », « −55 min par nuit » | the same | moy. 7 h 04, plus longue 8 h 02, 7 n 7 h 05 | no scroll, no cut text |
| 1920 × 960, light | English | the same, the deepest bars darkest | the same | the same | no scroll |
| 1440 × 800 | English and French | 30 bars, 6.5 px wide | 202.7 px track; line at 159 | the same | no scroll, no cut text |
| 390 (phone) | English | 30 bars, 8.1 px wide | stacked | the same | nothing overflows sideways |

- **Colours:**
  - green `#5ad097` in dark and `#177245` in light;
  - the gap in `#ff8a73` in dark and `#b23a22` in light;
  - the longest bar `#ff8a73` and the shortest `#b64a35` in dark; `#e2674f` and `#b23a22` in light;
  - the average line white in dark and `#1d1d1f` in light (see Deviations).
- **Animation:** 30 strip bars with delays 0 to 522 ms in steps of 18, then the two record bars at 0 and 120 ms, 700 ms each.
- **Header:** the three figures at opacity 1 on hover.
- **Key:** two columns side by side, at x 917 and 1026.
- **Loupe**, on a square in the middle of the matrix:
  - the square at 1.32 on layer 3;
  - 8 neighbours at 1.14 on layer 2;
  - 16 squares at 1.05 on layer 1;
  - the 95 others at 1.
  - Transition `transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1)`.
  - After the pointer leaves, all 120 squares are back at 1.
  - The box reads "Thu 22 Oct | 7 h 24 min", and on a marked night "Sun 6 Dec | 5 h 43 min | Outing · 4 drinks".
- **Reduced motion:** no animation and every square at 1. The box still opens, with the outline of the square pointed at.
- **Touch, with real touch events:**
  - a square shows "Tue 27 Oct | 7 h 13 min";
  - a strip bar shows "Sun 29 Nov | 7 h 28 min";
  - a record bar shows "30-night average | 7 h 04".
- **Without a goal**, through the API on the scratch database (the goal was put back afterwards): the line reads "Last 30 nights", the row says "No target", and the bars take the hour levels.
- **Outbound requests:** none.

### Screenshots

- `part-2-duration-1920x960-dark.png`
- `part-2-duration-1920x960-light.png`
- `part-2-header-hovered-1920x960-dark.png`
- `part-2-info-box-open-1920x960-dark.png`
- `part-2-square-hovered-1920x960-dark.png` and `part-2-square-hovered-zoom-2x-dark.png`: a square in the middle of the matrix with both rings scaled.
- `part-2-duration-390-dark.png`

### Checks

Run on 25 December 2026. Your preview was running (4000 and 5173), so I built the parts separately and left it alone.

| Check | Result |
| --- | --- |
| Tests of the touched modules | 123 of 123 files, 2,129 of 2,129 tests (`ui`, `features/areas/studio`, `style`, `language`, the Sleep, facts, Drinks tabs, Drinks layout, Studio style and style guide page tests, the stylesheet and American spelling guards) |
| New tests | `features/areas/studio/sleep/duration-figures.test.ts` 8, `ui/studio/tabs/night-strip.test.tsx` 10 |
| Updated | `ui/studio/day-matrix.test.tsx` 21 (4 for the loupe), `style/studio/studio-tabs-look.test.ts` 36, `sleep-tabs.test.ts` 24, `app/studio-sleep-tabs.test.tsx` 38, `app/studio-facts.test.tsx` 51 |
| Build | `npm run build -w` for contracts, web and updater: pass. The API did not change, so it was not rebuilt and your preview's API folder was not touched |
| `npm run lint`, `npm run format:check` | Pass |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`), API on 4100 ("Outbound variables empty: 14 of 14", Garmin sync off), web on 5174. All stopped and the container removed. Docker stays on for your preview |

What the tests cover, in the spec's order:

- **The strip's colours with a goal:** green from the goal up, then the four levels at 30, 60 and 90 minutes below it, and an outline for a night not recorded. "1 at goal" and the 7-night gap come with their tones.
- **The strip's colours without a goal:** the hour levels of the matrix (under 6, 6 to 7, 7 to 8, 8 h and over), the line "Last N nights", and "No target".
- **The shortfall colours:** deeper from one level to the next in every theme, each at 3 : 1 on the panel.
- **The record bars:** shares on a scale of 0 to 9 h, the nights capped as the 30-night average caps them, the dates, the bright and deep tones, and the average line at its share.
  - The box opens on hover, focus and tap, and stays after a tap; the bars grow from the left, 120 ms apart.
- **The loupe:**
  - rings counted with the diagonals: 0 for the square, 1 for its 8 neighbours, 2 for the next 16;
  - the rings follow the keyboard and a tap, and go when the reader loses focus;
  - none in a matrix without the loupe;
  - scales of 1.32, 1.14 and 1.05 on layers 3, 2 and 1, all inside the no-reduced-motion query;
  - the squares in their own stacking layer.
- **The header and the key:**
  - the title stands alone with the "i", and no list is in view;
  - the three revealed figures carry their real counts;
  - the box of the "i" lists the levels, "Not recorded" and the four markers.
- **The facts test** keeps every fact:
  - the 7-night and 30-night averages;
  - the nights at the goal and the gap, "0 at goal" and "−48 min a night" with a goal set;
  - the longest and shortest nights with their dates;
  - the 30-night average on the bars;
  - the three header figures;
  - the hour levels and the markers;
  - "No target".
- **The picker:** the row of actions is positioned, and on the page the picker's box sits in it.

### What changed

- **Style:**
  - `style/studio/studio-tabs-tokens.ts`:
    - colours `shortfall` (four levels) and `records` (longest, shortest, average);
    - sizes `strip`, `stripGap`, `stripBarLeast`, `recordBar`, `recordTick`, `recordTickWidth`;
    - radius `strip`;
    - durations `stripStep`, `recordGrowStep`, `loupe`;
    - easing `loupe`;
    - factors `loupeCenter`, `loupeNear`, `loupeFar`.
  - `studio-tabs-contrast.ts`: the shortfall levels, the records, the green and the average line checked.
- **UI** (`ui/studio/`):
  - `tabs/NightStrip` and `tabs/RecordFigures`, each with its stylesheet (new);
  - `DayMatrix` with `loupe`, and `matrix-layout.ts` with `loupeRingOf`;
  - `chart-marks` with the marks `goal-met` and `short-one` to `short-four`;
  - `tabs/StudioTabs.module.css`: the positioned row of actions;
  - `index.ts`.
- **Sleep feature:**
  - `duration-figures.ts`: `nightStripOf`, `stripMarkOf`, `recordsFigureOf` and `hoursHeaderOf`; the chips removed;
  - `sleep-matrices.ts`: `hoursKeyOf` and `HOUR_BANDS` exported;
  - `DurationTab.tsx` and `SleepCharts.tsx`.
- **Wording:** `language/messages/en|fr/studio-sleep-tabs.ts`. The target chip's wording is removed, since nothing uses it any more.
- **Docs:** `docs/features.md` and `docs/architecture.md`.
- **Tests:** listed above.

### Choices

1. **"Deeper when further below" in both themes.** The strip has its own four levels, at under 30, 30 to 60, 60 to 90, and 90 minutes or more below the goal.
   - The score levels of the matrix run from dark to light in dark and from light to dark in light, so with them a night far below the goal came out pale in light.
   - The new levels reuse the same four Sleep corals, ordered so that further below is always darker.
2. **The bars of the strip are all the same height (32 px)**, as a strip. The colour carries the night; the box gives its hours.
3. **Without a goal there is no gap to show,** so the row reads "No target" alone.
4. **The 7-night gap** is coral below the goal and green above it.
5. **Each average states its period:** the record block's title is "Last 30 nights", its average adds "29 n" when nights are missing, and the line's box says "30-night average".
6. **The record bars cap a night at 9 h**, the end of their scale. The 30-night average caps nights as the API does, so a 10 h night counts as 9 h in it.
7. **Rings of the loupe:** the neighbours include the diagonals, so the first ring is 8 squares and the second 16.
   - While the loupe scales, the outline of the square pointed at is hidden.
   - With reduced motion, where nothing scales, the outline stays.
8. **The record bars can be reached with Tab.** Each is named "30-night average 7 h 04", and its box sits above the average line.

### Deviations

1. **The average line is white in dark, as asked, but `#1d1d1f` (the text colour) in light.** A white line disappears on the light track wherever the average falls beyond the shortest night's bar. In both themes the line has a 1 px halo of the panel's colour, so it stays visible on any coral.

### Finding of Part 1, now fixed

"Opening 'Go to a night' scrolls the whole page down 66 px" (Part 1) is fixed in D above.

## Part 3 — Stages tab: deep sleep as a ring, REM/Light/Awake with 7-night mini bars

### Status

Done. Columns 1 and 3 of the top row of Stages are rebuilt. "Stages, last 14 nights" and the bottom row are unchanged.

- **A. "Deep sleep last night"** is a ring of 140 px showing the whole night.
  - Four arcs run clockwise from the top: deep, REM, light, awake. Each takes its stage colour and its share of the night.
  - Deep is 16 px thick and the others 10 px. A stage with no time, such as a night with no awake time, has no arc.
  - In the centre: "1 h 25", with the hours and minutes large and "h" small and grey, and under it "deep · 17%" in grey.
  - Right of the ring: "▲ Best in 5 nights" in green when it applies, then "17% of the night" in grey. No chips.
  - **The arcs** draw one after another (1 s each, 200 ms apart, `cubic-bezier(.2,.8,.2,1)`), on display and when another night is chosen.
  - **Hover or focus on an arc** thickens it by 3 px and opens a box with the stage, its duration and its share. A tap does the same.
  - **With reduced motion**, the ring is drawn at once.
- **B. REM, Light and Awake** have one row each, without chips.
  - **On the left:**
    - the grey label;
    - the value in large figures ("1 h 41");
    - one grey line, "20% · −1 vs 30 n · best in 11 nights".
  - The difference is in points against the 30-night average share:
    - green when better, coral when worse;
    - grey for Light, and grey when equal;
    - more REM is better, and less time awake is better.
  - **On the right:** the stage's minutes for the last 7 nights as small rounded bars. The night shown is in full colour, the others at 45 %.
  - **The facts the chips held** are in the box of the row (hover, focus, tap): the 30-night average, then the longest and shortest nights with their dates.
  - **Hovering a bar** gives its date and its minutes, and dims the others.
  - **The bars** grow from the baseline, 40 ms apart, on display and when another night is chosen.

### Measures (headless Edge, demo data, 25 December)

| Window | Language | Ring | Rows | Page |
| --- | --- | --- | --- | --- |
| 1920 × 960 | English | 140 px; deep 16 px, REM, light and awake 10 px; centre "1 h 25 \| deep · 17%" (600 30/34, unit 500 14/18); "▲ Best in 5 nights" green, "17% of the night" grey | "REM 1 h 41, 20% · −1 vs 30 n · best in 11 nights" (coral), "Light 4 h 57, 60% · +2 vs 30 n" (grey), "Awake 14 min, 3% · 0 vs 30 n" (grey); 7 bars 8 px wide, 36 px high | no scroll, nothing past the column's edge |
| 1920 × 960 | French | « profond · 17 % », « ▲ Record en 5 nuits », « 17 % de la nuit » | « −1 face à 30 n · record en 11 nuits » | no scroll |
| 1920 × 960, light | English | the same, in the light colours | coral `#b23a22` for worse | no scroll |
| 1440 × 800 | English and French | the same | the same, nothing past the column's edge | no scroll |
| 390 (phone) | English | 140 px | 334 px wide each | nothing overflows sideways |

- **Animation, from `document.getAnimations()`:**
  - the four arcs start at 0, 200, 400 and 600 ms, 1,000 ms each;
  - the mini bars start at 0 to 240 ms in steps of 40, 700 ms each.
  - Choosing another night (22 December) starts the 4 arcs and the 21 bars again. The title becomes "Deep sleep that night", and the REM bars end on Tue 22 Dec.
- **Boxes:**
  - the arcs: "Deep \| 1 h 25 min \| 17%", "REM \| 1 h 41 min \| 20%", "Light \| 4 h 57 min \| 60%", "Awake \| 14 min \| 3%";
  - the REM row: "Last 30 nights \| Avg 1 h 32 min · 30 n \| Longest 1 h 57 min, Sat 12 Dec · Shortest 1 h 12 min, Thu 17 Dec", anchored at the row's right edge;
  - the ring's centre: the same for deep sleep;
  - a Light bar: "Mon 21 Dec \| 4 h 54 min".
- **Hover states:**
  - with the REM arc hovered, it is 13 px thick and the others stay at 16 and 10;
  - with a mini bar hovered, the other bars are at 0.18 (past nights) and 0.4 (the night shown).
- **Reduced motion:** no animation, the arcs at their full length at once, and no transition.
- **Touch, with real touch events:** an arc, a mini bar and a row each open their box with a tap, and it stays.
- **Outbound requests:** none.

### Screenshots

- `part-3-stages-1920x960-dark.png`
- `part-3-stages-1920x960-light.png`
- `part-3-mid-animation-1920x960-dark.png`: deep almost drawn, REM starting, light and awake not yet begun, the mini bars growing. Taken with the page's animations slowed ten times (`Animation.setPlaybackRate`), 360 ms into their timing, because at full speed the settling curve fills the arcs before a picture can be taken.
- `part-3-arc-hovered-1920x960-dark.png`: REM thickened, with its box.
- `part-3-row-box-open-1920x960-dark.png`: the box of REM, right-aligned in the last column.
- `part-3-stages-390-dark.png` and `part-3-stages-rows-390-dark.png`: the phone, the ring and the rows.

### Checks

Run on 25 December 2026. Your preview was running, so I built the web app only; the API, contracts and updater did not change.

| Check | Result |
| --- | --- |
| Tests of the touched modules | 125 of 125 files, 2,149 of 2,149 tests |
| New tests | `features/areas/studio/sleep/stage-figures.test.ts` 8, `ui/studio/tabs/stage-ring.test.tsx` 9 |
| Updated | `style/studio/studio-tabs-look.test.ts` 37, `sleep-tabs.test.ts` 23, `app/studio-sleep-tabs.test.tsx` 41, `app/studio-facts.test.tsx` 51 |
| `npm run build -w @lifeos/web`, `npm run lint`, `npm run format:check` | Pass |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`), API on 4100 ("Outbound variables empty: 14 of 14", Garmin sync off), web on 5174. All stopped and the container removed; your preview and Docker kept running |

What the tests cover, in the spec's order:

- **The arcs:**
  - order deep, REM, light, awake;
  - each arc's share and its place on the ring (start and length);
  - the 2 px gap;
  - a night with no awake time drawing three arcs;
  - deep thicker;
  - the box on hover, focus and tap;
  - the drawing at 0, 200, 400 and 600 ms, 1 s each, again only when another night is chosen, never with reduced motion;
  - a night not recorded giving an empty ring.
- **The difference colours per stage:**
  - REM better when more, Awake better when less, Light always grey, equal grey;
  - the text "+9 vs 8 n" and the French « +9 face à 8 n »;
  - the best only for REM and Awake.
- **The mini bars:**
  - the last 7 nights up to the night shown, ending on another night when one is chosen;
  - heights against the highest of the 7;
  - the night shown in full colour, the others at 45 %;
  - a night not recorded empty;
  - the box from the keyboard, the dimming of the others, growth 40 ms apart.
- **The facts test** keeps every fact:
  - the deep sleep of the night and its share;
  - the four stages of the night, read from the ring;
  - each stage's value, share and difference;
  - the 30-night averages;
  - the longest and shortest nights of each stage with their days, now after the average in the same box.

### What changed

- **Style:** `style/studio/studio-tabs-tokens.ts`:
  - sizes `ring`, `ringDeep`, `ringStage`, `ringGrow`, `ringGap`, `ringAside`, `miniBar`, `miniBarGap`, `miniBars`;
  - radius `miniBar`;
  - durations `ringDraw`, `ringStep`, `ringGrow`, `miniStep`;
  - easing `ringDraw`;
  - factor `miniPast`;
  - texts `ringFigure` and `ringUnit`.
- **UI:**
  - `ui/studio/tabs/StageRing` and `StageRows`, each with its stylesheet (new);
  - `tabs/FigureBox.tsx` and its stylesheet: `boxAlign="end"` and `keepsOnTap`, both opt-in;
  - `ui/charts/ChartFrame.tsx`: an optional `align` for `ChartTooltip`;
  - `ui/studio/index.ts`.
- **Sleep feature:**
  - `stage-figures.ts`: `ringOf`, `stageRowsOf` and `versusOf`;
  - the stage box now leads with the 30-night average;
  - Light keeps no record;
  - the former chips' functions are removed;
  - `StagesTab.tsx`.
- **Wording:** `language/messages/en|fr/studio-sleep-tabs.ts`.
- **Docs:** `docs/features.md` and `docs/architecture.md`.

### Choices

1. **The comparison reuses Last night's.** The 30-night shares and the rule for better and worse are the ones of the dumbbells (Task 0078 Part 3), so both tabs give the same difference for a stage. An equal share reads "0 vs 30 n".
2. **"Best in N nights" appears only for REM and Awake.** More REM, or less time awake, is good news; Light has no good direction, so it gets no best.
3. **The deep sleep's records went into a box on the ring's centre:** the 30-night average, the longest and the shortest night. Spec A does not place them, and the facts test must keep them.
4. **The centre reads "1 h 25"**: the hours with a small "h", then the minutes without "min", as in the prototype's example.
5. **The mini bars show the 7 nights up to the night shown**, so choosing another night moves them with it, and the night shown is the one in full colour.
6. **The row's box opens towards the left,** right-aligned to the row. Column 3 is the page's last column, and a box opening to the right reached the window's edge.
7. **A tapped box stays open** until another tap, as on every chart. To do so the row and ring-centre boxes use pointer events and ignore a finger lifting. The boxes of other pages keep their mouse behaviour, since both options are opt-in.

### Deviations

None.

## Files touched in the series

Folded from the progress file of the series, which is now deleted.

- **Docs**
  - `docs/specs/0079-studio-polish-2.md`: the task and its three parts, verbatim.
  - This report and its 19 screenshots in `docs/reports/0079-studio-polish-2/`.
  - `docs/features.md` and `docs/architecture.md` (Parts 1 to 3).
- **Web style**
  - `style/studio/studio-tabs-tokens.ts`, `studio-tabs-contrast.ts`, `studio-tabs-look.test.ts` (Parts 1 to 3);
  - `style/index.ts`, `style/format/formats.ts` and `style/format/french-formats.test.ts` (Part 1).
- **Web UI** (`ui/studio/`)
  - Part 1: `tabs/RoundedBars`, `tabs/BarList`, `tabs/use-bar-growth.ts`, `tabs/use-touchable-point.ts`, `tabs/rounded-bars.test.tsx` (new); `tabs/row-plot.ts`, `tabs/row-plot.test.tsx`, `tabs/SquareColumns` (the fitted mode removed).
  - Part 2: `tabs/NightStrip`, `tabs/RecordFigures`, `tabs/night-strip.test.tsx` (new); `DayMatrix.tsx` and `.module.css`, `day-matrix.test.tsx`, `matrix-layout.ts`, `chart-marks.ts` and `.module.css`, `tabs/StudioTabs.module.css`.
  - Part 3: `tabs/StageRing`, `tabs/StageRows`, `tabs/stage-ring.test.tsx` (new); `tabs/FigureBox.tsx` and `.module.css`; `ui/charts/ChartFrame.tsx`.
  - `index.ts`.
- **Sleep feature** (`features/areas/studio/sleep/`)
  - Part 1: `last-night-bars.ts` and `.test.ts` (new), `LastNightTab.tsx`, `sleep-columns.ts`.
  - Part 2: `duration-figures.ts`, `duration-figures.test.ts` (new), `DurationTab.tsx`, `SleepCharts.tsx`.
  - Part 3: `stage-figures.ts`, `stage-figures.test.ts` (new), `StagesTab.tsx`.
  - Parts 1 and 2: `sleep-matrices.ts`. Parts 2 and 3: `sleep-tabs.test.ts`.
- **Wording:** `language/messages/en/studio-sleep-tabs.ts` and `language/messages/fr/studio-sleep-tabs.ts`.
- **Page tests:** `app/studio-sleep-tabs.test.tsx` and `app/studio-facts.test.tsx`.
- **Not changed:** the API, the contracts, the database and the tools.

## What to do on your machine

1. Nothing to migrate or restart: the series changes neither the API nor the database.
2. Your preview's web server (5173) picks up the changes by itself; reload the Sleep page to see them.
