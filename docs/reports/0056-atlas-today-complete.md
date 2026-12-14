# Report 0056 — Atlas style, part 2: weekly targets, day list, Logged today, Atlas as default

## Status

Done. Every acceptance criterion is met and every check passes. `lifeos` and `lifeos_preview` were not touched. No git or gh command was run.

The task was interrupted by a usage limit after phase 7 and resumed on 14 December 2026. The progress file was up to date: no file in the tree was newer than it, and the screenshot folder did not exist yet. Nothing was left running: no listener on 4000, 5173, 4100 or 5174, no node or Edge process. Docker Desktop was stopped. Both type checks gave 0 errors and the Atlas tests passed before any new work. Phase 8 (live run, full checks, this report) was then done in one go.

Please read one thing first. The live run found that the weekly targets cut their names in two places: at 1280 px, where five targets shared one row of 1000 px, and on a phone, in two columns. I fixed it with one rule: a target never gets less than 216 px of its row. Because of that rule, the phone shows one column, not the two columns of the approved plan. See Deviation 1.

## Checks

All of these ran on 14 December 2026, after the last change to the code.

| Check | Result |
| --- | --- |
| `npm run build` | Passes. It ran twice, before and after the targets fix. Nothing was listening on 4000 or 5173 either time, so it ran in the tree |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Passes. Contracts: 28 files, 451 tests. API: 273 files, 4406 passed and 2 skipped. Web: 189 files, 3594 tests. Updater: 12 files, 202 tests. Release tool: 1 file, 23 tests |
| `npm run test:integration` | Passes: 37 files, 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Type check | `tsc --noEmit` of `apps/web` and `apps/api`: 0 errors |
| Live run | Done with the preview demo data in `lifeos_test`, the API on 4100 and Vite on 5174. See "Screenshots" and "Live walk-through" |

The 2 skipped API tests are Files tests. They only run on a POSIX system or on a case-sensitive drive, and they were skipped before this task too.

## Acceptance criteria

1. **The weekly targets, the Atlas day list, Logged today and the aligned records match the reference in arrangement and hierarchy.** They were checked on the preview demo data at 1920, 1440, 1280 and 390 px in the default theme, and at 1920 and 390 px in dark. The screenshots and measures are in "Screenshots". The main column holds the hero, the key figures, the weekly targets and then the day list. The rail holds Logged today and then Records. "This week" and "On the road" do not appear at any width.
2. **"Character level" is shown wherever the milestones level appears.** That is the title of the Character page and its level-up rows, the scope approved in plan point 3. The live page shows "Character level 12" as its title, and level-up rows such as "Character level 12, and stage 4" and "Character level 11". Atlas's score keeps "Level 7". Every Classic and Source test passes.
3. **Atlas is the default after the migration and when the style is missing, and switching style still works.** The migration `20261213120000_atlas_default_style` is tested on `lifeos_test`: an installation on Classic or on Source moves to Atlas, a row written later without a style gets Atlas, and the style can be changed afterwards. The web fallback and the registry order (Atlas, Classic, Source) are tested in `style/interface-styles.test.ts` and `app/first-appearance.test.ts`. In the live run, settings read `atlas` after the migration. A switch to Classic showed This week and stored `classic` as the first-paint copy, and a switch back gave Atlas.
4. **No outside service was reached during the task.** See "Data safety and outside services".
5. **Build, lint, format:check, test and test:integration pass.** See "Checks".

## What was built

### Weekly targets (Part A)

- **API.** The new route `GET /api/weeks/:isoWeek/targets?through=` (plan point 1) is built from these modules:
  - `domain/goals/weekly-targets` counts the targets with the score's rules. It counts from Monday to the day shown.
  - Each video counts as its minutes over 40, rounded down to whole episodes, as Today counts them.
  - A target without a goal takes the score's default (plan point 4): 3 sessions, 5 episodes, 100 pages, 5 alcohol-free days, 7 drinks.
  - `application/goals/get-weekly-targets` loads the data. `interface/goals/weekly-targets-response` maps it, the route lives in `week.controller`, and the contract is `packages/contracts/src/week/weekly-targets.ts`.
- **Web.** The section is drawn by `AtlasWeeklyTargets`, and the view functions live in `atlas-targets`.
  - The header reads "Weekly targets", then "ends Sun 20 Dec", then "Edit goals", which opens the goals panel.
  - Each target is one `RingGauge` at its new `sm` size, in its area colour, with the share inside the ring.
  - Beside the ring come the name, "value / target unit" and what is left: "2 sessions to go", or "Reached".
  - The alcohol-free days show "0 of 7 drinks max" as their last line.
  - The order is Gym, English episodes, Reading, Alcohol-free days, then Running when its goal is above 0.
  - The data comes from `useWeeklyTargets`, which reloads with the score. It follows the day being viewed (plan point 5).
