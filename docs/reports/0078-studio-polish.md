# Report 0078 — Studio polish series

## Status of the series

Done. Every part and correction of the spec is in, and the final check passes. Nothing is released: the version stays 0.18.0.

| Part | What it brought | Status |
| --- | --- | --- |
| 1 and Correction 1 | "Show 30 nights" on Sleep: icon of stretching lines, label crossfade, rows growing and shrinking, button kept in view; a lighter hover in dark | Done |
| 2 | The preview's demo data always reach today: generated again at the first start of a new day, settings kept | Done |
| 3 and Corrections 1 and 2 | Stage figures as dumbbells with a "Prev · 7 n · 30 n" selector; the real night count in the comparison; the difference kept as one node with a scripted fade | Done |
| 4 | "You slept" as a 24-hour dial with counting figures | Done |
| 5 and Correction 1 | "Score every night": figures revealed beside the title, the key in the box of the "i", nights marked by holiday or eve, day off, outing and drinks; a "Day off" flag on all-day calendar events | Done |
| 6 and Correction 1 | Last night's bottom row: every block the height of "Score every night", the column charts and their labels fitted to the matrix, the row at the bottom of the panel | Done, after the final check (see Part 6) |

## Final check

Run on 24 December 2026, once, after Part 5 Correction 1.

| Check | Result |
| --- | --- |
| `npm run test` | Contracts 532 of 532 (34 files); API 5,064 passed and 2 skipped of 5,066 (333 files); web 4,678 of 4,678 (260 files); updater 202 of 202 (12 files); release 23 of 23 (1 file) |
| `npm run test:integration` | 429 of 429 (42 files), on "Database target: host 127.0.0.1:5432, database lifeos_test". The 31 migrations, the day-off migration included, applied to `lifeos_test` |
| Build | Passes, run as you chose (see below): contracts, web and updater with their own build; the API compiled with its build configuration (`tsc -p tsconfig.build.json`, the builder of `nest build`) into a scratchpad folder |
| `npm run lint`, `npm run format:check` | Pass |

**One failure fixed, caused by this series.** The first `npm run test` had one API failure out of 5,066: `scripts/demo-seed.spec.ts` expected "My calendar" with 16 demo events. Part 5 added the demo day off, so there are 17. The test now says 17; the file passes (10 of 10), and the whole API suite passed again afterwards (the figures above). Nothing else failed.

**How the build ran.** Your preview was running (API 4000, web 5173). Its API runs `nest start --watch` from `apps/api/dist`, which the full `npm run build` empties. I asked, and you chose a scratch API build:

- `npm run build -w @lifeos/contracts`, `-w @lifeos/web` and `-w @lifeos/updater` ran as usual;
- the API compiled with `tsconfig.build.json` into the scratchpad, with no error, `main.js` included;
- `prisma generate` was not run again: the schema has not changed since it ran this morning, and it would have rewritten files your preview's watcher follows;
- the real `npm run build`, with `prisma generate`, had passed in full this morning, in Part 5, while the preview was stopped. The API changed only by one test since then.

**Not touched:** `lifeos`, `.env`, port 4000 and your preview. Every live run used a scratch container (`127.0.0.1:5433`) with every outbound setting cleared, and was removed afterwards.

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

## Part 5 — "Score every night": header revealed on hover, and marked nights

### Status

Done. Both halves are in.

- **A. The header.**
  - "Score every night" now stands alone with a small round "i".
  - On hover, keyboard focus or a tap, "avg 75 · best 87 · 7 n 81" slide in beside the title.
  - The "i" opens the key: the four score levels, "No score", "Not recorded" and the four markers.
  - The chips, the legend row and the "7 nights: …" line are gone from view.
- **B. Marked nights.** A night now carries a small icon on the corner of its square when the evening it starts on was:
  - a Belgian public holiday or an eve (star);
  - a day off (sun);
  - a day with an outing (two people);
  - a day with alcoholic drinks (glass).
  The box of the square names every reason, for example "Sat 26 Dec · 59 · Christmas · 4 drinks".

**The day off.** The Calendar had no way to mark a day off, so I stopped and asked, as the part says. You chose a "Day off" flag on the event. It is now:

- a switch in the event panel, shown only for an all-day event;
- the field `dayOff` on events;
- a new database column, which only an all-day event may set.

**What to do on your machine:**

1. Restart `local.cmd`. Step 6 applies the new migration to `lifeos_preview`.
2. The preview's demo data then gain a day off 12 days back, at their next refresh: the first start of a new day, or `local-reset.cmd`.
3. With today's date, the stars show from tomorrow:
   - 25 December: the night of Christmas Eve;
   - 26 December: the night of Christmas;
   - 1 January: the night of New Year's Eve.
   1 and 11 November are already marked.

### What the marks mean

