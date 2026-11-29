# Report 0039 — Today: one grouped list replaces the day tiles and the plans card

## Status

Complete. The five acceptance criteria are met, with four deviations to read first (phone rows, one token kept, three sizes instead of two, a label on `Button`).

- **Where to look.** `docs/reports/0039-today-list/` holds 33 images. Start with `busy-default-1920.png` (the whole page) and `busy-default-390-list.png` (the list on a phone). Each of the four states exists in Default and Default Dark, at 1920 and 390 px, as the full page and as the list alone (`-list`).
- **What changed on Today.** The "Today's plans" card and the row of day tiles are gone. Under "This week", the "Day" section is now one sheet with "To do today", "To watch" and "Done". The top sheet and "This week" were not touched.
- **What I need from you.** A yes or no on the phone layout (Deviation 1), and a look at Observation 1: declining an overdue plan makes it leave today, as it did before this task.
- **Your processes and data.**
  - Nothing listened on port 4000 at 12:21, at 12:44 or at the end. Port 4000 was never queried. `.env` was never opened or printed.
  - `lifeos` was not touched. `lifeos_test` on your development server was emptied by `npm run test:integration`, as always.
  - The demo data lived in a scratch PostgreSQL container of mine on 5433, now removed, with my API on 4100 and my web server on 5174, both stopped. No headless browser of mine is left running.

`docs/reports/0039-progress.md` was kept during the work. It is folded into this report and deleted.

## Choices

Each of these could have gone another way.

1. **The run of the day.** When a running plan was done that day and the watch gave a run, the run is written on the plan's line ("10 km · 5:26 /km", "09:30 to 10:24 · plan of 8 km or more") and has no line of its own. Otherwise the run has its own line, which opens Activity.
2. **A goal at its target before the plans settle it** counts as reached and sits under "Done" with "Goal reached".
3. **Past days.** A missed plan of a past day sits under "To do", flagged, with the action the API still allows. The period goal that ended on a past day is shown on that day with its result.
4. **The next plan does not count.** "To do today 2" counts the lines to act on. When the next plan is the only line, the group shows with a count of 0.
5. **Last day of a period.** A watched line then says "Ends today" as a chip and keeps the date in its context ("Ends Sun 29 Nov"). The two say the same thing on that one day.
6. **"Log" buttons** read "Log" and are named "Log weight", "Log drinks" and "Log mood and energy" for a screen reader.
7. **Two more requests on Today.** The list reads `GET /api/plans` (period goals) and `GET /api/gym/overview` (the gym week). Neither is new, and neither blocks the page: if one fails, its lines are absent.
8. **How the four states were made.** All four are the seeded Sunday 29 November 2026.
   - *Busy*: the seed as it is. It already holds an overdue plan.
   - *Done*: the same day after pressing "Done" on "Tidy the room" in the page.
   - *Overdue*: a second seeded database where I deleted today's log, workout, run and learning entries and some of the week's episodes and pages by SQL, and archived "Tidy the room" and "Long run"; "Vacuum" stays overdue.
   - *Quiet*: the same with "Vacuum" archived.
9. **Two helpers renamed.** `tileValueOf` and `tileDetailOf` in `features/plans/occurrence-view.ts` are now `lineValueOf` and `lineContextOf`; their texts are unchanged.

## Deviations

1. **Phone: not always two rows, and not the rows of the plan.**
   - The plan said: mark, name and chip on row one; value, context and actions on row two. At 390 px that does not fit: four plan actions fill a row by themselves.
   - Built instead: row one is the mark, the name, the area as its colour square, and the value at the end. Row two is the context and the actions.
   - When less than 112 px is left beside the actions, the context takes a row of its own above them. That happens for a plan line that has both a context and three or four actions: such a line has three rows on a phone. Every other line has two.
   - The alternative is to cut the context: in the first screenshots it was cut to "B…", which I judged worse. It is one rule to change if you prefer it.