- **Columns.** All the targets share one row while each keeps 216 px, as at 1920. Otherwise they fold to 3 + 2, as at 1440 and 1280. A phone shows one column.

### Atlas day list (Part B)

- **Model.** `AtlasDayList` and `atlas-day-list` regroup the day list model of Classic. Only the presentation changes.
- **Header.** It gives the weekday and the counts ("Monday 2 to do, 6 to watch, 3 closed"), then "All routines".
- **Groups.** "To do", "To watch" and "Closed". Closed holds the done and the declined lines, and a declined name is struck through.
- **Lines left out.** Lines that Atlas shows elsewhere are not repeated (plan point 2):
  - the logged lines and their "Not logged" prompts, which Logged today shows;
  - the gym and running week lines, which the rings show.

  The weight prompt, outings, runs and every routine stay.
- **Line anatomy.** Each line has the mark, the name (240 px), the area square and label (120 px), the value then the context with its chip and progress track, and the actions. All of these sit on one subgrid shared by the whole list.
- **Layout by width.** The list measures its own width:
  - from 960 px, each line is one row (`aligned`);
  - from 560 px, the detail goes under the name (`stacked`);
  - below that, each line takes two rows (`folded`).
- **Actions.** `OccurrenceActions` has a new layout, `lead`:
  - Undo alone when the line offers it;
  - otherwise Done as the primary button, then Postpone;
  - every other action under More.

  The folded layout keeps the existing `compact` actions.
- **Postponed lines.** A line postponed into today ("Water the plants", postponed from Sun 13 Dec) offers Undo first, and Done sits under More, as the plan proposed.

### Logged today (Part C)

- **Block.** `AtlasLoggedToday` and `atlas-logged` sit first in the rail. The header reads "Logged today", or "Logged on Wed 2 Dec" for another day, then "Edit". Edit opens the entry panel on the day shown.
- **Rows.**
  - Drinks: "No alcohol", then "Water 1.25 L · coffee 2 cups".
  - Workout: "Legs and core", then "07:15 · 9 sets · 21 min".
  - Learning: "1 episode in English", then "18 pages · 1 video".
  - Mood and Energy: a five-step `SegmentedMeter` at its new `sm` size, then "n / 5".
- **Empty states.** A row without data shows a quiet "Not logged" with "Log". A day with nothing logged shows one compact line, "Nothing logged yet", with "Log".

### Records alignment (Part D)

`HighlightList` has a new layout, `columns`, which `AtlasRail` uses. The name sits on the left, and the value then the date sit in right-aligned columns. In the live run, every value ends on one right edge and every date on another, at every width (see "Screenshots").

### Character level wording (Part E)

`features/milestones/character-view` provides `CHARACTER_LEVEL`. With it, `levelTitle` and `levelUpRow` say "Character level", as ADR-0039 asks. The progress line under the bar keeps "1,494 XP to level 13", which is outside the approved scope (see "Proposals for later specs").

### Atlas as the default (Part F)

- **Database.** The migration `20261213120000_atlas_default_style` changes the default of `app_settings.style_id` to `atlas`. It also sets the stored style to `atlas` once, whatever it was.
- **API and contracts.** The default style is `atlas` in the API's `domain/settings/settings.ts` and in the contracts' `settings.ts`.
- **Web registry.** `style/interface-style-registry.ts` sets `DEFAULT_STYLE_ID = "atlas"`. Atlas is sorted first and is the fallback for an unknown or missing id, so the order is Atlas, Classic, Source.
- **Reference style.** `CLASSIC_STYLE_ID` names the reference style. It is the default of the `InterfaceStyleProvider` context and of the test harnesses, so the Classic tests keep rendering Classic.
- **First paint.** The local copy (`lifeos.first-style`) is unchanged, and it followed both switches in the live run.

### Frame and structure

- **Frame props.** The Today frame now takes `{ hero, week, day }` (`today-frame.ts`).
- **Classic.** `DaySection.tsx` holds Classic's Day section, moved out of `TodayPage` unchanged. `ClassicTodayFrame` renders the hero, `WeekRecap` and `DaySection`, as before. `DayList.tsx` now exports `markOf`, `actionOf` and `DayLineProps`, and its output is unchanged.
- **Atlas.** `AtlasTodayFrame` renders the hero, then the weekly targets, then the day list. `AtlasRail` takes the day for Logged today.