- **Which day a night belongs to.** A night dated D, the morning of waking, belongs to day D − 1, the evening it starts on. A night that starts after midnight still belongs to the evening before, as the part says.
- **Public days.** They come from a domain module keyed by country (`domain/calendars/public-days`), with Belgium the only country and the default, and no setting.
  - The holidays are the ten Belgian ones the calendar already computed, Easter included.
  - The eves are 24 and 31 December.
  - The API answers with its country, so a later setting can choose another one.
- **Day off.** Any all-day event marked as a day off, in any calendar, hidden ones included. Every day it covers counts, repeats too.
- **Outing.** At least one outing logged that day in Social.
- **Drinks.** At least one alcoholic drink that day. Soda and water do not count.
- **One marker per square, by priority:** star, then sun, then two people, then glass. The box lists every reason in the same order:
  - English: "Christmas Eve · Day off · Outing · 3 drinks";
  - French: « Réveillon de Noël · Congé · Sortie · 3 verres ».

The web app reads all of this from one new route, `GET /api/calendar/day-marks?from=&to=`. For each day that has a reason, it gives its public days, whether it is a day off, its outings and its alcoholic drinks.

### The header in figures

- **avg**: the 30-night average score.
- **best**: the best score of the 30 nights.
- **7 n**: the average of the last 7 nights.
- **Real counts**, as in Part 3 Correction 1:
  - the 7-night figure is named by the nights scored, so "5 n 78" when 5 of 7 are scored;
  - the average gets the count after it, "avg 76 28 n", only when nights are missing.
- **Nothing is lost.** The former facts stay as hidden text in the header for screen readers: "Avg 76 · 28 of 30 n", "Best 80" and "7 nights: avg 78, 5 of 7 scored".

### Measures (live, headless Edge, demo data)

The scratch API and the browser ran with their clocks moved to 8 January 2027, so that the demo data hold a Christmas and a New Year's Eve (see Deviations).

| What | Result |
| --- | --- |
| Markers on the demo matrix (120 nights) | people 26, glass 12, star 6, sun 1 |
| Christmas nights | "Fri 25 Dec · 73 · Christmas Eve"; "Sat 26 Dec · 59 · Christmas · 4 drinks" |
| Day marks route, 20 Dec to 8 Jan | Christmas Eve, Christmas (4 drinks), an outing on the 26th, the day off on the 27th, New Year's Eve, New Year's Day, and the drink days |
| Header at rest | Figures at opacity 0, shifted −6 px |
| Header on hover, sampled every 30 ms | 0.44 at 37 ms, 0.86 at 114 ms, 1.00 at 252 ms; −6 px to 0; transition 300 ms, cubic-bezier(.2,.8,.2,1) |
| "i" on hover | Box open below the header, 280 px wide, inside the window (y 645 to 931 of 960); closes when the pointer leaves |
| Keyboard | Tab reaches the "i" (`:focus-visible`): box open and figures shown. Escape closes the box |
| Real touch | A tap on the title shows the figures, the next tap hides them. A tap on the "i" opens the box, the next tap closes it |
| Marker fade | Opacity 0 until about 140 ms, 0.62 at 184 ms, 1 at about 324 ms (200 ms after a 150 ms delay); squares at 1 throughout |
| Reduced motion | Markers at opacity 1 at once, no animation running; figures shown at once on hover (no transition) |
| Marker | 7 px icon on a 1 px halo, 9 × 9 px in all, reaching 2 px out of the corner, into the 3 px gap. No marker is clipped |
| Contrast of a marker | Text color on the panel color, the same on every score level: 16.15 : 1 dark, 16.83 : 1 light |
| Heights | The bottom row starts at y 623 as before. The block is 194 px tall, under the 265 px of Hours per night beside it. The page does not scroll |
| Phone (390 px) | The box spans x 28 to 308, inside the screen |
| French | « moy. 75 · record 87 · 7 n 81 »; the key reads « Moins de 60 … Jour férié ou réveillon · Congé · Sortie · Boissons alcoolisées » |
| Outbound requests | None (blocked list empty) |

### Screenshots

In `docs/reports/0078-studio-polish/`, all 1920 × 960, dark, the clocks at 8 January 2027:

- `part-5-header-at-rest-1920x960-dark.png`
- `part-5-header-hovered-1920x960-dark.png`
- `part-5-info-box-open-1920x960-dark.png`
- `part-5-matrix-markers-1920x960-dark.png`: every marker kind, with the box of the Christmas night open.

Two more:

- `part-5-matrix-markers-zoom-2x-dark.png`: the matrix at twice the pixel density, to see the icons.
- `part-5-info-box-open-390-dark.png`: the box on a phone.

### Checks

Run on 24 December 2026. Your preview was not running and Docker was stopped, so the full `npm run build` ran this time.