2. **One tile token kept.** `--border-tile-line` (2 px) stays, because `ui/SectionTabs` draws the line of the current tab with it. Everything else of the tiles is removed (listed under "Removed").
3. **Three new sizes, not two.** Besides the widths of the name and area columns, `groupedListAligned` (960 px) is the width of the sheet from which the columns are aligned. See Finding 2.
4. **`Button` takes an optional `label`**, as `LinkButton` already did, for the names of Choice 6. It was not in the plan.
5. **The quiet line cannot appear today.** Drinks and mood are always either asked for or shown, so a day never has zero lines. The component draws "Nothing to do, to watch or done today" for an empty list, and the style guide shows it.
6. **ADR-0030 names none of the removed tokens** (searched for "tile", "1800" and "day row"), so nothing in it needs amending.
7. **The reference of the Default theme** (`apps/web/test/default-theme-reference.json`) is untouched. Its test now lists the 12 names removed with the tiles and checks that the rest is unchanged.
8. **Rule 12.** The progress file was written at 12:31 (phase 1), 12:44 (phases 2 to 4 together) and 12:58 (phase 5). Phases 2 and 3 were not closed one by one.

## Part A — The list

### Structure

One sheet in the style of the top sheet: hairline, 14 px radius, raised surface. Each group has a bar with an icon, its name and its count, tinted with existing tokens: the warning surface ("To do today"), the hover surface ("To watch"), the ok surface ("Done").

Every line has six cells: state mark, name (200 px), area chip (104 px), value with its chip, context, actions at the right. From a sheet of 960 px (a window of about 1240 px on Today) all lines share one grid, so the columns align across the three groups.

### Rules

| Group | What goes in it |
|---|---|
| To do today | Plans of the day that are planned or postponed, overdue first as the API orders them, with Start, Done, Another day, Decline and Postpone. Then "Weight" while none is logged or it is only estimated, "Drinks" while the day has no serving, "Mood and energy" while both are empty. Then the next plan with "All plans". An outing, a workout and learning are never asked for. |
| To watch | Today only. The gym sessions of the week; the running kilometres of the week when a goal above 0 is set; the current period of every active period goal (week or month). |
| Done | Plans done or declined that day; the gym week and the period goals that are reached or settled; then drinks, outing, run, workout, learning, mood and energy. |

Thresholds of "To watch":

- A goal is listed from the first day of its period while its amount is below its target, even at 0.
- At or above its target it leaves the group. The gym week and the period goals move to "Done"; the running week gets no line, since "This week" shows it.
- The running distance is rounded to 0.1 km as in "This week", so the two always agree on "reached".
- "Ends today" (warning) on the last day, "Ends tomorrow" (neutral) the day before, nothing earlier. No pace calculation.
- Lines are ordered by the end of their period.
- A paused plan is not watched.

On another day than today the first group is titled "To do", and there is no "To watch" and no next plan.

### Nothing repeated

| Candidate | Decision | Reason |
|---|---|---|
| Weight value, sleep score, steps, resting heart rate, streak | Out | Key figures |
| Alcohol-free time, next milestone, list of records | Out | Top sheet |
| Alcohol of the week, alcohol energy, weight journey | Out | Key figures and "This week" |
| Running total of the week; a reached running goal | Out | "This week" |
| Running below its goal | Kept as "3.9 km to go" only | Asked by A.4; the total is never written |
| Sleep duration and times, heart range | Out | They leave Today (recorded in `docs/ideas.md`) |
| Weight not logged | Kept as a prompt, without a value | Something to do |
| Drinks of the day, outing, workout, learning, mood, run | Kept | Shown nowhere else |
| Gym week, period goals | Kept | Shown nowhere else |
| A record set that day | A chip on its run | A.7 |

### Records

"Longest run" is a chip on the run's line, or on the plan line that carries the run, when the record is dated that day and is one of that day's runs. Best sleep and longest streak have no line in the list, so they have no chip.

## Part B — Removed

- **Today:** `TodayPlans.tsx`, `day-tiles.ts`, `use-day-row-arrangement.ts`, and their styles in `today.module.css` and `plans.module.css`.
- **UI layer:** `ui/DayTile` and `ui/PlanTile`, used by nothing else.
- **Style guide:** the "Day tiles" page (replaced by "Day list"), the PlanTile group of "Plans", the tile tints of "Colours".
- **Tokens:** `color.tile` (nine tints), `color.home.tile`, the sizes `dayTile`, `dayTileInset`, `dayTileTextMax` and `planTile`, the breakpoint `dayRow` with its media query, and the helpers `tileTintsOf` and `TILE_TINT_SHARE`.

Logging stays reachable from "Log day" and from the lines: "Log" on a prompt and the pen on a logged line open the entry panel at that section.

## Part C — Interface

