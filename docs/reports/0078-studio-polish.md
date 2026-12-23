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