| Check | Result |
| --- | --- |
| `npm run build` (API and web) | Passes |
| `npm run lint`, `npm run format:check` | Pass |
| API, touched folders | 449 of 449 in 30 files (`domain/calendars`, `interface/calendars`, the contracts agreement, `application/demo`, `scripts/preview`, `interface/plans`) |
| Contracts | 532 of 532 in 34 files |
| Web, touched areas | 4671 of 4671 in 260 files (`ui`, `features/areas/studio`, `features/calendar`, `features/today`, `style`, `language`, `data`, `test`, and the Sleep, facts, Drinks, Drinks-layout and style-guide page tests). After the last change (the marker as a badge): `ui/studio`, `style`, Sleep and facts again, 800 of 800 in 42 files |
| Integration tests | Not run, as the series rules say. `prisma-calendar-repositories.integration.spec.ts` is updated for the new column: a day off round trip, and the check that refuses a day off on a timed event |
| Live run | Scratch PostgreSQL in a container (`127.0.0.1:5433`, `lifeos_test`), with "Database target: … lifeos_test" printed. API on 4100 with "Outbound variables empty: 14 of 14" and "Automatic Garmin sync is off". Web on 5174. All stopped and removed afterwards, and Docker Desktop stopped again |

What the new tests cover:

- **Belgian holidays 2025 to 2028** (`public-days.spec.ts`): the ten holidays and two eves of each year, with Easter Monday, Ascension and Whit Monday, their order, and a range across the new year.
- **Day marks** (`day-marks.spec.ts`, controller spec):
  - every reason of a day;
  - a day off over a span, in a weekly series, and inside the range only;
  - soda not counted;
  - only the days with a reason;
  - a day off of a hidden calendar kept;
  - 400 days accepted and 401 refused.
- **The day off:** refused on a timed event (domain and API), kept in the contract, the draft and the panel. The panel shows the switch only for an all-day event and saves `dayOff: true`.
- **The night-to-day rule:** across a month and a year, and the night after the day marked, never the night before.
- **The priority:** every combination, from all four reasons down to drinks alone.
- **The reasons in both languages:** the twelve public day names, unique in each language.
- **The header:**
  - figures hidden from speech and the full facts kept as hidden text;
  - a touch tap shows them until the next tap;
  - the "i" opens on keyboard focus, closes on blur and Escape, toggles on a tap or a click, and closes on a tap outside;
  - every movement waits for `prefers-reduced-motion: no-preference`, and hover answers only pointers that can hover.
- **The markers:** one per marked square, the reasons in the square's box, the badge built from tokens only, and the fade waiting for no-preference.
- **The tokens:** the new tokens, and the marker contrast, at least 4.5 : 1 in every theme.
- **The list-of-facts test.** Facts with a place in the header or the box are now read there only:
  - from the header: the average, the best and the 7 nights with their counts, both as shown and as spoken;
  - from the box of the "i": the four levels, "No score", "Not recorded" and the marker meanings.

### What changed

- **Database:** migration `20261224120000_event_day_off` (`calendar_event.day_off`, false by default, with the check `calendar_event_day_off_all_day`); `schema.prisma`.
- **API**
  - Domain:
    - `domain/calendars/event.ts`: `dayOff`, refused on a timed event;
    - `public-days.ts` (new): public days by country, Belgium only;
    - `day-marks.ts` (new): the reasons of each day.
  - Application:
    - `application/calendars/list-day-marks.ts` (new);
    - `list-occurrences.ts` exports its range check.
  - Interface:
    - `interface/calendars`: the route, its pipe, its response and its module;
    - `toEventDraft` and `toEventResponse` carry `dayOff`.
  - Infrastructure: `prisma-calendar-event-repository.ts`.
  - Demo data:
    - `application/demo/demo-calendar.ts`: a day off on the Friday of the week before;
    - `scripts/preview/demo/preview-calendar.ts`: a day off 12 days back.
- **Contracts:** `calendar/day-marks.ts` (new, with its spec); `dayOff` on events.
- **Web**
  - Style: `style/studio/studio-tabs-tokens.ts`, with the new sizes, durations, easing and the marker colors, and `studio-tabs-contrast.ts`.
  - UI, in `ui/studio/`:
    - `RevealHeading`, `InfoTip` and `NightMarkerIcon` (new);
    - `StudioFigure` takes a revealed heading;
    - `DayMatrix` draws markers and moves its legend into the "i" when the header reveals;
    - `MarkLegend` can stack;
    - `index.ts` exports them.
  - Data: `fetchDayMarks`, `useDayMarks` and their query key. Saving a day or an event refreshes the marks.
  - Sleep feature:
    - `night-marks.ts` (new);
    - `sleep-matrices.ts`: markers, reasons and the score key;
    - `last-night-figures.ts`: `scoreHeaderOf` replaces `scoreChipsOf`;
    - `use-sleep-tab-data.ts` and `sleep-tabs.ts` load the marks;
    - `SleepCharts.tsx` and `LastNightTab.tsx`.
  - Calendar: `event-draft.ts` and `EventPanel.tsx`, the "Day off" switch.
  - Wording: `language/messages/en|fr/studio-sleep-tabs.ts` gain `lastNight.header`, `key` and `reasons`.