- **Themes.** Only tokens: no colour, font or size is written in a component. The contrast checks now cover the primary and secondary text on the status surfaces and the home edge on the home tint; both shipped themes pass.
- **Phone.** See Deviation 1. Actions are 40 px high; the area keeps only its colour square, with its name for a screen reader.
- **Style guide.** The page "Day list" shows a busy day, a quiet day, an empty list, every area chip and the four status chips. `style-guide-compare-1920.png` shows it in both themes side by side.

### Found in the live run

Unit tests passed while all four of these were wrong; the browser showed them.

1. **Columns did not align across lines.** Each line was its own grid, so the width of its actions moved its columns. Now the sheet is one grid and groups and lines use `subgrid`.
2. **In the style guide comparison the columns collapsed** to one letter per row: the layout followed the width of the window, and each pane is 700 px in a 1920 px window. The sheet now measures its own width.
3. **On a phone a context beside four actions was cut to "B…".** See Deviation 1.
4. **An empty context took a blank row** above the actions on a phone. It is no longer drawn.

### Measured in the browser

Headless Microsoft Edge 158, on the scratch data.

| Check | Result |
|---|---|
| One x position per column across all lines | Yes at 1920, 1600, 1366 and 1280 px |
| Folded layout | At 1100 and 390 px |
| Horizontal overflow | None at any of the six widths |
| Phone actions | 40 px high; the pen and the arrow 40 × 40 px |
| "Log weight", "Log drinks", "Log mood and energy" | The panel opens with the focus in Body, Drinks, "How do you feel?" |
| Decline, then Undo, on "Weekly reading" | "To watch" to "Done" with the declined mark, and back |
| "Done" on "Tidy the room" | "To do today 2" to "Done 9" |
| Postpone and Another day | The date field appears in the line, with the days the API allows |
| "Open Gym", "Open Activity", "All plans" | `/areas/gym`, `/areas/activity`, `/plans` |
| Previous day (Sat 28 Nov) | "To do 1", "Done 2"; no "To watch" |
| Console errors | None |

## Screenshots

In `docs/reports/0039-today-list/`. Replace `<theme>` by `default` or `default-dark`, and `<width>` by `1920` or `390`.

| State | Full page | List alone |
|---|---|---|
| Busy day | `busy-<theme>-<width>.png` | `busy-<theme>-<width>-list.png` |
| After marking a plan done | `done-<theme>-<width>.png` | `done-<theme>-<width>-list.png` |
| A day with an overdue plan | `overdue-<theme>-<width>.png` | `overdue-<theme>-<width>-list.png` |
| Quiet day | `quiet-<theme>-<width>.png` | `quiet-<theme>-<width>-list.png` |
| Style guide, both themes | `style-guide-compare-1920.png` | |

## Acceptance criteria

1. **Card and tiles gone; top and "This week" unchanged.** Their code was not edited. Their existing tests pass, apart from two assertions that read a tile and now read the key figure or the list.
2. **Rules of Part A with tests.** `day-list.test.ts` has 44 tests, one or more per rule: each prompt and its condition, overdue first, a goal moving at its target, the two end-of-period chips, the running exception, the merged run, the record chip, hidden groups. Three of them, and two page tests, check the absence of duplicates with the top.
3. **Every plan action and every edit works from the list.** `day-list-page.test.tsx` (25 tests) covers Done and Undo, Another day, Decline, Postpone, Start, a period goal, the three "Log" buttons and the four pens; the browser walk above did the same on real data.
4. **Both themes, the phone and the style guide.** See "Screenshots".
5. **The five commands pass.** See "Checks".

## Checks

Run from the repository root on Sunday 29 November 2026, after the last change.

| Command | When | Result |
|---|---|---|
| `npm run build` | 12:58 | passes |
| `npm run lint` | 12:58 to 12:59 | passes, no error and no warning |
| `npm run format:check` | 12:59 | passes |
| `npm run test` | 12:59 to 13:00 | passes: contracts 26 files / 391 tests, api 248 / 3841 and 2 skipped, web 154 / 3057, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 13:00 to 13:01 | passes: 31 files / 359 tests |

- The web workspace went from 152 files / 3034 tests to 154 / 3057. Six test files are new (115 tests); four were removed with what they tested (`today-plans`, `day-tiles-layout`, `DayTile`, `PlanTile`); the tile tests of `day-view` and `garmin-today` became tests of the same texts in `day-log-texts`.
- The two skipped API tests are the ones that cannot run on Windows (Report 0032).
- The test of `ThemeChoiceProvider` that failed once in Report 0038 passed on the first run.