### Tokens

| Token | Value | Use |
| --- | --- | --- |
| `chartMetricsPx.ringDiameterSm` | 56 | The small ring |
| `chartMetricsPx.ringStrokeSm` | 6 | The small ring |
| `sizesPx.atlasListName` | 240 | Day list name column |
| `sizesPx.atlasListArea` | 120 | Day list area column |
| `sizesPx.atlasListCompact` | 560 | Day list: stacked from this width |
| `sizesPx.atlasLoggedMeter` | 96 | Mood and Energy meters |
| `sizesPx.atlasTargetShare` | 216 | Least width of one weekly target. Added in the live run |

### Documentation

- `docs/architecture.md`: Themes, Styles, The Atlas Today (Frame, Weekly targets, Day list, Logged today, Rail, UI) and Milestones.
- `docs/features.md`: the targets route.
- `docs/design/visual-reference.md`: "Today, Atlas style".
- `docs/ideas.md`: "Atlas" lists what Classic's This week shows and Atlas does not yet (plan point 6): the weight journey, the running total and runs without a goal, the week's alcohol energy, and the 12-week running chart.

## Screenshots

All screenshots are in `docs/reports/0056-atlas-today-complete/`. They show the preview demo data on Monday 14 December 2026, with the fictional profile name "Alex".

| File | Frame | Targets | Day list | Records shown |
| --- | --- | --- | --- | --- |
| `atlas-1920-default.png`, `atlas-1920-dark.png` | Main column 1167 px, rail 417 px beside it | 5 in one row | `aligned` | 5 |
| `atlas-1440-default.png` | Main column 703 px, rail beside it | 3 + 2 | `stacked` | 5 |
| `atlas-1280-default.png` | One column of 1000 px: hero, rail, then the rest | 3 + 2 | `aligned` | 2 |
| `atlas-390-default.png`, `atlas-390-dark.png` | One column of 358 px | 1 per row | `folded` | 2 |
| `character-1920-default.png` | Character page, "Character level 12" | — | — | — |

These measures were taken in the browser at every width and in both themes:

- **Overflow.** No horizontal scroll. No target text and no day list name is cut.
- **Day list columns.** Each column of the day list has a single left edge across all 12 lines:
  - at 1920: name 296, area 552, detail 688, actions 1263;
  - at 1440 (stacked): name and detail 288, area 655, actions 791;
  - at 1280: name 288, area 544, detail 680, actions 1088.
- **Records.** Every value ends on one right edge and every date on another: 1813 and 1888 at 1920, 1341 and 1416 at 1440, 1192 and 1256 at 1280, 310 and 374 at 390.

The pages were captured with the window set to the full page height, and the layout of each component was checked to be the same before and after that resize. A first attempt used the browser's "capture beyond the viewport" mode. Once, at 1280, that mode caught a short-lived narrow layout that the page never settles in, so its images were discarded.

## Live walk-through

These steps ran in the default theme at 1920 px:

1. "Edit goals" opened the "Goals" panel, and Escape closed it.
2. "Edit" in Logged today opened the "Log day" panel.
3. Done on "Evening run" moved it to Closed. The counts became "1 to do, 6 to watch, 4 closed" and the line offered "Undo for Evening run". Undo put it back in To do, with the counts as before.
4. The Character page showed "Character level 12" in its title and in its level-up rows.
5. The style switched to Classic (This week and Day, first-paint copy `classic`) and back to Atlas (Logged today, Records, Weekly targets, Monday; first-paint copy `atlas`).

The stored settings were left at the default theme and Atlas.

## Tests added or changed

Counts are per file, from a run of that file.