- **Tests**
  - New: `public-days.spec.ts`, `day-marks.spec.ts`, `contracts/calendar/day-marks.spec.ts`, `night-marks.test.ts`, `reveal-heading.test.tsx`.
  - Updated:
    - API: `event.spec.ts`, `occurrences.spec.ts`, `calendar.controller.spec.ts`, `calendar-contracts-agreement.spec.ts`, the integration spec of the calendar repositories, and the demo calendar, seeding, summary and preview specs (one event more);
    - contracts: `calendar.spec.ts`;
    - web: `event-draft.test.ts`, `calendar-page.test.tsx`, `day-matrix.test.tsx`, `studio-tabs-look.test.ts`, `sleep-tabs.test.ts`, `studio-sleep-tabs.test.tsx`, `studio-facts.test.tsx`, `drinks-layout-setting.test.tsx`;
    - `test/fake-calendar-api.ts` answers the day marks.
- **Docs:**
  - `docs/features.md`, under Calendar and Sleep;
  - `docs/architecture.md`, "Days off and day marks";
  - the spec with Part 5, verbatim.

### Choices

1. **A day off is an all-day event only.** A timed event cannot be one; the switch shows only for "All day". I offered it that way in the question, and the API and the database enforce it.
2. **A day off counts in every calendar,** hidden ones included. Hiding a calendar is a way of viewing it, not a statement about the day.
3. **The "Day off" switch is in English only,** like the rest of the event panel, which has no French yet. The names of the markers and reasons on Sleep are in both languages.
4. **One focus stop for the header: the "i".** Tabbing to it shows the figures and opens the key. The header itself is not a second stop.
5. **The four score levels are named by their ranges** ("Under 60", "60 to 79", "80 to 89", "90 and over"), instead of the former "Lower … Higher" row.
6. **The marker icons are the filled Solar icons** the app already uses (star, sun, a group of two, a wine glass). No new dependency.
7. **"Outing" becomes "2 outings" for two,** and drinks read "1 drink", "3 drinks" (« 1 verre », « 3 verres »).
8. **Christmas Day is named "Christmas"** in the box, as in the part. The calendar's own holiday list still says "Christmas Day".

### Deviations

1. **The marker sits on the corner as a small badge, not inside the square.** At 1920 px the squares are 18 px wide and their two digits fill them. A 7 px icon inside the top-right corner covered the second digit (first capture, replaced).
   - The icon is now the text color on a 1 px halo of the panel color, and reaches 2 px into the 3 px gap between squares, so the digits stay clear.
   - "Readable on every score level" is then met by one pair, text on panel: 16 : 1 in both themes.
   - The former idea, the number color of each level, would have needed a check per level. It no longer applies.
2. **The screenshots and live measures were taken with the scratch clocks at 8 January 2027.** Today is 24 December, so Christmas and New Year's Eve are still ahead, and last year's fall outside the matrix. The demo data cannot hold a Christmas otherwise.
   - The scratch API, the demo-data load and the headless page ran with their clocks moved through a scratchpad hook.
   - Nothing in the repository depends on it.
   - The demo data did gain the day off the part asked for. Outings and drink days were already there.
3. **The Drinks layout test now compares the two layouts with reduced motion.** It compares the HTML of a page in both layouts. In one large run it caught the Part 4 count-up of the dial at "0 h 00" in one layout and "7 h 12" in the other. With reduced motion the counters show their final values at once, so the comparison no longer depends on timing. It passes alone and in the full set of touched tests.
4. **A migration and a contract change in a polish series.** They follow from your answer on the day off.

### Proposals for later specs

1. **The two-people icon is hard to tell at 7 px.** The star, the sun and the glass read well. A simpler mark for outings, or slightly larger squares when the matrix has room, would help.
2. **A country setting** for the public days, now that the module and the route are keyed by country.
3. **The event panel and the rest of the Calendar in French.**

## Part 5 — Correction 1: the "i" and its box

### Status

Done.

- **The "i" is upright and centred.** It is no longer a letter in italics but a drawn glyph, a dot and a stem on the middle line of its circle.
  - Measured in Edge, the ink sits 0 px off centre across and 0.2 px off centre up and down, in both themes and at both sizes.
  - Its color follows the theme: grey at rest, the text color when the box is open.
- **The sentence is gone.** "A marker shows the day a night starts on, one per square:" is removed in both languages.
- **The key is more compact.** The levels, "No score", "Not recorded" and the four markers with their icons now:
  - sit in two columns, levels on the left and markers on the right;
  - use the 12/16 label text instead of the 13/18 note text;
  - are 2 px apart (a new `keyGap` token).
