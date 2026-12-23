# Report 0078 — Studio polish series

## Part 1 — "Show 30 nights" on Sleep: stretching lines and an animated list

### Status

Done. All six points of Part 1 are in, and their checks pass.

- **Icon.** The button now draws its own icon: three lines of different lengths from one left end.
  - On hover, and on keyboard focus, they stretch one after another, 40 ms apart: to 125 %, 70 % and 110 %.
  - A fourth, shorter line fades in under them, 120 ms after the start.
  - Leaving runs the same steps in reverse order.
  - Each step takes 300 ms with the easing cubic-bezier(.2,.8,.2,1).
- **Button.**
  - On hover it takes the hover surface of the Sleep tabs (280 ms, same easing).
  - The label crossfades: the old label leaves 6 px upward while the new one arrives from 6 px below, in 220 ms.
  - The width never changes: 154.5 px open and closed, measured.
- **List.**
  - Opening grows each new row from 0 to its height while it fades in (320 ms). Closing does the reverse.
  - The seven first rows, the hour labels and the bars stay at the same pixel throughout, measured on every frame sample.
  - Nothing overlaps the row of panels below: it is pushed down as the list grows.
- **Keeping the button in view.** When the list closes, the page scrolls smoothly just enough to keep the button visible.
- **Reduced motion.** The lines do not move. The list and the label change at once, and the scroll is instant.
- **Tokens.** Every duration, delay, distance, scale and easing is a Studio token of the tabs.

Things to know before you try it:

- **The time scale now always covers the 30 nights, also when only 7 are shown.** Otherwise the hours would shift when the list opens. With the demo data the scale is 00:00 to 08:00 either way. With your data, the closed chart may be a little wider than before when one of the 30 nights started earlier or ended later than the last 7.
- **In dark, the hover is a slight darkening.** The Studio button rests on #222222 and the tabs' hover surface is #1c1c1c. In light it is #f5f5f5 to #e6e6e6. That is the surface the spec names; it is visible but quiet in dark.
- **Nothing is released.** The version is unchanged.

### Checks

Run on 23 December 2026, after the last change of this part.

| Check | Result |
| --- | --- |
| `npm run build` | Passes |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| Tests of the touched modules | 119 of 119 pass: `list-toggle.test.tsx` 13 (new), `row-presence.test.ts` 10 (new), `studio-sleep-tabs.test.tsx` 21 (was 19), `studio-tabs-look.test.ts` 15 (was 14), `studio-charts.test.tsx` 20, `studio-tab-hover.test.tsx` 8, `style-literals.test.ts` 32 |
| Related tests, same run set | 325 of 325 pass, adding `studio-look`, `themes`, `studio-facts`, `sleep-tabs` and `routes` (style guide) |
| Full suites | Not run, as the series rules say: they run at the final check |
| Live run | Scratch PostgreSQL in a container (`127.0.0.1:5433`, `lifeos_test`, demo data), with the target line printed. API on 4100 with "Outbound variables empty: 14 of 14" and "Automatic Garmin sync is off"; web on 5174; headless Edge. No request left the machine (blocked list empty). All of these were stopped and removed afterwards, and Docker Desktop stopped again |

The tests cover:

- the toggle state (`aria-expanded`) and both labels;
- both labels sharing one grid cell, so the width cannot jump;
- the crossfade starting only after a change, not on first display;
- that every movement rule sits under `prefers-reduced-motion: no-preference`;
- the hover rule answering only pointers that can hover, and the keyboard focus rule;
- that no duration, distance, scale or easing is written as a literal;
- the new token values;
- rows entering, leaving and dropped after 320 ms, and nothing kept with reduced motion;
- on the page: the seven rows and the hour labels unchanged when opening and closing, and the list and label changing at once with reduced motion;
- the scroll amount, smooth or instant, and no scroll when the button stays in view.

### Measures (live, 1920 × 960, dark)

| What | Result |
| --- | --- |
| Lines on hover, sampled every 30 ms | First line starts at once, second about 40 ms later, third about 80 ms later; fourth line opacity 0.40 at 145 ms. End values 1.25, 0.7, 1.1 and opacity 1 |
| Lines on leaving | Fourth line fades first, then third, second and first |
| Keyboard focus (Tab from the chart) | `:focus-visible`, lines stretched to the same end values. The surface stays, since it is for hover only |
| Button surface | Resting rgb(34, 34, 34), hovered rgb(28, 28, 28) |
| Button width | 154.47 px closed, during the crossfade and open |
| Label crossfade | Old label moves from 0 to −6 px and fades out; new label from +6 px to 0, opacity 1 at about 218 ms |
| Seven first rows, bars, hour labels | Identical positions closed, on 14 samples while opening, and open |
| Gap to the next row of panels | 24 px on every sample while opening and closing; never an overlap |
| Closing with the button near the bottom of a scrolled page | Scroll went from 746 to 0. The button stayed visible (602 → 566 px) |
| Closing in a 1920 × 700 window, button near the top | Page scrolled from 1006 to 243 in about 200 ms. The button stayed visible and moved only 19 px (342 → 323) |
| Reduced motion | 30 rows 30 ms after the click, none entering; label switched at once; lines unmoved on hover; 7 rows 30 ms after closing |

### Screenshots

