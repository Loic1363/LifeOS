# Report 0077 — Studio Sleep in tabs

## Status

Done. Every acceptance criterion is met and every check passes.

- **Sleep opens in four tabs**: Last night, Duration, Stages and Schedule, joined to a panel, as in the mockup and with real data. The sidebar stays the main menu; Sleep publishes no sub-pages.
- **Each tab has its value and a small chart** drawn from one chart of its own panel:
  - Last night: the night's stages.
  - Duration: the hours matrix.
  - Stages: the stacked stages.
  - Schedule: bed to wake over 7 nights.
- **Two new goals**, nightly sleep and bedtime, in the Goals panel, section Sleep. They give the target lines, "Missed this week" and the late nights.
- **Nothing scrolls at 1920 × 960** on the four tabs, in English and French, dark and light.
- **Every fact of the former Studio Sleep has a place.** The list-of-facts test names each one and its tab.
- **Narrow tabs hide their words first**, on Sleep and on Drinks. The words stay readable for screen readers.

Things to know before you try it:

- **The database gains two columns.** The migration is `20261223180000_sleep_goals`. Your `lifeos` was not touched; the migration runs there when you apply it as usual.
- **Your own data has no sleep goal yet.** Until you set one in the Goals panel:
  - Duration says "No target" and "Missed this week: No target".
  - Schedule says "No goal" and colours no night as late.
  - No target or goal line is drawn.

  The demo data sets 8 h and 23:30.
- **Last night's small chart is not a true hypnogram.** Garmin's summaries give each stage's total, not its order. The small chart draws the night's grouped stages, each on its own level, as you chose.
- **Drinks changed at 1440 × 800, in its tab row only.** Narrow tabs now hide their words, and the small charts of Weight and Energy show 8 columns instead of 0 to 2. This answers the first open question of report 0076.
- **Nothing is released.** The version is unchanged.

## Checks

All ran on 23 December 2026, the last ones after the last change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4567 tests (4534 before). Contracts: 527 (525). API: 5032 passed, 2 skipped (5029). Updater: 202. Release tool: 23. The first full run had one web failure: the French typography test read a `""` inside a template literal in the new French wording. I rewrote that line, and the web suite then passed in full, twice |
| `npm run test:integration` | Passes: 428 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100 against a scratch database (`127.0.0.1:5433`, `lifeos_test`, demo data). "Outbound variables empty: 14 of 14", "Automatic Garmin sync is off". The build from before this task on 5175, the new build on 5176. Headless Edge. No request to an outside address |

## Acceptance criteria

1. **Four tabs and their panels, real data, 1920 × 960, English and French, sidebar as main menu.** All four tabs measured without scrolling, in both languages and both themes (see "Measures"). The new page test checks that the main menu stays and that no Sleep sub-page is published.
2. **Each small chart matches its panel chart; no cut column, no text overlap at 1920 × 960, 1440 × 800 and 390 px.**
   - Each small chart is built by the same view functions as its panel chart. The Duration matrix uses the very days of "Hours every night".
   - 62 runs of the whole-columns check, on Sleep and Drinks tabs, at three sizes, in both languages, with the hover wave: no partly visible element.
   - In the tabs, no mark goes past its chart, and the value never touches the chart: the smallest gap is 12 px.
   - At 1440 × 800, three matrix legends ran past their column. They now wrap (see "Deviations").
3. **No scale chips beside titles, one grid, whole columns.**
   - Chips beside a title are only an average or a best ("Avg 76 · 30 of 30 n", "Best 87", "Avg 1 h 18 min · 30 n"). There is no "1 square =", "Target … met …" or "since …" beside a title.
   - The four panels use the three columns of Drinks.
   - Day matrices drop their oldest weeks when their column is narrow.
4. **The list-of-facts test passes with every fact placed.** See "Where each fact went".
5. **Screenshots.** Listed below, the Goals panel included.
6. **Drinks unchanged except the hidden words of narrow tabs; Atlas and other pages unchanged; no new dependency.** See "Unchanged pages".
7. **Build, lint, format:check, test and test:integration pass.**

## What each tab shows