- **The box stays inside the panel and the window.**
  - It opens below the "i" when there is room, otherwise above it.
  - It starts at the "i" and shifts sideways to stay inside, keeping 8 px from the edges.
  - Where even that is too narrow, it narrows to the room it has.
  - It is placed by measurement before it is painted, and again when the window is resized.
- **The list-of-facts test.** The sentence was never one of its facts: it read the levels, "No score", "Not recorded" and the marker meanings from the box, and still does. Only two UI tests had the sentence in an expected text; they no longer do.

### Measures (headless Edge, dark, the "i" hovered)

| Window | Language | Side | Box (left, top, right, bottom) | Panel | Inside panel and window | Columns |
| --- | --- | --- | --- | --- | --- | --- |
| 1920 × 960 | English | below | 435, 646, 706, 770 | 288, 236, 1864, 888 | Yes | 2 |
| 1920 × 960 | French | below | 461, 628, 752, 752 | 288, 236, 1864, 870 | Yes | 2 |
| 1440 × 800 | English | above | 435, 525, 706, 649 | 288, 236, 1384, 915 | Yes | 2 |
| 1440 × 800 | French | above | 461, 543, 752, 667 | 288, 236, 1384, 933 | Yes | 2 |
| 1920 × 960, light | English | below | 435, 646, 706, 770 | 288, 236, 1864, 888 | Yes | 2 |
| 390 × 844, header at the bottom of the screen | French | above, shifted 112 px left | 63, 673, 354, 797 | the panel spans the page | Yes | 2 |

At 1440 × 800 the panel runs below the window, so the box opens above the "i". On the phone it moves left to stay inside. No request left the machine.

### Screenshots

- `part-5-c1-info-box-open-1920x960-dark.png`: below the "i", two columns.
- `part-5-c1-info-box-open-1440x800-dark.png`: above the "i", two columns.

### Checks

- **Tests of the touched modules:** 836 of 836 in 46 files (`ui/studio`, `style`, `language`, the Sleep feature, the Sleep, facts and Drinks-layout page tests), then the final check above.
- **New tests in `reveal-heading.test.tsx`:**
  - the "i" is a glyph with no letter and no italic, its dot and stem on the middle line;
  - the bounds keep inside both the panel and the window, less the margin;
  - the box opens below with room, above without, and stays below when there is even less room above;
  - it shifts left at the right edge and right at the left edge;
  - it narrows when even the bounds are too small.
- **Token test:** `infoGap` 4, `infoMargin` 8, `keyGap` 2, `infoBox` 340.

### What changed

- `ui/studio/InfoTip.tsx` and `.module.css`: the drawn "i", the placement and the box anchored to the "i".
- `ui/studio/info-tip-place.ts` (new): the pure placement.
- `ui/studio/DayMatrix.tsx` and `.module.css`: the key without its sentence, markers as a plain list (`markers` is now a list of entries), compact list.
- `ui/studio/chart-marks.module.css`: the stacked legend, compact.
- `style/studio/studio-tabs-tokens.ts`: `infoGap`, `infoMargin`, `keyGap`; `infoBox` from 280 to 340.
- `features/areas/studio/sleep/LastNightTab.tsx`.
- `language/messages/en|fr/studio-sleep-tabs.ts`: `key.marked` removed.
- Tests: `reveal-heading.test.tsx`, `day-matrix.test.tsx`, `studio-sleep-tabs.test.tsx`, `studio-tabs-look.test.ts`.

### Choice

1. **The box may be up to 340 px wide** (was 280) so that the French key also fits in two columns. In English it measures 271 px. On a narrow screen it still keeps inside, as the phone row shows.

## Files touched in the series

Folded from the progress file of the series, which is now deleted.

- **Docs**
  - `docs/specs/0078-studio-polish.md`: every part and correction, verbatim.
  - This report and its 27 screenshots in `docs/reports/0078-studio-polish/`.
  - `docs/development.md` (Part 2); `docs/features.md` and `docs/architecture.md` (Part 5).