In `docs/reports/0078-studio-polish/`, all at 1920 × 960, dark:

- `part-1-closed-1920x960-dark.png`: the closed list.
- `part-1-button-hovered-1920x960-dark.png`: the button hovered, lines stretched, fourth line shown.
- `part-1-list-open-1920x960-dark.png`: the open list, top of the page.
- `part-1-list-open-at-button-1920x960-dark.png`: the open list scrolled to the button, which reads "Show 7 nights".

### What changed

- **Style layer**
  - `style/studio/studio-tabs-tokens.ts`: new tokens:
    - durations: `listLine` 300, `listLineStep` 40, `listLineExtra` 120, `labelSwap` 220 and `listRow` 320 ms;
    - easing `list`, which shares one value with `tabHover`;
    - scales: `listLineFirst` 1.25, `listLineSecond` 0.7 and `listLineThird` 1.1;
    - distance: `labelShift` 6 px.
  - `style/index.ts` exports the durations.
- **Interface components** (`ui/studio/`)
  - `ListToggle.tsx`, `ListToggle.module.css` and `list-lines.ts`: the button, its lines and its two stacked labels. It builds on the Studio button's look, so its border, size and phone rule (icon only) stay as before.
  - `row-presence.ts`: rows entering, kept and leaving, for a list that grows or shrinks.
  - `use-kept-in-view.ts`: scrolls the nearest scrolling frame so the button stays visible.
  - `NightBars.tsx` and `NightBars.module.css`: rows that grow and shrink. An optional `scaleNights` keeps the time scale fixed.
  - `index.ts`: exports.
- **Sleep feature**
  - `features/areas/studio/sleep/LastNightTab.tsx` uses the new button.
  - It draws the time scale from the 30 nights.
  - It asks to keep the button in view when closing.
- **Tests**
  - `ui/studio/list-toggle.test.tsx` and `ui/studio/row-presence.test.ts`, both new.
  - Additions to `app/studio-sleep-tabs.test.tsx` and `style/studio/studio-tabs-look.test.ts`.
  - `test/css-rules.ts`, new: the stylesheet rule reader of Task 0075, moved out of `studio-tab-hover.test.tsx` so both tests share it.
  - `test/setup.ts` stubs `scrollBy`, which jsdom lacks, beside `scrollIntoView`.
  - `test/viewport.ts`: `setViewportWidth` takes an optional reduced-motion flag.
- **Docs**
  - `docs/specs/0078-studio-polish.md`: the spec, verbatim.
  - This report and its screenshots.
  - `docs/reports/0078-progress.md`.

### Choices

1. **The icon's leaving runs in reverse order**: fourth line first, then third, second and first, with the same 40 ms steps. "Leaving reverses it" read as the whole sequence played backwards.
2. **The button keeps the width of the longer label at all times.** "Show 7 nights" therefore has a few pixels of room on its right. This is the only way the width never changes, abruptly or not.
3. **The rows move only when the list grows or shrinks.** Choosing another night with "Go to a night" changes the rows at once, as before. Otherwise the old seven would collapse while the new seven grow.
4. **The button's border keeps the hover of every Studio button** (a slightly lighter edge). The tabs' surface comes on top of it.
5. **Keeping the button in view leaves a 12 px gap** (`--space-3`) above it, when the page has to scroll.

### Deviations

1. **A row's hairline is animated through its top margin, not its border width.** Edge rounds any border between 0 and 1 px up to 1 px. Each collapsing row therefore stayed 1 px tall, and the page jumped 23 px when the rows were removed. With a margin of minus one hairline, the jump measured 0.4 px in total.

### Open question

1. **A night chosen more than 7 nights back.** The seven rows shown are then that night and the six before it. In the list of 30 they sit in the middle, so opening adds rows above them too, and those seven move down. In the usual case, last night or one of the six before, they do not move. Should opening keep them still there too, for example by listing the 30 nights that end on the chosen night, or is the movement acceptable in that case? **Answered in Correction 1: the movement is fine there; the list stays as it is.**

### Proposals for later specs

1. **The same toggle for other "Show more" lists.** `ListToggle` and the row animation are generic and could serve other lists of Studio.

## Part 1 — Correction 1

### Status

Done.

- **Hover in dark now lightens.** The resting surface is unchanged.
  - Surface: #222222 at rest, #2c2c2c on hover.
  - Border: #333333 at rest, #3d3d3d on hover.
- **Both are tokens of the Sleep tabs**: `toggleHover.surface` and `toggleHover.edge`, used as `--studio-color-toggle-hover-surface` and `--studio-color-toggle-hover-edge`.
- **Light is unchanged.** Surface #f5f5f5 to #e6e6e6, border #d9d9d9 to #5a5a63, the same values as before.
- **The list stays as it is** for a night chosen more than 7 nights back, as you answered.

Measured live in Edge, by computed style:

| Theme | Resting surface / border | Hovered surface / border |
| --- | --- | --- |
| Dark | rgb(34, 34, 34) / rgb(51, 51, 51) | rgb(44, 44, 44) / rgb(61, 61, 61) |
| Light | rgb(245, 245, 245) / rgb(217, 217, 217) | rgb(230, 230, 230) / rgb(90, 90, 99) |

### Screenshots