| File | Tests | What it covers |
| --- | --- | --- |
| `apps/api/src/domain/goals/weekly-targets.spec.ts` | 11 | The week and its order, the defaults, gym, English episodes (a video as its minutes over 40), pages, alcohol-free days and drinks, running only with a goal |
| `apps/api/src/interface/goals/week-targets.controller.spec.ts` | 7 | The week in progress, `through`, a complete week, a week after today and a malformed week refused |
| `apps/api/src/infrastructure/database/atlas-default-style-migration.integration.spec.ts` | 4 | Classic and Source move to Atlas, a later row gets Atlas, the style stays changeable (`lifeos_test`) |
| `apps/api/src/domain/settings/settings.spec.ts` | 10 | +1: the Atlas default |
| `packages/contracts/src/week/weekly-targets.spec.ts` | 7 | The schema, and the five targets in the order they are shown |
| `packages/contracts/src/settings/settings.spec.ts` | 24 | The Atlas default |
| `apps/web/src/features/today/atlas/atlas-targets.test.ts` | 13 | The view, "Reached", the drinks line, and the columns with the 216 px share (+2 and the phone case in the live run) |
| `apps/web/src/features/today/atlas/atlas-day-list.test.ts` | 10 | Regrouping, the lines left out, the counts, the layouts by width |
| `apps/web/src/features/today/atlas/atlas-logged.test.ts` | 7 | Rows, "Not logged", the empty day, the title by day, the videos of the day |
| `apps/web/src/features/today/atlas/atlas-today.test.tsx` | 17 | Rewritten for the whole page: regions and order, targets, Edit goals, Logged today and Edit, the lines left out, routines (Done primary, Closed, Undo, declined struck through), widths 1000, 703 and 358 |
| `apps/web/src/features/plans/occurrence-actions.test.tsx` | 23 | The `lead` layout |
| `apps/web/src/ui/atlas-parts.test.tsx` | 9 | `RingGauge` and `SegmentedMeter` at `sm` |
| `apps/web/src/ui/cards.test.tsx` | 38 | +2: `HighlightList` at `columns` |
| `apps/web/src/style/interface-styles.test.ts` | 6 | Atlas as the fallback, the order Atlas, Classic, Source |
| `apps/web/src/features/milestones/character-view.test.ts` | 12 | "Character level" |

Some existing tests were updated because the default changed: the API's `settings.controller.spec.ts`, `demo-data-seeding.spec.ts`, `prisma-settings-repository.integration.spec.ts`, `contracts-agreement.spec.ts` and `response-precision.spec.ts` (the new route), and the web's `first-appearance.test.ts`, `style-overrides.test.ts`, `StyleChoiceProvider.test.tsx`, `settings-and-profile.test.tsx`, `CharacterPage.test.tsx` and `routes.test.tsx`. `interface-style-migration.integration.spec.ts` now names "classic" literally, because the earlier migration it tests set Classic. The test harnesses render Classic through `CLASSIC_STYLE_ID`, so the Classic page tests still run against Classic.

## Deviations

1. **Weekly target columns.** The approved plan put every target in one row from a 1000 px main column, and used two columns on a phone. On demo data, both cut text:
   - at 1280 px, five targets in 1000 px left 200 px each, which cut "English episodes" and "Alcohol-free days";
   - on a phone, two columns left 179 px each, which cut three names and two "to go" lines.

   The new token `atlasTargetShare` (216 px) bounds the columns: one row only while each target keeps 216 px, then 3 (or 2 by 2 for four targets), then fewer. This changes two layouts: 1280 px now shows 3 + 2, like 1440, and a phone shows one target per row. 1920 is unchanged, with five in a row. The page is 176 px taller on a phone (3437 px against 3261 px).

## Data safety and outside services

- **`lifeos`.** No command was aimed at it. Every command that wrote to a database printed its target first, and each target was `127.0.0.1:5432 lifeos_test`: the demo data loader, the API launcher and the integration set-up. Both scratch launchers refuse any other database.
- **`lifeos_preview`.** Not touched.
- **`.env`.** It was never opened or printed. The launchers loaded it only through the project's `loadRootEnvironmentFile`, to get the database address, and printed only the host and the database name.
- **Port 4000.** Never queried. Ports were checked only through the system's list of listeners.
- **Test API settings (rule 14).**
  - The API ran from `apps/api/dist`, with the environment built by the preview's own `apiEnvironment`: every outbound variable empty, Garmin sync interval 0, and outbound HTTP through the closed proxy `127.0.0.1:9`.
  - I also emptied `YOUTUBE_API_KEY`, which the preview keeps, and let only loopback addresses bypass the proxy.
  - The backups, updates and Files cache folders pointed into the scratch folder.
- **What the API log shows.** "Outbound variables empty: 12 of 12", "Automatic Garmin sync is off", "YOUTUBE_API_KEY is not set" and "Releases: not-configured". It has no error, no warning and no proxy failure, which means nothing even tried to go out.
- **Vite.** It only proxied to 4100.
- **Test suites.** The unit tests replace every outbound port with fakes (`test/start-test-api.ts`), and the new specs use fakes or `lifeos_test`.
- **Screenshot browser.** Headless Edge ran with a new scratch profile, with extensions and sync turned off. It carries none of your keys.
- **What is still running.** Docker Desktop was stopped at the resume. I started it and ran `npm run db:up` for the live run and the integration tests, so `lifeos-postgres-1` and `lifeos-adminer-1` are still running. My API, my Vite and the headless Edge were stopped at the end.