## Observations

1. **Declining an overdue plan removes it from today.** The API shows a declined occurrence on its own planned date, and for an overdue plan that date can be in the future ("Vacuum": 11 December). So the line does not move to "Done" with "Undo": it leaves the page. The removed plans card behaved the same. A plan due today, or a period goal, does move to "Done" with "Undo", as answer 3 asks. I restored the plan through my API after seeing it.
2. **Marking a plan done opens the reward chest** (5 coins), as before this task.
3. **`docs/specs/` and `docs/reports/` hold no file numbered 0037.** I did not touch the version or `CHANGELOG.md`.
4. **The gym week always has a target.** The API answers 3 sessions when no goal is set, so "Gym this week" is always watched or done.

## Proposals for later specs

- Plan actions on a phone as "Done" and a "More" menu, so that every line keeps two rows.
- The date left out of a watched line on the day its chip already says "Ends today".
- A thin progress track on watched lines, as direction 7 drew.
- A declined overdue plan shown under "Done" on the day it was declined, with "Undo" (an API rule).
- The two lines recorded in `docs/ideas.md` at your request: optional lines for sleep times and heart range; a route that measures the Goals panel targets.

## Files

**New**
- `docs/specs/0039-today-list.md` (the spec and the approval, verbatim), this report, `docs/reports/0039-today-list/` (33 images).
- `apps/web/src/ui/GroupedList/` (`GroupedList.tsx`, its stylesheet, `use-element-width.ts`, tests), `ui/AreaChip/`, `ui/StatusChip/`.
- `apps/web/src/features/today/`: `day-list.ts`, `day-list-model.ts`, `day-list-plans.ts`, `day-list-goals.ts`, `day-list-log.ts`, `day-log-texts.ts`, `DayList.tsx`, and the tests `day-list.test.ts`, `day-list-page.test.tsx`, `day-log-texts.test.ts`.
- `apps/web/src/features/style-guide/DayListSection.tsx`.

**Changed**
- `features/today/TodayPage.tsx`, `today.module.css`; `features/plans/occurrence-view.ts`, `plans.module.css`.
- `features/style-guide/guide-sections.tsx`, `PlansSection.tsx`, `ColorSection.tsx`.
- `ui/index.ts`, `ui/Button/Button.tsx`.
- `style/tokens/scale.ts`, `style/tokens/theme.ts`, `style/themes/default.ts`, `style/themes/default-dark.ts`, `style/color/derive.ts`, `style/theme-contrast.ts`, `style/index.ts`.
- Tests: `test/render-today.tsx`, `test/theme-pickup.test.tsx`, `test/themes/test-contrast.ts`, `style/tokens.test.ts`, `style/themes.test.ts`, `app/routes.test.tsx`, `app/style-guide-themes.test.tsx`, `ui/Button/Button.test.tsx`, `features/today/TodayPage.test.tsx`, `day-view.test.ts`, `garmin-today.test.ts`, `day-agenda.test.tsx`, `alcohol-free.test.tsx`, `features/daily-entry/EntryPanel.test.tsx`, `last-drink.test.tsx`, `features/gym/gym-entry.test.tsx`, `features/learning/learning-entry.test.tsx`, `features/plans/plan-view.test.ts`, `features/settings/fresh-start-details.test.tsx`.
- Documents: `docs/architecture.md`, `docs/design/visual-reference.md`, `docs/design/themes.md`, `docs/ideas.md`.

**Deleted**
- `features/today/TodayPlans.tsx`, `today-plans.test.tsx`, `day-tiles.ts`, `day-tiles-layout.test.ts`, `use-day-row-arrangement.ts`.
- `ui/DayTile/`, `ui/PlanTile/`, `features/style-guide/DayTileSection.tsx`.
- `docs/reports/0039-progress.md`.

## Follow-ups

Applied on Sunday 29 November 2026, after the report above was accepted. The four follow-ups are done and the five commands pass.