- **Tools:** `tools/local/local.ps1` (Part 2).
- **Database:** migration `20261224120000_event_day_off`, `apps/api/prisma/schema.prisma` (Part 5).
- **API**
  - Preview (Part 2): `scripts/preview/preview-data-loader.ts` (+ spec, new), `preview.ts`, `preview-database.spec.ts`; `src/application/demo/demo-data-seeding.ts` (+ spec); `src/interface/demo/demo-data-database.ts`.
  - Calendar and day marks (Part 5):
    - domain: `src/domain/calendars/event.ts`, `public-days.ts`, `day-marks.ts` (+ specs);
    - application: `src/application/calendars/list-day-marks.ts`, `list-occurrences.ts`;
    - interface: `src/interface/calendars/*`, `src/interface/validation/contract-pipes.ts`;
    - infrastructure: `src/infrastructure/database/prisma-calendar-event-repository.ts`;
    - demo: `src/application/demo/demo-calendar.ts`, `scripts/preview/demo/preview-calendar.ts`.
  - Tests updated: `event.spec.ts`, `occurrences.spec.ts`, `calendar.controller.spec.ts`, `calendar-contracts-agreement.spec.ts`, `prisma-calendar-repositories.integration.spec.ts`, `demo-calendar.spec.ts`, `demo-data-seeding.spec.ts`, `demo-data-summary.spec.ts`, `preview-demo-data.spec.ts`, `scripts/demo-seed.spec.ts`.
- **Contracts:** `calendar/calendar.ts`, `calendar/day-marks.ts` (+ spec, new), `calendar/calendar.spec.ts`, `index.ts` (Part 5).
- **Web**
  - Style:
    - `style/studio/studio-tabs-tokens.ts` and `studio-tabs-contrast.ts` (Parts 1 to 5);
    - `style/index.ts`, `style/format/quantities.ts`.
  - UI (`ui/studio/`):
    - Part 1: `ListToggle` with `list-lines.ts`, `row-presence.ts`, `use-kept-in-view.ts`; `NightBars`.
    - Part 3: `StudioSegments`, `ComparisonDumbbells`, `StudioBlock`.
    - Part 4: `DialFigure` with `dial-geometry.ts`; `ui/motion/use-count-up.ts`.
    - Part 5: `RevealHeading`, `InfoTip` with `info-tip-place.ts`, `NightMarkerIcon`, `StudioFigure`, `DayMatrix`, `MarkLegend`, `chart-marks.module.css`.
    - Part 6: `tabs/row-plot.ts` (new), `tabs/StudioBoard`, `tabs/SquareColumns`, `tabs/StudioTabs.module.css`, `DayMatrix`.
    - `index.ts`.
  - Data (Part 5): `data/endpoints/calendar-endpoints.ts`, `data/queries/calendar-queries.ts`, `query-keys.ts`, `saved-day.ts`, `data/index.ts`.
  - Sleep feature (`features/areas/studio/sleep/`): `SleepInTabs.tsx` (Part 6), `LastNightTab.tsx`, `stage-comparison.ts`, `last-night-figures.ts`, `night-marks.ts`, `sleep-matrices.ts`, `use-sleep-tab-data.ts`, `sleep-tabs.ts`, `SleepCharts.tsx`.
  - Calendar (Part 5): `features/calendar/event-draft.ts`, `EventPanel.tsx`.
  - Wording: `language/messages/en|fr/studio-sleep-tabs.ts`.
  - Tests:
    - new: `list-toggle.test.tsx`, `row-presence.test.ts`, `comparison-dumbbells.test.tsx`, `stage-comparison.test.ts`, `dial-figure.test.tsx`, `night-marks.test.ts`, `reveal-heading.test.tsx`, `row-plot.test.tsx`;
    - updated: `day-matrix.test.tsx`, `studio-tab-hover.test.tsx`, `sleep-tabs.test.ts`, `studio-tabs-look.test.ts`, `event-draft.test.ts`, `calendar-page.test.tsx`, `app/studio-sleep-tabs.test.tsx`, `app/studio-facts.test.tsx`, `app/drinks-layout-setting.test.tsx`;
    - test support: `test/css-rules.ts` (new), `setup.ts`, `viewport.ts`, `fake-calendar-api.ts`.

## What to do on your machine

1. Restart `local.cmd` once, if you have not since Part 5: step 6 applies the day-off migration to `lifeos_preview`.
2. The demo day off and the Christmas marks follow the dates, as told in Part 5.
3. Nothing else is needed.

## Part 6 — Last night: a compact, aligned bottom row

### Status

Done. The bottom row of Last night now has one plot height: that of the matrix's 7 rows.

- **"Hours per night" and "Score per week" fit it.** Their squares are sized from that height, with the matrix's gap, and never larger than the matrix's squares. Their scales and the target line are unchanged; the target line is now placed from the bottom of the plot.
- **The tops of the three plots are on one line, and their bottoms on one line.** The three blocks stretch to the row's height and each plot sits at the bottom of its block, so a taller heading does not break the alignment. One such heading is "Score every night" at 1440, whose hidden figures wrap under the title.
- **The label lines under the columns** (the values, then the days or the weeks and "in progress") sit on one baseline across both charts, in the same text styles. Under the matrix, the row keeps the same height empty: the new token `columnFoot`, 56 px, the height of those two lines.
- **The row is shorter, with the standard 24 px under it in the panel.** Only the two label lines hang below the plots.
- **Only when the blocks stand side by side** (the wide span, 1920 and 1440). On narrower layouts, where they stack, nothing changes. Nothing else on the page changes, and the Drinks charts, which use the same column component, are untouched.