- `part-1-c1-button-hovered-1920x960-dark.png`
- `part-1-c1-button-hovered-1920x960-light.png`

### What changed

- `style/studio/studio-tabs-tokens.ts`: `toggleHover` in both themes. The light values are those of before: the tabs' hover surface and the secondary color.
- `ui/studio/ListToggle.module.css`:
  - **Own base rules.** The button no longer borrows the Studio button's rules, only its phone rule for the label. With the borrowed rules, the Studio button's own hover border won in the development server, because its stylesheet loaded later. The resting look keeps the same tokens and measures. On a phone the button still shows its icon only.
  - **Hover sets both tokens.**
- **One timing for both.** The border now changes with the surface: 280 ms, the tabs' easing. Before, the border changed in the shorter `--motion-fast`.
- Tests:
  - `style/studio/studio-tabs-look.test.ts`: the hover tokens in every theme, the resting values unchanged.
  - `ui/studio/list-toggle.test.tsx`: the hover rule and the shared timing.

### Choice

1. **"One step lighter" is counted from the resting values**: about +10 in each channel, #222222 → #2c2c2c and #333333 → #3d3d3d. Before, the dark hover border jumped to the secondary text grey (#a6a6ae), the hover of every Studio button. It is now quieter and matches the surface.

## Part 2 — Local preview data always reach today

### Status

Done. From now on, each start of `local.cmd` makes sure the demo data reach today.

- **Data that end before today are generated again up to today.** Your settings are kept: theme, style, language, Drinks layout and the start of the statistics.
- **Data that already reach today are kept as they are.** So are your changes of the day.

**What to do on your machine:**

1. Your preview is running now (API 4000, web 5173). It was started before this change, so its data are still the old ones.
2. Stop it with Ctrl+C.
3. Start `local.cmd` again. Step 7 then says: "The demo data of lifeos_preview ended before today: they were generated again up to today."

### How the preview made its demo data until now

`local.cmd` runs `tools/local/local.ps1`, which goes through eight steps:

1. Checks Node.js, `.env` and the ports.
2. Checks Docker Desktop.
3. Starts the database container.
4. Checks the dependencies.
5. Creates `lifeos_preview` if it is missing.
6. Applies the migrations.
7. Runs `node apps/api/scripts/preview/preview.ts demo-data`.
8. Starts the API and the web app.

Step 7 called `loadPreviewData` in `apps/api/scripts/preview/preview-data-loader.ts`.

- **When `lifeos_preview` held anything** (a day, a goal, Garmin data, an event, a series, and so on), it kept the database as it was.
- **Only an empty database got demo data.** `generatePreviewData` built them for the 120 days up to "today", the day starting at 05:00 as everywhere in LifeOS. The generator is seeded, so the same day always gives the same data.

So the demo data were made once: at the first start, or by `local-reset.cmd`. They ended on that day forever after. Every day since added an empty day at the end, which is why the latest nights, drinks and days were empty.

### What it does now

Step 7 decides between three cases.

**How it decides.** It looks at the Garmin data of `lifeos_preview`. The preview's Garmin sync is off, so nothing but the demo data ever adds to them.

| `lifeos_preview` | What happens |
| --- | --- |
| Empty | Demo data generated up to today ("loaded") |
| Garmin data for today | Kept as it is, with any change of the day ("kept") |
| Garmin data that stop before today | Demo data generated again up to today and written over everything, as `local-reset.cmd` does. Your settings are read before and saved back after ("refreshed") |

`local-reset.cmd` is unchanged: fresh data and default settings.

**Why generate again rather than shift the dates:**

- **It is the path the preview already trusts.** `local-reset.cmd` and the first start take it, with the same safety checks.
- **The result is the same data as a fresh preview of today**, since the generator is seeded.
- **Shifting would mean moving every date in about forty tables.** That includes day logs, Garmin records, calendar events, plans and their occurrences, gym workouts, reading marks, viewings and sightings, the timestamps of each, and the milestones built from them. It is a new and riskier piece of code for the same outcome.

**The cost.** Anything you entered in the preview on an earlier day, other than your settings, is replaced at the first start of a new day. Changes made the same day are kept.

### Safety

- **Only `lifeos_preview` is touched.** The load goes through `requirePreviewDatabaseUrl`, unchanged. It refuses any database that is not `lifeos_preview` on this computer, before connecting. The safety test now covers both loading modes, for `lifeos` and `lifeos_test`.
- **No outbound setting changed.** The preview's API environment is untouched.
- **Neither your `lifeos` nor your running preview was touched.** My check used its own PostgreSQL container (`127.0.0.1:5433`) holding a database named `lifeos_preview`, an API on 4100 and a web app on 5174. The preview commands printed "Database target: host 127.0.0.1:5433, database lifeos_preview".

### Checks

Run on 23 December 2026.