| Tab | Value in the tab | Small chart | Top row | Bottom row |
| --- | --- | --- | --- | --- |
| Last night | Time slept, "7 h 48 min" | The night's stages, grouped, one level each (awake, REM, light, deep from the top) | "You slept" in large figures, with chips for bed → wake and "Best in N nights", and the line "Score 83 of 100 · 7 above the 30-night avg"; Night by night, 7 nights, with "Show 30 nights" under it; the four stages of the night, each with its share and its 7-night average | Score every night (day matrix, the score in each square, chips for the average and the best, line "7 nights: avg 81, 7 of 7 scored"); Hours per night (14 nights, target line); Score per week (6 weeks) |
| Duration | Average of 7 nights, "avg 7 nights" | The newest whole weeks of the hours matrix, today outlined | Average of 7 nights in large figures, with chips "Target 8 h · met 0 of 30" and "−57 min a night" (or "No target"); Hours every night (day matrix); average, longest and shortest of 30 nights, with their days | Hours per night (14 nights, spans two columns, target line); Missed this week (time under the target, squares of 1 h) |
| Stages | Deep sleep, "deep last night" | The newest whole nights, split into stages | Deep sleep in large figures, chips "Best in N nights" and "17% of the night"; Stages, last 14 nights (stacked, share of deep under each); REM, Light, Awake | Deep sleep every night (day matrix); Deep sleep per night (14 nights, 1 dot = 10 min, average chip); REM per night (7 nights, average chip) |
| Schedule | Bedtime, "asleep" | Bed to wake of the last 7 nights, late ones in coral | Bedtime in large figures, chip "32 min before your average", line "Up at 06:47"; Bed to wake, last 14 nights (late in coral); average bedtime, average wake time, regularity | Bedtime every night (day matrix); Asleep per night (14 nights, goal line); Late nights per week (6 weeks) |

- **Night by night** is the current Studio chart, unchanged.
- **"Go to a night"** stays in the header. It changes the night told by:
  - the Last night tab and its subtitle;
  - the large figures of Stages and Schedule.

  The tab values always tell last night.
- **The box of each stage figure** on Stages (deep included) gives its longest and shortest night of the 30, with their days. It opens on focus and under the pointer, and screen readers read it.
- **The phone** shows the four tabs with their name and value, like Drinks; no floating bar, no sheet.

## Where each fact went

| Fact of the former Studio Sleep | Now |
| --- | --- |
| The sentence of the night: time slept, bedtime and wake time, score, "best night in N" | Last night: "You slept", its chips and its line |
| The score ring: score, against the 30-night average | The line "Score 83 of 100 · 7 above the 30-night avg" |
| The ring's best of 30 nights, with its day | Chip "Best 87"; the box of that night in "Score every night" says "Best in 30 nights" |
| The strip of 14 nights with their scores, a night without a score, a night not recorded | "Score every night": each square holds its score; "No score" and "Not recorded" in the box of the square |
| The stages of the night with their 7-night average | Last night, the stage figures: share and "Avg … · 7 n" |
| All nights (30 rows) | "Show 30 nights" under Night by night; the address `?view=all-nights` opens it |
| 7 nights: average score, nights scored | The line of "Score every night" |
| 30 nights: average score, nights scored | The chip "Avg 76 · 30 of 30 n" |
| Average sleep, 7 and 30 nights | Duration: the large figure and "Average, 30 nights"; still in the summary of Night by night |
| Stage averages over 7 nights | Last night, the stage figures |
| Stage averages over 30 nights | Stages: the chips of "Deep sleep per night" and "REM per night", and of the Light and Awake figures |
| Deep, REM, Light, Awake pages: each night of the stage | Stages: the box of each column of "Stages, last 14 nights"; deep sleep of any night in "Deep sleep every night"; light and awake of any of 30 nights in the boxes of Night by night |
| Longest and shortest of each stage, with their days | The box of each stage figure on Stages |
| The sentences of the API | Stages sentence: line under Night by night, or the box of its night, by the 0074 rule. Score sentence: always the box of its night in "Score every night" (see "Deviations") |

**In the list-of-facts test:**

- The nine Atlas facts of Sleep now name their tab. Their Studio text changed, for example "Avg 76 · 30 of 30 n" and "Score 80 of 100 · 4 above the 28-night avg".
- The score sentence is read through the boxes of "Score every night".
- A new list, `SLEEP_FACTS_IN_TABS`, holds 22 facts of the former pages, each with its tab.
- Seven more facts are read with the keyboard from their charts: the nights without a score or not recorded, deep sleep and bedtime of any night, the stages of the last nights, the light and awake time of the 30 nights, the hours of a night.

## The sleep goals