### Measures (headless Edge, demo data, today's date)

| Window | Language | Plot tops (matrix, hours, weeks) | Plot bottoms | Value / label baselines (hours, weeks) | Row | Under the row |
| --- | --- | --- | --- | --- | --- | --- |
| 1920 × 960 | English | 673, 673, 673 | 817, 817, 817 | 836 / 853 in both | 623 to 873, 250 px | 24 px |
| 1920 × 960 | French | 655, 655, 655 | 799, 799, 799 | 818 / 835 in both | 605 to 855, 250 px | 24 px |
| 1440 × 800 | English | 724, 724, 724 | 875, 875, 875 | 894 / 911 in both | 650 to 931, 281 px | 24 px |
| 1440 × 800 | French | 742, 742, 742 | 893, 893, 893 | 912 / 929 in both | 668 to 949, 281 px | 24 px |
| 1920 × 960, light | English | 673, 673, 673 | 817, 817, 817 | 836 / 853 in both | 623 to 873 | 24 px |

- **Squares at 1920:** matrix 18 px with a 3 px gap; Hours per night 13.3 px for its 9 rows, filling the 144 px exactly; Score per week 18 px for its 5 rows. 1440: 19, 14.1 and 19 px.
- **Fonts:** values 600 14/20 and labels 12/16 in both charts.
- **Whole columns:** no column square crosses its plot's edges (0 at every size).
- **Hover:** the box of every chart opens at both sizes and in both languages, for example "Fri 6 Nov · 67 · 1 drink", "Sat 19 Dec · 7 h 18 min", "W50 · 7 Dec – 13 Dec · Average 75 · 7 nights scored".
- **Phone:** the row is not aligned and no chart is fitted.
- **Outbound requests:** none.

### Screenshots

- `part-6-bottom-row-1920x960-dark.png`
- `part-6-bottom-row-1920x960-light.png`

### Checks

Run on 24 December 2026. Your preview was running, so I built the web app only; the API did not change in this part.

| Check | Result |
| --- | --- |
| Tests of the touched modules | 1997 of 1997 in 116 files (`ui`, `features/areas/studio`, `style`, `language`, and the Sleep, facts, Drinks, Drinks-layout and style-guide page tests) |
| New tests | `ui/studio/tabs/row-plot.test.tsx` 7. Covered: the plot height of 7 rows; 9 rows filling it exactly with the matrix gap; 5 and 7 rows never larger than the matrix; narrow columns smaller; an aligned row giving the columns `--plot-height`, the gap and the target from the bottom; any other row unchanged; the stretch, bottom placement and foot rules |
| Updated tests | `studio-tabs-look.test.ts`: `columnFoot` equals the two label lines (4 + 20 + 24 + 8). `studio-sleep-tabs.test.tsx`: the bottom row aligned in the wide span with both charts fitted to one height, and not on the phone |
| `lint`, `format:check`, web build | Pass |
| Full suites | Not run again: they ran at the final check, before this part |
| Live run | Scratch PostgreSQL (`127.0.0.1:5433`, `lifeos_test`); API on 4100 ("Outbound variables empty: 14 of 14", Garmin sync off); web on 5174. All stopped and removed afterwards. Your preview and its database were not touched |

### What changed

- `ui/studio/tabs/row-plot.ts` (new): the shared plot of a row and the fitted square size.
- `ui/studio/tabs/StudioBoard.tsx` and `.module.css`: `BoardRow` takes `alignPlots`, which shares the plot and stretches the blocks.
- `ui/studio/DayMatrix.tsx` and `.module.css`: the matrix reports its squares to the row and keeps the foot under itself in an aligned row.
- `ui/studio/tabs/SquareColumns.tsx` and `.module.css`: the fitted mode.
- `style/studio/studio-tabs-tokens.ts`: `columnFoot`.
- `features/areas/studio/sleep/SleepInTabs.tsx` and `LastNightTab.tsx`: the bottom row aligned in the wide span.
- Tests listed above.

### Choices

1. **"Score per week" keeps 5 squares of the matrix's size,** since squares may not be larger. Its plot box has the same top and bottom as the other two, and its squares stand at the bottom of it. They start about two rows lower, as a column chart's bars do.
2. **Hours per night uses fractional square sizes** (13.3 px at 1920) so its 9 rows fill the plot height exactly. Integer sizes would leave its top up to 8 px low.
3. **Aligned only in the wide span.** At narrower widths the blocks wrap or stack, so there is no row to align. Those layouts are unchanged.

### Deviation

1. **The spec's starting figures (910, 940, 970) come from your preview, with your data.** I did not measure a "before" on today's demo data. In my Part 5 measures, on demo data dated 8 January, the same row was 265 px tall, set by Hours per night. It is now 250 px at 1920, set by the matrix, with the plots aligned and 24 px under it.