- **Where to look.** `declined-default-390-list.png` (a declined overdue plan on a phone, every line on two rows), `busy-default-1920-list.png` (the progress track and the shorter context) and `menu-default-390.png` (the "More" menu open).
- **What I need from you.** Nothing blocks. Two things to know before you run it: the database gains a column (Deviation 1), and a decline made before this version stays on its own date (Deviation 2).
- **What the report above no longer says truly.** Its Deviation 1 (three rows on a phone) and its Observation 1 (a declined overdue plan leaves today) are both resolved here. Its images were all taken again; the folder now holds 43.
- **Your processes and data.** Nothing listened on port 4000 at 13:06, 13:16 and 13:24; it was never queried; `.env` was never opened. `lifeos` was not touched. `lifeos_test` was migrated and emptied by `npm run test:integration`. My scratch container, API and web server are stopped and removed.

The progress file was kept during the follow-ups, is folded into this section and is deleted.

### 1. A declined occurrence stays on the day it was declined

- **Rule.** The plans of a day now show a declined occurrence on the day the decline was made, whatever its own date. An overdue plan declined today sits under "Done" with its cross and "Undo"; "Undo" puts it back among what is overdue.
- **Calendar.** Unchanged: the occurrence stays on its own date. Checked on the scratch data: "Vacuum", declined on 29 November, is in the plans of 29 November and in the calendar on 11 December.
- **How.** The day of a decline was not stored anywhere, so the table `plan_occurrence` gains a nullable date column, `declined_on`, in a new migration. A decline records the day; marking the occurrence done or not done, or undoing it, clears it.
- **Contract.** A plan occurrence carries a new field, `declinedOn`. `shownOn` keeps its meaning (the calendar date).

### 2. Phone: "Done" and a "More" menu

- A plan line with more than two actions shows one of them and a "More" button (three dots) that opens a menu with the others: Another day, Decline, Postpone, Start. Desktop keeps every action visible.
- The action kept visible is "Done" on an open plan and "Undo" on a settled one.
- A line with one or two actions keeps them as they are ("Decline" and "Undo" on a done plan).
- The menu is a `menu` with `menuitem` entries, named after the plan ("More actions for Vacuum"). Its button announces the menu and whether it is open. Arrow keys, Home and End move; Escape, Tab and a press outside close it; the focus returns to the button. Its rows are 40 px high on a phone.
- Measured at 390 px on the scratch data: every line has two rows.

### 3. No date beside "Ends today" or "Ends tomorrow"

On those two days the context of a watched line gives the progress alone ("2 of 3 sessions"); the running line, which has no progress to write, has no context. On other days the context is unchanged ("2 of 3 sessions · ends Sun 22 Nov").

### 4. A progress track on watched lines

A thin track after the value, before the chip: 4 px high, 112 px wide when the columns are aligned and 56 px when the line is folded. It is the existing `ProgressTrack` with its existing colours and two existing sizes; no token was added.

### Choices

1. **Every decline follows the rule**, not only that of an overdue plan: an occurrence of a past date that is declined today is also shown on today, and no longer on its own day in the plans of that day.
2. **"More" starts at three actions.** With "Undo" first, then "Done", then the first action as the one kept visible.
3. **Start is in the menu**, as you listed it, also when it is the action one would press first on a gym plan.
4. **The running line has a track too.** It shows the same share as the "Running this week" bar of "This week", which the rule against repeats would exclude; you asked for a track on watched lines, so I kept it. Its text for a screen reader is what is missing, not the total. It is one line to remove.
5. **The menu opens under its button, right edges aligned.** In the first screenshot it touched the edge of the screen.

### Deviations

1. **A database migration**, `20261129130000_plan_declined_on`: one nullable column and one check (a declined day only on a declined occurrence). Your development database `lifeos` gets it at the next `npm run db:migrate`; production gets it with the update, behind its usual backup. ADR-0035 lists what an occurrence row holds and does not name this column; I did not edit it.
2. **Declines made before this version have no day.** They stay on their own date, as before.
3. **While a day is being chosen** ("Another day" or "Postpone") on a phone, the date field takes a row of its own, so that line has three rows until the choice is made or cancelled.
4. **Menu rows are 40 px on every narrow layout**, not only in this list: the rule sits in the shared context menu. The Files page on a phone uses sheets, so nothing else changes today.
5. **Track width.** Direction 7 drew 96 px; I used the existing 112 px and 56 px sizes instead of adding a token.

### Found in the live run

- The "More" menu touched the right edge of the screen (Choice 5).
- A declined line offers Done, Another day and Undo; on a phone the first version kept "Done" visible and hid "Undo" in the menu. "Undo" is now the visible one (Choice 2).