| Check | Result |
| --- | --- |
| Live check of the real preview steps | As the preview's steps 5 to 7 (`preview.ts database`, `migrate`, `demo-data`), on the scratch server, with `DATABASE_URL` given explicitly. Steps: demo data generated up to 18 December, settings set to dark and Studio; `demo-data` printed the summary ("Days written: 116, from 2026-08-26 to 2026-12-23", "Garmin: 120 daily summaries, 120 nights") and "ended before today: they were generated again up to today"; the database then held its latest sleep, Garmin day and day log on 23 December, and the settings were still `default-dark` and `studio`; a second `demo-data` the same day printed "already holds demo data up to today: it is kept as it is" |
| Sleep from that database | The four tabs read "Last night 7 h 48 min", "Duration 7 h 3 min avg 7 nights", "Stages 1 h 22 min deep last night", "Schedule 22:45 asleep". No dash on any of the four panels. Night by night lists last night and the six nights before it, 22 to 17 December |
| New tests | `preview-data-loader.spec.ts` 7 (new). They cover: an empty database loaded up to today; kept on a later start the same day; generated again on a later day, up to that day, settings kept; a start before 05:00 counted as the day before; reset with default settings; and the decision for each case. `demo-data-seeding.spec.ts` gains `garminReaches` (16 tests in the file) |
| Tests of the touched modules | API 116 of 116 (10 files of `scripts/preview` and `demo-data-seeding.spec.ts`); web 153 of 153 (7 files, Correction 1 included) |
| Web build, `lint`, `format:check` | Pass |
| API | Type check with the build configuration (`tsc -p tsconfig.build.json --noEmit`): passes. The full `npm run build` was not run: see Deviations |

### Screenshot

`part-2-sleep-last-night-preview-1920x960-dark.png`: Sleep, Last night, 1920 × 960, dark, from the scratch `lifeos_preview` refreshed today. The dark theme and the Studio style are the settings kept through the refresh.

### What changed

- `apps/api/scripts/preview/preview-data-loader.ts`:
  - Two loading modes: `fresh` for a reset, `when-empty-or-old` for a start.
  - A pure decision, `outcomeFor`.
  - `loadPreviewDataInto`, which takes the database handle so that tests can give it fakes, and keeps the settings on a refresh.
- `apps/api/scripts/preview/preview.ts`: the messages of step 7 for "kept" and "refreshed"; reset uses `fresh`.
- `apps/api/src/application/demo/demo-data-seeding.ts`: `garminReaches(day)`, a read-only check.
- `apps/api/src/interface/demo/demo-data-database.ts`: the handle also gives its settings repository.
- `tools/local/local.ps1`: step 7 now reads "Loading the demo data if lifeos_preview is empty or ends before today".
- `docs/development.md`, "Local preview": the behavior, the three cases and why the data are generated again.
- Tests:
  - `apps/api/scripts/preview/preview-data-loader.spec.ts`, new.
  - `apps/api/src/application/demo/demo-data-seeding.spec.ts`: `garminReaches`.
  - `apps/api/scripts/preview/preview-database.spec.ts`: the refusal checked for both modes.

### Deviations

1. **The full `npm run build` was not run for Part 2.** Your preview started at about 17:37 and runs the API from `apps/api/dist` in watch mode, and the API build empties that folder. In its place:
   - the web build;
   - the API type check with the build configuration;
   - your preview's own watcher, which compiled the changed API files into `dist` at 17:43 without error. My test API ran from that `dist`.

   The full build runs at the final check.
2. **The live check did not run `local.cmd` itself.** It would use your database server and ports 4000 and 5173, which your preview holds. I ran the same commands that steps 5 to 7 run, on the scratch server.

### Finding (not fixed)

1. **An older type error in a test file.** `npx tsc --noEmit -p apps/api/tsconfig.json` reports one error in `apps/api/src/interface/statistics/statistics-readings.controller.spec.ts`, line 59: a `string` given where `"en" | "fr"` is expected. The file dates from 19 December, it is outside the build configuration, and its tests run. It is outside this part.

### Proposal for later specs

1. **A preview left running past 05:00 keeps the day before** until it is started again. A refresh at that moment could be added to the running preview if that matters to you.

## Part 3 — Last night: stage figures as dumbbells with a period selector

### Status

Done. Two new reusable Studio components, `ComparisonDumbbells` and `StudioSegments`, both in `ui/studio/`, replace the four stage figures and their chips.

- **The selector** "Prev · 7 n · 30 n" sits right of the column title, with 7 n by default. In French it reads « Veille · 7 n · 30 n ».
- **Each stage row** shows:
  - its label in the stage color;
  - the share in large figures, the duration in grey, and the difference in points;
  - the dumbbell under it, on one scale for the four stages.
- **No chip remains**, and the column got shorter. It is 318 px tall, against 362 px for Night by night beside it, so Night by night now sets the row's height. The bottom row moved up by about 18 px: "Score every night" starts at y 634 instead of 652. Nothing overlaps.

### What the figures mean

- **Share of a stage.** The existing definition, unchanged: the stage's seconds divided by the sum of the four stages of that night (deep, REM, light and awake, so awake is included), rounded to a whole percent. It is the same `shareText` the Stages tab uses.
- **Prev.** The night dated the day before the chosen night. If that night was not recorded, the row shows no hollow dot and no difference, and the text reads "Prev – → last 17% (1 h 22)".
- **7 n and 30 n.**
  - Share: the mean of the nightly shares over the recorded nights among the last 7 or 30 nights.
  - Duration: the mean stage duration over the same nights. These are the averages the chips showed: the chips' "Avg 1 h 18 min · 7 n" is now the "(1 h 18)" of the comparison text.
  - Which nights: the chosen night is included, as the chips included it. The nights come from the longer history, so a night chosen further back still gets 30 nights before it.