| Layer | Change |
| --- | --- |
| Database | Migration `20261223180000_sleep_goals`: `goals.nightly_sleep_minutes` (SMALLINT, 240 to 720, multiple of 15) and `goals.bedtime_minute` (SMALLINT, 0 to 1439), each with a check constraint, in the same row as the other goals |
| Contracts | `nightlySleepMinutes` (integer, 240 to 720, multiple of 15) and `bedtime` (`HH:MM`) in `goalsSchema`, both nullable and null by default; `NIGHTLY_SLEEP_MINUTES_*` and `BEDTIME_DEFAULT` |
| API | Domain `createGoals` checks both; `bedtime` is kept as a minute of the day and given back as `HH:MM`; repository and mapping; demo and preview data set 480 and 23:30 |
| Web | Goals panel, section Sleep, after Gym: "Sleep a night" in hours ("8" suggested; quarters of an hour; "From 4 to 12 hours, in quarters of an hour" under the field, held back before saving), "Asleep by" as a time field ("23:00" suggested). Summary "8 h a night · asleep by 23:30". French: "Sommeil par nuit", "Endormi avant" |
| Tests | Contracts (2 new), API domain (3 new) and controller (the full body and the refused values), repository integration (full round trip), demo data, web panel (3 new) |

A late night is a night asleep after the bedtime goal. Without a bedtime goal, no night is late, and "Late nights per week" shows "No goal".

## Addresses

| Address | Opens |
| --- | --- |
| None | Last night |
| `?view=duration`, `stages`, `schedule` | That tab |
| `?view=all-nights` | Last night, with the 30 nights shown |
| `?view=deep`, `rem`, `light`, `awake` | Stages |
| `?view=7-nights`, `30-nights`, or an unknown value | Last night |

Back and forward work. The arrows, Home and End move between the tabs; Enter or Space opens one.

## Measures

**At 1920 × 960.** The same on the four tabs, in English and French, dark and light:

| Measure | Value |
| --- | --- |
| Scroll | 0 |
| Columns (left – right, px) | 288 – 708, 756 – 1516, 1564 – 1864, the same as Drinks |
| Rows | Last night, Stages, Schedule: three blocks per row on these edges; Duration's bottom row: 288 – 1516 and 1564 – 1864 |
| Title baselines | One per row: y = 252 on the top row on all tabs; bottom row y = 658 (Last night), 600 (Duration), 607 (Stages), 620 (Schedule) |
| Gap between rows; space under the last row | 24 px; 24 px |
| Bottom of the panel | 931 (Last night), 873, 882, 897 px |
| Lines that wrap or run out of their block | None |

**At 1440 × 800.** The pages scroll (Last night 195 px, Stages 116, Schedule 109, Duration 16), as the spec allows there. Nothing overflows its block in either language.

**Small charts and words of the tabs, dark:**

| Page, size | Tab | Words | Chart width | Marks |
| --- | --- | --- | --- | --- |
| Sleep, 1920, EN | Last night / Duration / Stages / Schedule | shown on all | 225 / 165 / 137 / 240 px | 4 / 126 / 60 / 7 |
| Sleep, 1440, EN | Stages | **hidden** | 112 px (17 px in the first live run, when the hook measured the visible words as 0 px wide; fixed) | 48 |
| Sleep, 1440, FR | Phases | **hidden** | 112 px | 48 |
| Drinks, 1440, EN | Alcohol, Energy, Weight | **hidden** | 78 / 102 / 82 px | 40 / 40 / 40 |
| Drinks, 1440, FR | Énergie, Poids | **hidden** | 100 / 81 px | 40 / 40 |
| Drinks, 1920, EN and FR | all five | shown | unchanged | unchanged |

The words of a tab hide while its small chart would get less than 40 px, the new token `tabChartLeast`. They come back only when the chart keeps 40 px beside them, so a tab does not flicker at the limit.

## Unchanged pages

The build from before this task (5175) and the new one (5176) ran side by side on the same data. Every element was compared by position, size, colour, font and text. The old build cannot read the two new goal fields (its goals schema is strict), so its local proxy removed them from its goals answer.