### Tests

| Follow-up | Where |
|---|---|
| 1, domain | `occurrence-actions.spec.ts` (the day recorded, forgotten on done, not done and undo, absent on an older row); `plan-records.spec.ts` (shown on the declined day for a later and for an earlier date, an older decline on its own date, done and missed unchanged) |
| 1, calendar | `calendars/plan-occurrences.spec.ts` (stays on its own date) |
| 1, controller | `plans.controller.spec.ts` (an overdue plan declined: in the plans of that day with Undo, not on its own date, in the calendar on its own date, still there the next day; Undo puts it back overdue; a plan declined on its own day) |
| 1, database | `prisma-plan-repository.integration.spec.ts` (stored and read back, cleared, refused on another state) |
| 1, contract | `plans.spec.ts` of the contracts |
| 1, list | `day-list.test.ts` and `day-list-page.test.tsx` (decline an overdue plan in the page, then undo) |
| 2 | `MoreMenu.test.tsx`, `occurrence-actions.test.tsx`, and five page tests of the menu: four on a narrow viewport, one checking that a wide screen keeps every action visible |
| 3 and 4 | `day-list.test.ts`, `day-list-page.test.tsx`, `GroupedList.test.tsx` |

### Screenshots

In `docs/reports/0039-today-list/`, 43 images. Each state exists as `<state>-<theme>-<width>.png` (full page) and `<state>-<theme>-<width>-list.png` (the list alone), with `default` or `default-dark` and `1920` or `390`.

| State | What it shows |
|---|---|
| `busy` | The seeded Sunday: the track and "Ends today" on the gym week; on a phone "Done" and "More" |
| `declined` | The same day after declining the overdue "Vacuum" in the page: under "Done" with its cross and "Undo" |
| `done`, `overdue`, `quiet` | The three other states of the report above, taken again |
| `menu-<theme>-390.png` | The "More" menu open on a phone |
| `style-guide-compare-1920.png` | The style guide page in both themes |

### Checks

Run from the repository root after the last change.

| Command | When | Result |
|---|---|---|
| `npm run build` | 13:28 | passes |
| `npm run lint` | 13:28 to 13:29 | passes, no error and no warning |
| `npm run format:check` | 13:29 | passes |
| `npm run test` | 13:29 to 13:30 | passes: contracts 26 files / 392 tests, api 248 / 3852 and 2 skipped, web 156 / 3087, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 13:30 to 13:31 | passes: 31 files / 361 tests |

- Against the report above: contracts +1, api +11, web +30 in two more files, integration +2.
- A first run of the five commands at 13:24 to 13:27 failed in the contracts tests only: four tests built an occurrence without the new field. I corrected the sample, added the contract test, and ran all five again; the table is that second run.
- The test of `ThemeChoiceProvider` named in Report 0038 failed once more, in a full web run at 13:15, then passed three times alone and in both full runs of the checks. It is not touched by this task and still deserves its own look.

### Files

- **New:** `apps/api/prisma/migrations/20261129130000_plan_declined_on/migration.sql`; `apps/web/src/ui/MoreMenu/` (component and tests); `apps/web/src/features/plans/occurrence-actions.test.tsx`; ten more images.
- **API:** `prisma/schema.prisma`; `domain/plans/occurrence.ts`, `occurrence-actions.ts`, `occurrence-verdict.ts`, `plan-day.ts`, `plan-settlement.ts`, `plan-timeline.ts`; `infrastructure/database/prisma-plan-repository.ts`; `interface/plans/plans-response.ts`; `test/plan-samples.ts`; the five spec files of the table.
- **Contracts:** `plans/plans.ts`, `plans/plans.spec.ts`.
- **Web:** `features/plans/OccurrenceActions.tsx`, `plan-samples.ts`; `features/today/DayList.tsx`, `day-list-goals.ts`, `day-list-model.ts` and their tests; `features/style-guide/DayListSection.tsx`; `ui/GroupedList/` (component, stylesheet, tests); `ui/ContextMenu/ContextMenu.module.css`; `ui/index.ts`; `test/fake-plans-api.ts`.
- **Documents:** `docs/specs/0039-today-list.md` (the follow-ups, verbatim), `docs/architecture.md`, `docs/design/visual-reference.md`, this report.