- **Difference.** The rounded share of the night minus the rounded share of the period, in points, so it always matches the two percentages shown: "+2", "−1" (true minus sign), "=".
- **Judgement.** Deep and REM: more is better. Awake: less is better. Light: never judged. Better is green, worse is coral, and Light or equal is grey. This applies to both the ring of the hollow dot and the difference.
- **Scale.** From 0 to the highest share rounded up to the next 10 %, at least 70 %. The highest share is taken over this night and all three periods, so the scale and the filled dots never move when you change the period. Only the hollow dot, the line and the difference move.

### Measures (live, headless Edge, demo data)

| What | Result |
| --- | --- |
| 7 n, dark, English | Deep "17% 1 h 22 −1" (coral); REM "20% 1 h 38 =" (grey); Light "60% 4 h 48 +2" (grey); Awake "3% 14 min =" (grey). Deep's comparison text: "7 n 18% (1 h 18) → last 17% (1 h 22)" |
| Prev | Deep −3 (coral), REM −1 (coral), Light +3 (grey), Awake +1 (coral: more time awake) |
| First display | One `draw` animation per line: 500 ms, delay 150 ms |
| Changing the period (sampled every 45 ms) | The pill slides from 51.6 px to 0 in about 390 ms. The hollow dot moves from 1640 to 1651 and the line from 3 to 13 px in about 400 ms. The old difference fades out by about 200 ms and the new one fades in from about 250 ms, fully shown at about 435 ms. The filled dot never moves |
| Hovering a row | Background rgb(32, 32, 32), dots `scale(1.25)`, figures at opacity 0, comparison text at opacity 1 with no offset |
| Keyboard | Arrow Right moves the focus to the next period without choosing it. Enter chooses it. Tab reaches the rows, and a focused row shows its comparison |
| Real touch (Edge touch emulation) | A tap shows the row's comparison; the next tap hides it |
| Reduced motion | No animation running (`getAnimations()` empty). Difference, dot and pill change at once |
| Light theme | Same geometry as dark: column 318 px, next row at y 623. Coral is rgb(178, 58, 34), grey is rgb(90, 90, 99) |
| Comparison text width | Measured with realistic worst cases in English and French, at 1920, 1440 and 1366: nothing passes the column edge (see Choices 2 and 3) |

### Screenshots

- `part-3-stages-7n-1920x960-dark.png`: 7 n selected.
- `part-3-stages-prev-row-hovered-1920x960-dark.png`: Prev selected, the Deep row hovered.
- `part-3-stages-7n-1920x960-light.png`: light theme.

### Checks

Run on 23 December 2026.