## Part 6 — Correction 1: the whole row fits the matrix block, lower on the page

### Status

Done.

- **Every block of the bottom row has the height of "Score every night"**, from its title to the bottom of its last row of squares.
- **"Hours per night" and "Score per week"** now fit their plot and their two label lines into that height:
  - the plot starts on the line of the matrix's first row of squares, under the month labels;
  - the bottom of the label lines is on the bottom line of the matrix's last row;
  - the plot is shorter by the height of the label lines (56 px), and the squares are sized from it, with the matrix's gap and never larger than its squares.
- **The row sits at the bottom of the panel**, 24 px above its edge.
  - On Last night the panel now reaches the bottom of the page, and the freed space goes between the top row and the bottom row.
  - This applies only to a board with an aligned row, so the other tabs and their panels are unchanged.
- **The page still fits 1920 × 960 without scrolling.**
- **The empty space under the matrix is gone:** the Part 6 rule for it was removed.

### Measures (headless Edge, demo data)

| Window | Language | Blocks, top to bottom (all three) | Plot tops (matrix first row, hours, weeks) | Label lines (value / label baselines, bottom) | Row bottom / panel bottom | Gap between the rows |
| --- | --- | --- | --- | --- | --- | --- |
| 1920 × 960 | English | 730 to 924 | 780, 780, 780 | 887 / 904, bottom 924 = matrix bottom 924 | 924 / 948 (24 px) | 131 px |
| 1920 × 960 | French | 730 to 924 | 780, 780, 780 | 887 / 904, bottom 924 | 924 / 948 (24 px) | 149 px |
| 1440 × 800 | English | 650 to 875 | 724, 724, 724 | 838 / 855, bottom 875 = matrix bottom | 875 / 899 (24 px) | 24 px |
| 1440 × 800 | French | 668 to 893 | 742, 742, 742 | 856 / 873, bottom 893 | 893 / 917 (24 px) | 24 px |
| 1920 × 960, light | English | 730 to 924 | 780, 780, 780 | 887 / 904, bottom 924 | 924 / 948 (24 px) | 131 px |

- **The page:** at 1920 × 960 the panel ends at 948, the page's 12 px above the window's bottom, and nothing scrolls.
- **At 1440 × 800:** the page is taller than the window, as before this part, so the panel follows its content and the two rows keep the standard 24 px between them.
- **Squares:** the matrix's are 18 px at 1920, with a 3 px gap. The plot of the column charts is 88 px:
  - Hours per night: 7.1 px for its 9 rows;
  - Score per week: 15.2 px for its 5 rows.
  - At 1440: 19, 7.9 and 16.6 px.
- **"in progress"** under the current week ends on the matrix's bottom line (924 at 1920).
- **Whole columns:** no column square crosses its plot's edges.
- **Hover:** the box of every chart opens at both sizes and in both languages.
- **Elsewhere:** the phone is unchanged, and no request left the machine.

### Screenshots

- `part-6-c1-bottom-row-1920x960-dark.png`
- `part-6-c1-bottom-row-1920x960-light.png`

### Checks

| Check | Result |
| --- | --- |
| Tests of the touched modules | 1997 of 1997 in 116 files |
| `row-plot.test.tsx` | Updated: the plot of the columns is the matrix's height less the two label lines (88 px for a 144 px matrix); 9 and 5 rows fill it exactly; squares never larger than the matrix's; the panel and the board grow only with an aligned row |
| `lint`, `format:check`, web build | Pass. The API did not change; your preview kept running |
| Live run | Scratch database, API 4100 and web 5174, all removed afterwards |

### What changed

- `ui/studio/tabs/row-plot.ts`: the fitted height leaves out the label lines (`columnFoot`).
- `ui/studio/tabs/SquareColumns.tsx`: it passes the foot.
- `ui/studio/DayMatrix.tsx` and `.module.css`: the foot under the matrix is removed.
- `ui/studio/tabs/StudioBoard.module.css`: a board with an aligned row grows and puts its rows at the top and the bottom.
- `ui/studio/tabs/StudioTabs.module.css`: such a panel reaches the bottom of the page.

### Choice

1. **The freed space is the panel's own.** The panel of Last night reaches the bottom of the page, so its bottom row sits 24 px above the panel's edge, and the space between the two rows grows. On a window too short for the content, the panel follows the content and the gap between the rows is the standard 24 px.

### Finding

1. **The squares of "Hours per night" are small at 1920: 7.1 px.** Nine rows have to fit into 88 px, which is the matrix's 144 px less the two label lines. Score per week, with five rows, keeps 15.2 px squares. If you want larger squares there, a later spec could use fewer rows of hours, for example one square per 1.5 hours, or let the column charts reach a little higher than the matrix.