| Compared | Pages | Result |
| --- | --- | --- |
| Drinks, Tabs layout, 5 tabs; dark and light; 1920, 1440, 390; EN and FR | 60 | 40 identical. The 20 at 1440 × 800 differ only in the tab row (y 145 – 192): the hidden words (now 1 px, clipped) and the wider small charts. The panels are identical |
| Drinks, Sidebar layout, 8 sub-pages; dark; 3 sizes; EN and FR | 48 | Identical |
| Studio Today, Body, Activity; dark and light; 1920 and 390 | 12 | Identical; one Today page showed its running clock a minute later, identical on a second load |
| Atlas: Drinks, Sleep, Activity, Heart, Gym, Today, 6 Insights tabs; dark and light; 1920 and 390 | 48 | Identical |
| Classic and Source: Today and Drinks; dark; 1920 and 390; EN and FR | 16 | Identical |
| Style guide, Studio and Charts sections | 2 | Identical |

## Screenshots

In `docs/reports/0077-studio-sleep-tabs/`, English with demo data unless the name says otherwise.

| Screen | Files |
| --- | --- |
| The four tabs at 1920 × 960, dark and light | `last-night`, `duration`, `stages`, `schedule`, each `-1920x960-dark` and `-1920x960-light` |
| Last night in French | `last-night-fr-1920x960-dark` |
| The four tabs at 1440 × 800, dark | `last-night-1440x800-dark`, `duration-1440x800-dark`, `stages-1440x800-dark`, `schedule-1440x800-dark` |
| Phone | `last-night-390-dark`, `last-night-390-light` (default theme) |
| The Goals panel with the two new goals, dark | `goals-panel-1920x960-dark` |
| Also: without sleep goals | `duration-no-sleep-goals-1920x960-dark`, `schedule-no-sleep-goals-1920x960-dark` |
| Also: the Drinks tab row at 1440 × 800 | `drinks-tabs-1440x800-dark` |

## What changed

All paths under `apps/web/src` unless they start with another folder.

| Area | Files |
| --- | --- |
| Contracts | `packages/contracts/src/goals/goals.ts`, `goals.spec.ts`, `index.ts` |
| API | `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261223180000_sleep_goals/migration.sql`, `domain/goals/goals.ts` and its spec, `interface/goals/goals-mapping.ts` and the controller spec, `infrastructure/database/prisma-goals-repository.ts` and its integration spec, demo data (`application/demo/generate-demo-data.ts`, `scripts/preview/demo/preview-demo-data.ts`) and their specs (all under `apps/api/src` or `apps/api/scripts`) |
| Tokens | `style/studio/studio-tabs-tokens.ts` (the coral levels of a night `matrix.sleep` and their numbers `matrix.sleepNumber`, the values of the energy family; sizes `tabChartLeast`, `miniHeight`, `miniWide`, `miniCell`, `miniCellGap`, `miniStack`, `miniStackGap`, `miniStageGap`, `stageColumn`, `stageColumns`, `rangeRow`, `rangeBar`, `rangeName`), `style/studio/studio-tabs-contrast.ts` (the new pairs) |
| Shared tabs | `ui/studio/tabs/StudioTabs.tsx` and `.module.css` (one column per tab, a `Tab` component, hidden words), `use-words-give-way.ts` (new) |
| Charts | New: `ui/studio/tabs/SleepMinis.tsx` (`MiniStages`, `MiniMatrix`, `MiniStacks`, `MiniRanges`), `StageColumns.tsx`, `NightRanges.tsx`, `FigureBox.tsx`, each with its stylesheet. Changed: `KeyFigure.tsx` and `CounterFigure.tsx` (optional box), `SquareColumns.tsx` (`shape="dot"`, `by="night"`), `ui/studio/DayMatrix.tsx` (chips, line, `legendInOneRow`), `chart-marks.ts` and `.module.css` (`sleep-one` to `sleep-four`, `late`, `asleep`), `ui/studio/index.ts` |
| Sleep | New folder `features/areas/studio/sleep/`: `SleepInTabs`, `LastNightTab`, `DurationTab`, `StagesTab`, `ScheduleTab`, `SleepCharts`, `SleepTabChart`, `sleep-tabs`, `night-values`, `last-night-figures`, `duration-figures`, `stage-figures`, `schedule-figures`, `sleep-columns`, `sleep-matrices`, `sleep-tab-summaries`, `use-sleep-tab-data`. `app/style-overrides.ts` uses `SleepInTabs` |
| Removed | `features/areas/studio/StudioSleep.tsx`, `SleepSubPages.tsx`, `sleep-views.ts`, `useSleepAverages`, the helpers of `sleep-figures.ts` only they used, and the Sleep wording only they used (`views`, `sections`, `strip`, `sentences`, `ring`, `facts`, `scores`, `stageChart`, `nightsTo`, `NightFacts`). Their tests went with them (the score ring in `recent-averages.test.ts`, the Sleep sentence in `studio-sentences.test.ts`); the facts they covered are now tested in the tabs. Copies of the tree before the task are in the scratchpad |
| Goals panel | `features/goals/goals-draft.ts`, `goals-summaries.ts`, `GoalsPanel.tsx`, `goals.test.tsx`; `language/messages/{en,fr}/goals.ts` |
| Wording | New `language/messages/{en,fr}/studio-sleep-tabs.ts`; `language/messages/{en,fr}/index.ts`, `language/index.ts` |
| Tests | New: `app/studio-sleep-tabs.test.tsx` (19), `features/areas/studio/sleep/sleep-tabs.test.ts` (24), `ui/studio/tabs/sleep-minis.test.tsx` (9), `ui/studio/tabs/words-give-way.test.tsx` (6). Changed: `app/studio-facts.test.tsx`, `app/studio-style.test.tsx` (Sleep tabs in the note, sentence and French checks), `app/sidebar-drill-down.test.tsx` (a jump to Sleep lands on the main menu) |
| Documents | `docs/decisions/ADR-0049-sleep-in-tabs.md` (verbatim), `docs/specs/0077-studio-sleep-tabs.md` (the spec and the approval, verbatim), `docs/architecture.md` (Studio window rows), `docs/features.md` (Studio, the four tabs, the sleep goals) |