| Check | Result |
| --- | --- |
| Tests of the touched modules | 4623 of 4624 tests in 257 files (all of `ui/studio`, `features/areas/studio`, `style`, `language`, `test/`, and the Sleep, facts and Drinks page tests). The one failure was the French typography guard, on `""` inside my first French text. I rewrote that text; the language tests (50) then passed, and `routes.test.tsx` (style guide, 87) passes too |
| New and changed test files | `comparison-dumbbells.test.tsx` 16 (new); `stage-comparison.test.ts` 10 (new); `studio-sleep-tabs.test.tsx` 22; `studio-facts.test.tsx` 45; `studio-tabs-look.test.ts` 20; `sleep-tabs.test.ts` 23 (the chip test removed) |
| What the tests cover | Radio-group semantics; arrows move without choosing; Enter and Space choose; Home, End and wrap-around. The differences and their colors per stage. The fade-out and fade-in of the difference. The touch tap. That every transition and animation waits for `prefers-reduced-motion: no-preference`. That hover answers only pointers that can hover. That no duration, size or easing is a literal. The new tokens |
| List-of-facts test | The 7-night averages are read from the comparison text ("7 n 20% (1 h 30) → last 20% (1 h 30)"). Two facts are added, read after choosing their period: "Prev 23% (1 h 42) → last 23% (1 h 42)" and "30 n 54% (4 h 00) → last 54% (4 h 00)" |
| `lint`, `format:check`, web build | Pass |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`, demo data); API on 4100 with "Outbound variables empty: 14 of 14" and "Automatic Garmin sync is off"; web on 5174; no request left the machine. All stopped and removed afterwards |

### What changed

- **Style layer**
  - `style/studio/studio-tabs-tokens.ts`:
    - colors `segments` (track, pill, hover) and `compare` (row hover, axis), in both themes;
    - sizes `segment`, `segmentPad`, `dumbbell`, `dumbbellDot`, `dumbbellRing`, `dumbbellLine` and `compareShift` (5 px);
    - durations `segmentSlide` 320, `compareMove` 450, `compareSwap` 220, `lineDraw` 500 and `lineDrawDelay` 150 ms;
    - easing `compare`, cubic-bezier(.2,.8,.2,1);
    - factors `dotGrow` 1.25 and `press` 0.94.
  - `style/format/quantities.ts`: `formatShortDuration` ("1 h 22", "4 h 00", "14 min").
- **Interface components**
  - `ui/studio/StudioSegments.tsx` and `.module.css`: the radio group with its sliding pill.
  - `ui/studio/ComparisonDumbbells.tsx` and `.module.css`: the rows, dumbbells, crossfade, difference swap and touch tap.
  - `ui/studio/StudioBlock.tsx`: an optional `action` beside the title.
  - `ui/studio/index.ts`: exports.
- **Sleep feature**
  - `features/areas/studio/sleep/stage-comparison.ts`, new: shares, periods, differences, judgements and the rows.
  - `LastNightTab.tsx` uses it.
  - `last-night-figures.ts` loses `nightStageFigures`, now unused.
- **Wording:** `language/messages/en|fr/studio-sleep-tabs.ts` gain `lastNight.compare`.
- **Tests:** listed under Checks.

### Choices

1. **The selected period is not remembered.** Each visit opens on 7 n, as the spec's default. Storing it would be a new setting.
2. **The comparison text is two unbreakable halves.** "7 n 16% (1 h 18)" and "→ last 17% (1 h 22)" share one line when they fit. Otherwise they wrap between the halves, onto two lines inside the height of the large figures. The row never grows. At 1920 the hovered Deep row of the demo data reads on one line (screenshot). Realistic worst cases take two lines at 1920 for three of the four English rows, and two lines on every row at 1440.
3. **When even half the text cannot fit beside the label, the label gives way too** during the hover, and the text uses the whole line. The stage stays readable from its colored dots. In my measures this happened only in English at 1440, on the Awake row with "that night".
4. **French says « nuit » for the night, not « cette nuit ».** For example: « 7 n 18 % (1 h 18) → nuit 17 % (1 h 22) ». « cette nuit » was 25 px too wide on the « Paradoxal » row at 1920. Shares follow each language's own format: "17%" in English, « 17 % » in French.
5. **For a night other than last night**, the text says "that night" in English and « nuit » in French, instead of "last".
6. **Arrows move the focus only; Enter or Space choose,** as the spec asks. A standard radio group would also choose on arrows. Enter and Space are handled by the selector itself, so they work the same in every browser.
7. **Stage labels use the stage color tokens.** The light and awake labels are therefore grey, as in the stage legend.

### Deviations

1. **The full `npm run build` was not run.** Your preview was running again (API 4000, web 5173). This part changes the web app only: the web build passed, and the API is unchanged since Part 2.
2. **The comparison text's line box ends 5 px below the head line.** Its last line sits on the label's baseline. That is the space under the letters, inside the 4 px gap above the dumbbell. No letter touches a dot: checked on the French 1440 hover captures.

### Open questions

1. **The 7 n text counts only recorded nights.** Should it name how many nights the average covers when fewer than 7 (or 30) are recorded? The chips used to say "· 6 n"; the text now says "7 n" whatever the count. **Answered in Correction 1: it names the real count.**
2. **The differences are small on real data** (1 to 3 points), so the hollow and filled dots often almost touch. Do you want the scale to start higher than 0 for this pattern, or is the honest 0-based scale right? **Answered in Correction 1: the scale stays from 0.**

## Part 3 — Correction 1

### Status

Done.

- **The comparison text names the nights it covers.** When a period has fewer recorded nights than its length, the text says so: "6 n 20% (1 h 30) → last 20% (1 h 30)" when 6 of the last 7 nights are recorded, "29 n …" for 29 of 30.
- **Nothing else names the count.** The selector buttons still read "Prev · 7 n · 30 n", and the difference has no count to show.
- **The averages already used only the recorded nights,** and the difference is computed from them, so both follow the real count. A full period still reads "7 n" and "30 n". "Prev" is unchanged.
- **The scale stays from 0,** as you chose.
- **Standing rule 1 noted:** no git command at all, not even typed by mistake.

### What changed

- `features/areas/studio/sleep/stage-comparison.ts`: a period now carries the shares and the number of recorded nights they cover (`PeriodShares`). The comparison text names the period with that number.
- `language/messages/en|fr/studio-sleep-tabs.ts`: `compare.periodNights(count)`, which gives "6 n" in both languages, as the selector writes « 7 n ».
- **Tests:**
  - `stage-comparison.test.ts` gains one test. With one night of 7 unrecorded it checks:
    - the period counts 6 nights and 30 n counts 9 (only 10 days of history);
    - the text reads "6 n 21% (1 h 32) → last 23% (1 h 40)", and the difference is "+2", from the 6 nights;
    - a full week still reads "7 n";
    - French reads « 6 n 21 % ».
  - `studio-sleep-tabs.test.tsx`: the fixture's text reads "6 n …" while the selector still reads "Prev · 7 n · 30 n".
  - `studio-facts.test.tsx`: the 7-night fact now reads "6 n 20% (1 h 30) → last 20% (1 h 30)" and the 30-night fact "29 n 54% (4 h 00) → last 54% (4 h 00)", the real counts of the fixture.

### Checks

Run on 23 December 2026.

| Check | Result |
| --- | --- |
| Tests of the touched areas | 4625 of 4625 in 257 files (`features/areas/studio`, `ui/studio`, the Sleep and facts page tests, `language`, `test/`). `stage-comparison.test.ts` 11, `studio-sleep-tabs.test.tsx` 22, `studio-facts.test.tsx` 45 |
| `lint`, `format:check`, web build | Pass |
| Screenshots | None asked for this correction |
| Full build | Not run: your preview is running (API 4000, web 5173), and this correction changes the web app only |

## Part 3 — Correction 2: the period change keeps its nodes and its animation

### Status

Done. On each period change:

- the difference fades out, takes its new value and fades back in, on one element that stays in place;
- the hollow dot and the line slide (450 ms);
- the pill slides.

Every element of the rows is now the same node before and after a change. This was checked in headless Edge, not only in the simulated page.

### The cause

I measured it in a real browser before changing anything, with four period changes in a row.

- **Rows, dots and lines were already kept.** Each row, hollow dot, line and filled dot stayed the same node (4 of 4 each time), and their transitions ran (`left` and `width`).
- **The difference was not kept.** It was drawn as two text elements, the old value fading out and the new one fading in, keyed on a change counter. Every period change removed both and created two new ones (0 of 8 nodes kept). The fade relied on CSS keyframe animations starting on freshly created nodes. That is fragile: a re-render at the wrong moment, or a browser that starts the animation a frame late, shows the new value at once.
- **The motion was also hard to see.** The settling easing, cubic-bezier(.2,.8,.2,1), puts most of the change in the first frames. The old difference was at 24 % opacity after 58 ms, so the swap read as instant. The dots move only 2 to 10 px, front-loaded the same way.
- **Windows is not the cause.** Its "Animation effects" setting is on, so Edge does not report reduced motion.
- **I could not reproduce a complete loss of animation on my side.** The two causes above are the ones I could establish.

### The fix

- **The difference is one element that stays in place.** On a change it fades out with the Web Animations API (225 ms, half of `compareMove`). It then takes its new value and color, and fades back in (225 ms). Under reduced motion it changes at once.
- **The fade has its own easing token**, `fade` = cubic-bezier(.4,0,.2,1), symmetric, so both halves are visible. The dot, line and pill keep `compare` (450 ms, settling easing) as Part 3 asked.
- **The CSS keyframes of the old swap are removed.**

### Checked in headless Edge

Four changes: Prev, 30 n, 7 n, Prev. The page was sampled on every animation frame.

| What | Result |
| --- | --- |
| Same nodes after each change | Rows 4/4, hollow dots 4/4, lines 4/4, filled dots 4/4, differences 4/4 |
| Running during a change (`document.getAnimations()`) | Transitions `left` on the hollow dot, `left` and `width` on the line, the border color of the dot, and `transform` on the pill. The difference's fade shows in its measured opacity (next row) |
| Difference, first change (−1 → −3) | Opacity 0.84 at 61 ms, 0.44 at 98 ms, 0 at 225 ms. Then −3 fades in: 0.01 at 261 ms, fully shown at the next kept sample, 498 ms |
| Hollow dot and line, first change | 1636 → 1646 px, and the line 3 → 13 px. The transitions last 450 ms; with the settling easing, the dot is at 1645 px by 171 ms |

Tests (`comparison-dumbbells.test.tsx`, 17):

- the row, difference, hollow dot, line and filled dot are the same nodes after a change;
- with a stubbed `animate`: fade out 1 → 0 (225 ms, the fade easing, held at the end), then the new value on the same node, then fade in 0 → 1.

## Part 4 — "You slept" as a 24-hour dial

### Status

Done. A reusable `DialFigure` (`ui/studio/`) replaces the large "7 h 48 min", the "22:45 → 06:47" chip and the score line. It keeps the title "You slept".

- **The dial (220 px).** A ring with 24 ticks, longer every 6 hours, and the labels 00, 06, 12 and 18 outside. Midnight is at the top, and time turns clockwise.
  - **The arc** is in the Sleep coral, from the time asleep to the wake time, with rounded ends and a white dot at each end.
  - **In the center:** "7 h 48" (the figures large, "h" small and grey) and "22:45 → 06:47" in grey.
- **Right of the dial:** "Score" (small grey), the score in large figures, the gap to the 30-night average ("+7 vs 30-night avg"), and "Best in N nights" as a green chip when it applies.
  - The gap is green above the average, coral below, and grey when equal ("Same as the 30-night avg").
  - The count in the gap is the real number of scored nights, as in the former line.
- **Motion.**
  - The arc draws from the time asleep to the wake time: 1.1 s after 150 ms, cubic-bezier(.2,.8,.2,1).
  - The start dot fades in as the arc starts and the end dot when it arrives.
  - The duration and the score count up from 0: 900 ms, ease-out cubic-bezier(0,0,.58,1).
  - All of this replays when another night is chosen with "Go to a night": the dial is rebuilt for each night.
- **Hovering the arc** shows a small box: "Asleep 22:45 · up 06:47".
- **A night not recorded** shows the empty ring, "Not recorded" in the center, and no score.
- **Reduced motion:** everything is shown at once.
- **Both languages.** French reads « Endormi 22:45 · levé 06:47 » and « +7 face à la moy. sur 30 n. ».
- **Height:** the block is 258 px tall, under Night by night's 362 px, so the row and the bottom row do not move. The next row starts at y 623, as before this part.

### Measures (headless Edge, demo data)

| What | Result |
| --- | --- |
| Arc of last night (22:45 → 06:47) | Starts at 341.25°, sweeps 120.5° |
| First display, sampled every 60 ms | Duration and score 1 h 49 and 19 at 2 ms, 4 h 41 and 50 at 249 ms, 7 h 48 and 83 by 747 ms. Start dot opacity 0.59 at 125 ms, 1 by 249 ms. End dot 0 until 1116 ms, 0.72 at 1239 ms, 1 at 1362 ms |
| "Go to a night" (18 December) | The counters start again from 0 h 00 and 0. The arc becomes 343.75° + 115° (22:55 → 06:35) |
| Hovering the middle of the arc | Box "Asleep 22:45 · up 06:47" |
| Reduced motion | Counters final at once; both end dots at opacity 1; no dial animation running |
| Column heights, top row (1920 × 960) | 258, 362 and 318 px; the next row at y 623 in dark and light. In French: 258, 344 and 318 px |
| Phone (390 px) | The block spans x 28 to 362; the score wraps under the dial; the page is 390 px wide, so nothing scrolls sideways |

### Screenshots

- `part-4-dial-1920x960-dark.png`
- `part-4-dial-1920x960-light.png`
- `part-4-dial-mid-animation-1920x960-dark.png`: about 550 ms after load. The arc is nearly drawn, the end dot is not shown yet, and the counters read 7 h 16 and 77.
- `part-4-dial-arc-hovered-1920x960-dark.png`: the box over the arc.
- `part-4-dial-390-dark.png`: the phone.

### Checks

Run on 23 December 2026.

| Check | Result |
| --- | --- |
| Tests of the touched areas | 4642 of 4642 in 258 files (`ui`, `features/areas/studio`, `features/today`, `style`, `language`, `test/`, and the Sleep, facts, Drinks, Drinks-layout and style-guide page tests) |
| New and changed test files | `dial-figure.test.tsx` 12 (new); `sleep-tabs.test.ts` 24; `studio-sleep-tabs.test.tsx` 22; `studio-facts.test.tsx` 45; `studio-tabs-look.test.ts` 23 |
| What the tests cover | Arc angles: a night across midnight (22:45 → 06:47), one starting after midnight (00:30 → 07:00), a daytime sleep, and one over 12 hours (large arc). The ticks and labels. The not-recorded state. The hover box. Reduced motion, where the counters show their final values at once. That motion waits for `no-preference`. The tokens. The gap colors |
| `lint`, `format:check`, web build | Pass |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`); API on 4100 ("Outbound variables empty: 14 of 14"); web on 5174; no request left the machine. All stopped and removed afterwards |