## Not done, by design

- "On the road" and Dawarich (out of scope).
- Classic's This week items that Atlas does not cover. They are listed in `docs/ideas.md`, "Atlas".
- No change to Classic or Source beyond the Character wording and the default style. No version change.

## Proposals for later specs

1. **"Character level" on the XP line.** The Character page's progress line still says "1,494 XP to level 13". Under the approved scope only the title and the level-up rows changed. It could read "to Character level 13" too.
2. **Day list detail at 1000 px.** In the aligned layout at 1000 px, the longest week routine ("2 episodes to go, 1 of 3 episodes · ends Sun 20 Dec") pushes its progress track onto a second line. On a phone, a few detail texts wrap their last word. Nothing is cut, but a shorter detail or a fixed track position would keep those lines to one row.

## Files

Added:

- `apps/api/prisma/migrations/20261213120000_atlas_default_style/migration.sql`
- `apps/api/src/domain/goals/weekly-targets.ts`, `weekly-targets.spec.ts`
- `apps/api/src/application/goals/get-weekly-targets.ts`
- `apps/api/src/interface/goals/weekly-targets-response.ts`, `week-targets.controller.spec.ts`
- `apps/api/src/infrastructure/database/atlas-default-style-migration.integration.spec.ts`
- `packages/contracts/src/week/weekly-targets.ts`, `weekly-targets.spec.ts`
- `apps/web/src/features/today/DaySection.tsx`
- `apps/web/src/features/today/atlas/`: `AtlasWeeklyTargets.tsx`, `atlas-targets.ts`, `atlas-targets.test.ts`, `atlas-targets.module.css`, `AtlasDayList.tsx`, `atlas-day-list.ts`, `atlas-day-list.test.ts`, `atlas-day-list.module.css`, `AtlasLoggedToday.tsx`, `atlas-logged.ts`, `atlas-logged.test.ts`, `atlas-logged.module.css`
- `apps/web/src/ui/atlas-parts.test.tsx`
- `docs/specs/0056-atlas-today-complete.md`, this report and `docs/reports/0056-atlas-today-complete/` (7 screenshots)

Changed:

- API: `prisma/schema.prisma`, `domain/settings/settings.ts` and its spec, `interface/goals/week.controller.ts`, `interface/goals/goals.module.ts`, `interface/contracts-agreement.spec.ts`, `interface/response-precision.spec.ts`, `interface/settings/settings.controller.spec.ts`, `application/demo/demo-data-seeding.spec.ts`, `infrastructure/database/interface-style-migration.integration.spec.ts`, `infrastructure/database/prisma-settings-repository.integration.spec.ts`
- Contracts: `src/index.ts`, `src/settings/settings.ts`, `src/settings/settings.spec.ts`
- Web:
  - data: `data/endpoints/endpoints.ts`, `data/index.ts`, `data/queries/day-queries.ts`, `data/queries/query-keys.ts`
  - Today: `features/today/TodayPage.tsx`, `ClassicTodayFrame.tsx`, `DayList.tsx`, `today-frame.ts`, `atlas/AtlasTodayFrame.tsx`, `atlas/AtlasRail.tsx`, `atlas/atlas-today.test.tsx`
  - plans: `features/plans/OccurrenceActions.tsx`, `occurrence-actions.test.tsx`
  - milestones: `features/milestones/character-view.ts`, `character-view.test.ts`, `CharacterPage.test.tsx`
  - settings: `features/settings/StyleChoiceProvider.test.tsx`
  - style: `style/index.ts`, `style/interface-style-registry.ts`, `style/interface-styles.test.ts`, `style/tokens/scale.ts`
  - ui: `ui/RingGauge/*`, `ui/SegmentedMeter/*`, `ui/HighlightList/*`, `ui/cards.test.tsx`, `ui/interface-style/InterfaceStyleProvider.tsx`
  - app tests: `app/first-appearance.test.ts`, `app/style-overrides.test.ts`, `app/settings-and-profile.test.tsx`, `app/routes.test.tsx`
  - test harness: `test/app-providers.tsx`, `test/render-today.tsx`, `test/fake-api.ts`
- Docs: `docs/architecture.md`, `docs/features.md`, `docs/design/visual-reference.md`, `docs/ideas.md`

Removed: `docs/reports/0056-progress.md`, folded into this report.