## Deviations

- **The score sentence of the API always goes to the box of its night** in "Score every night". That title already has its one line ("7 nights: avg 81, …"), and a block has at most one line. The stages sentence follows the 0074 rule: a line when short and not about an average, otherwise the box.
- **The levels of the day matrices:**
  - Score: Garmin's bands (under 60, 60 to 79, 80 to 89, 90 and up).
  - Hours: under 6, 6 to 7, 7 to 8, 8 and up.
  - Bedtime: before 23:00, 23:00 to midnight, midnight to 01:00, after 01:00.
  - Deep sleep: relative to its longest night, like the amounts of Drinks.

  The bands of the hours and of the bedtime do not follow your goals, so a matrix keeps its colours when a goal changes.
- **The numbered matrices hold whole hours** ("7" for 7 h 12) and scores. The box gives the exact time.
- **The scales of the columns:**
  - Hours per night: 1 square = 1 hour, the value with one decimal.
  - Deep sleep and REM per night: 1 dot = 10 minutes, the value in minutes.
  - Asleep per night: 1 square = 30 minutes after 22:00, the value as a clock time.
- **"Late nights per week" without a goal is a title with "No goal" under it**, like "Missed this week: No target". An empty chart there counted as a note under a chart, which Studio does not allow.
- **"Missed this week"** counts the recorded nights of the current week, Monday to today, each for what it is under the target.
- **Regularity** is the mean gap of the bedtimes of the 30 nights from their mean. Its chip compares it with the 30 nights before, rounded to the minute: "more regular", "less regular" or "as regular".
- **The French tab "Dernière nuit"** follows the existing French Sleep page, which already says "Dernière nuit".
- **The matrix legends of Sleep may wrap** (`legendInOneRow: false`). At 1920 they fit on one row. At 1440 the left column is too narrow, and three legends ran up to 117 px past it. Drinks keeps its one-row legends.
- **"Asleep by" is a time field**, so the browser offers its own time picker.
- **The sleep goals in the demo data are 8 h and 23:30**, so that the demo shows the lines and the late nights.

## Open questions

- **Bedtime bands.** Do you want the bedtime matrix coloured from your bedtime goal (for example: before it, up to 30 minutes after, up to an hour after, later) instead of fixed hours?
- **The score sentence.** Is its place in the box of its night in "Score every night" right for you, or would you rather have it as the line under that title, in place of the 7-night line?

## Proposals for later specs

- Store Garmin's stage timeline of each night for a true hypnogram. That needs a call per night to Garmin's sleep detail, a table and a migration.
- Offer Garmin's sleep need as the suggested nightly target. The sleep summaries answer holds it (`nextSleepNeed`), but the API does not keep it.
- Make Sleep fit 1440 × 800. Last night scrolls 195 px there.
- The first column of the top row of Last night and Stages has free space under the large figure, as in the mockup. It could hold the score ring of the night, if you miss it.
- `npx tsc --noEmit` in `apps/api` reports a type error in `interface/statistics/statistics-readings.controller.spec.ts` (line 59, a language as a plain string). It was there before this task; the build and the tests are not affected.