### What changed

- **Style layer**
  - `style/studio/studio-tabs-tokens.ts`:
    - colors `dial` (track, tick, arc = the Sleep coral `coralMark`, end = white), in both themes;
    - sizes `dial` 220, `dialRing`, `dialTick`, `dialTickLong`, `dialTickGap`, `dialLabelGap`, `dialEnd` and `dialSide`;
    - durations `dialDraw` 1100, `dialDrawDelay` 150, `dialEndFade` 200 and `dialCount` 900 ms;
    - easings `dialDraw` (settling), `countUp` (ease-out), and `fade` (Correction 2).
  - `style/index.ts` exports the easings.
- **Interface components**
  - `ui/studio/dial-geometry.ts` (angles, arc path, ticks, labels) and `DialFigure.tsx` with its `.module.css`, all new.
  - `ui/motion/use-count-up.ts` takes an optional duration and easing.
  - `ui/studio/ComparisonDumbbells.tsx` and `.module.css` (Correction 2).
  - `ui/studio/index.ts`: exports.
- **Sleep feature**
  - `features/areas/studio/sleep/last-night-figures.ts`: `sleepDialOf` replaces `sleptFigureOf`.
  - `LastNightTab.tsx` shows the dial, rebuilt for each chosen night.
- **Wording:** `language/messages/en|fr/studio-sleep-tabs.ts` gain `lastNight.dial`.
- **Tests:**
  - New: `ui/studio/dial-figure.test.tsx`.
  - Updated: `sleep-tabs.test.ts`, `studio-sleep-tabs.test.tsx`, `studio-tabs-look.test.ts` and `comparison-dumbbells.test.tsx`.
  - `studio-facts.test.tsx`: the duration is now read as "7 h 12 min", the score as "Score 80", and the gap as "+4 vs 28-night avg". One fact is added: the dial's spoken label "24-hour dial: asleep 22:45, up 06:19, 7 h 12 min".
  - `drinks-layout-setting.test.tsx`: it waits for the page to stop changing, and now allows 3 s instead of 1 s, because the 900 ms count-up keeps the page changing by design.

### Choices

1. **The counted figures are hidden from screen readers.** They read, and the tests check, the final values in hidden text ("7 h 12 min", "Score 80"), so nobody hears a number halfway through the count.
2. **The center shows "7 h 48"** with only "h" as a unit, as in the spec's example. The full "7 h 48 min" is in the dial's spoken label and in the hidden text.
3. **"Best in N nights" keeps its green chip.** The spec names it, not its look.
4. **The hover box sits above the middle of the arc.** It can cover the "00" label while it is shown.
5. **Every night is redrawn and counted again** when "Go to a night" changes it. Only the dial is rebuilt; the other blocks keep their elements.

### Deviations

1. **The full `npm run build` was not run.** Your preview was running (API 4000, web 5173). These parts change the web app only, and the web build passed.
