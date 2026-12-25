# Report 0080 — Social in tabs (Studio)

## Status
Done. In Studio, Social has four tabs joined to one panel: Outings, People, Evenings and Score. Every figure is computed in the API's domain layer and served by one endpoint, `GET /api/social`. Atlas keeps its Social page, unchanged element by element. ADR-0050 is recorded with the number given (it was free), with the markdown headings of ADR-0049 as asked after phase 1.

## Phases
| Phase | Content |
|---|---|
| 1 | Spec and ADR-0050 written byte-exact from the session record; contracts; the `domain/social` modules and their tests |
| 2 | Repository method, use case, `GET /api/social`, controller and agreement tests, demo newcomer |
| 3 | Style tokens and contrast, data hook, `SocialArea` slot and override, the tabs with their values and mini charts, "Log an outing" |
| 4 | Outings and People tabs, bubble layout |
| 5 | Evenings and Score tabs |
| 6 | Live run and fixes found there (meter width, row heights, labels on the phone, wrapped descriptions, preview data of "Alex"), architecture, full suites, report |

The progress file `docs/reports/0080-progress.md` was kept up to date at the end of each phase and is folded into this report.

## Plan answers applied
1. One user per installation: no user column and no migration. The repository method and the use case receive what they need as parameters; there is no module state. "Another user's data never appears" is tested with a filled and an empty data set, in the domain and through two APIs side by side.
2. Score chart: no dashed line; a week is brightest when its outings reached the weekly goal.
3. Days not logged are left out of both groups of the sleep and drinks comparisons; their i gives the count of each group.
4. Week bars end with the current week, shown in the bar itself: a dashed ring around it. Averages and weeks at goal use completed weeks only.
5. "Log an outing" opens Today's entry panel on the outings of today, as "Edit last drink" does.
6. Person colour: ids are integers, so `id mod 10`, tested.
7. `docs/reports/0078-progress.md` deleted.

## What was built

### API
| Layer | Content |
|---|---|
| Domain, `domain/social` | `social-outing` (an outing with the ids of its people, its span on the log day under ADR-0026), `outing-weeks`, `outing-calendar`, `people-figures`, `evening-times`, `outing-day-comparisons`, `social-score`, `social-overview` |
| Application | `PeopleRepository.listOutingsThrough(to)`; `application/social/get-social-overview` |
| Infrastructure | `PrismaPeopleRepository.listOutingsThrough` (one query on `outing`, `outing_person`, `person`, read only) |
| Interface | `interface/social` (controller, module, response mapper rounding averages as every response does), `socialQueryPipe` |
| Contracts | `packages/contracts/src/social/social.ts` |
| Demo data | The preview of profile "Alex" (`scripts/preview/demo`) now fills every tab: twelve fictional friends in mixed groups, weekend evenings that may end after midnight, a fixed long evening six days ago (21:30 to 02:30), a daytime outing without an end every third day, and a newcomer, "Maya", on the outings of the last 20 days. The random sequence is untouched (same draws, same order), so every other preview value is the same. The demo generator of the tests (`application/demo`) gets the newcomer rule too ("Nora", last 25 days) |

**Endpoint**: `GET /api/social?date=YYYY-MM-DD`; `date` optional (the entry date by default), past or present, any other parameter refused. The answer holds the weekly goal (default 2) and four sections, one per tab (`socialResponseSchema`).

**Rules**
- Weeks run Monday to Sunday by log day. The run at the goal counts the current week only once it reaches the goal.
- Times use the log day under ADR-0026: a start before 05:00 moves start and end to the next calendar date. Time home is a circular mean around midnight; outings without an end are left out of every time figure and counted for the i.
- The night after an outing on log day D is the Garmin night dated D+1 (the rule of "the next night" in the statistics). "Other nights" follow a logged day without an outing. At least 5 nights in each group, otherwise "Not enough nights yet". The wording is descriptive only.
- Drinks on outing days are alcoholic drinks, the unit of the Drinks page, over the logged days of 90 days.
- The weekly Social points are the Social pillar of `evolutionScore` on the Sunday of each of the last 14 ISO weeks (today for the current one), rounded as `GET /api/score` rounds: the live answer gave 140 points and a change of −105, exactly as `/api/score`. Nothing is stored.
- Windowed figures count from the tracking start, as the score does; "first time ever" and "seen at least twice overall" read the whole kept history.

### Web
| Layer | Content |
|---|---|
| Style | Social steps `matrix.social` one to four from the sidebar colour (dark: step three is `#ff5a9c`; light: step one is `#f20575`), their numbers, `tabName.social`, ten person colours with the colour of the initial, `warning` (the theme's warning text), sizes, motion and easings; contrast pairs for all of them |
| UI | Marks `social-one` to `social-four`, the `social` accent of the tabs. New: `MiniBars`, `PersonAvatar` and `AvatarRow`, `bubble-layout` and `PeopleBubbles`, `PeopleBars`, `QuietPeople`, `OutingList`, `EveningRanges`, `ComparedBars`, `PointsMeter`. Extended without changing Drinks or Sleep: `RoundedBars` (`info`, `fitLeast`, `emptyAsStub`, `plotHeight`, `slotRoom`, `progress`, `shortLabel`), `CounterFigure` (`info`, `lines`), `KeyFigure` (`info`) |
| Data | `useSocial`, under the query key `["score", "social", date]`, so every change that refreshes the score (day saved, goals, Garmin sync, gym, learning, plans) refreshes Social |
| Features | `features/areas/studio/social`: `SocialInTabs`, the four tabs and their view functions; the `SocialArea` slot, its Studio override and its window in `AppLayout` |
| App | `app/log-outing` and the request through `AreaRoute`, `TodayRoute` and `TodayPage` |
| Language | `studioSocialTabs` in English and French |

**Components reused**: `StudioTabs` (tab strip, hover with its wave, keyboard), `StudioBoard`, `BoardRow`, `RevealHeading` and `InfoTip` (the i of every heading), `CounterFigure`, `KeyFigure`, `DayMatrix` (numbered, today ringed, its key inside the i), `SquareBar` (the segments of the goal), `RoundedBars`, `use-bar-growth`, `ChartTooltip`.

## Measures (headless Edge, preview data of "Alex", 25 December, scratch API)
| Tab | 1920 × 960: scrolls | Row heights, main chart first | 390 px |
|---|---|---|---|
| Outings | no (904 of 904) | 324 ≥ 200, 232 · 306 ≥ 303 | scrolls inside its frame, nothing cut |
| People | no | 310 ≥ 186, 246 · 152 ≥ 144 | same |
| Evenings | no | 242 ≥ 178, 222 · 306 ≥ 164 | same |
| Score | no | 190 ≥ 170, 144 | no scroll |

- No text cut, no horizontal overflow and no partly drawn mini bar, at 1920 and 390 px, in English and French.
- Hover: a closed tab rises and its name takes the Social colour (`rgb(176, 8, 90)` in light), and its mini bars play the wave (14 animations). A week, a bubble or an evening dims the others to 40 % and shows its box.
- Keyboard: arrows, Home, End move between tabs; Enter or Space opens (`?view=score` reached).
- Reduced motion: no animation runs on any of the four tabs, and the tab wave does not play.
- Atlas Social: 107 elements, the same text, position, colour and font in the old build (served from the copy of `dist` taken before the task) and in the new code, at 1920 and 390 px.
- The browser made no request outside the local servers (0 blocked).

## Screenshots
In `docs/reports/0080-social-tabs/`: each tab at 1920 × 960 and 390 px in the default theme, the Outings tab in dark, and the hover of a bubble, a week and an evening.

## Checks
Run once at the end, after the last change, except where noted.

| Check | Result |
|---|---|
| `npm run test` (every workspace) | contracts 35 files, 539 tests; API 344 files, 5,148 passed, 2 skipped (as before); updater 12 files, 202; release 1 file, 23 — all pass. The web part of this run found 2 failures of `test/style-literals.test.ts` (`--person-fill` read by three stylesheets without a default); fixed, then the web suite was run again whole |
| `npm run test -w @lifeos/web` (after the fix) | 274 files, 4,855 tests, all pass |
| `npm run test:integration` | 42 files, 431 tests, all pass; printed target `127.0.0.1:5432, database lifeos_test` |
| `npm run lint` | clean |
| `npm run format:check` | clean |
| Builds | `npm run build -w @lifeos/contracts`, `-w @lifeos/web` and `-w @lifeos/updater` pass (the web build prints its usual chunk-size warning). The API was compiled with `tsc -p tsconfig.build.json --noEmit` (clean) and, for the live run, into a scratch folder: `npm run build` would have rewritten `apps/api/dist`, from which the lead's preview ran |
| Type check of the API with its specs | one error, the known one in `statistics-readings.controller.spec.ts:59` |

New tests:
- API: the eight `domain/social` specs (62 tests: no outing, no people, outings across midnight, starts before 05:00, weeks without an outing, missing end times, a filled and an empty data set, the tracking start), the controller (5, including two data sets side by side), the contracts agreement, the integration of `listOutingsThrough`, `/api/social` twice in the precision guard, the newcomer of the demo and the preview of "Alex" over three dates.
- Contracts: `social.spec.ts` (7).
- Web: the bubble layout (6: same picture for the same data, never overlapping over six sets and four boxes, inside its box, area following the count), the Social charts (23, motion only without reduced motion), mini bars, avatars and person colours (same id, same colour), the view functions of the four tabs (22, English and French), the page (12: header, tabs with values, mouse and keyboard, every block of each tab, a user without data, "Log an outing" to Today's outings, French, phone, Atlas unchanged), the log-outing request (3), the Social colours (contrast in both schemes, steps around the sidebar colour, ten distinct person colours).

Live run: a scratch PostgreSQL container on 127.0.0.1:5433 (database `lifeos_test`, random password), the preview data of "Alex" loaded through the migrations, the API on 4100 with all 14 outbound settings empty, Vite on 5174, headless Edge blocking every request outside the local servers. Everything I started was stopped and removed afterwards.

## Changes
- `docs/reports/0078-progress.md` deleted, as asked (a copy is in the scratchpad).
- The entry panel focuses the first control of the section it opens on once the day is loaded, once per section. Before, a panel opened while the day was still loading (coming from another page) focused nothing; "Edit last drink" was not affected because its field focuses itself. The outing section itself is unchanged.
- `app/studio-style.test.tsx` no longer lists Social among the pages Studio does not redesign.
- `docs/architecture.md`: Styles, The Studio window (Tabs, Addresses, Charts, Pages), Starts before 05:00, Outings and people, Evolution score.

## Choices
- One endpoint for the four tabs: every tab value and mini chart is on screen at once.
- The bottom bars of Outings and Evenings take a plot height of 236 px so that no block of their row is taller than them; the ranges keep room for six rows in wide layouts for the same reason. On the phone, blocks stack and keep their natural height.
- Bars of points use a slot of at least 36 px, so three-digit values never touch; in narrow slots, weeks are written by their number only ("41").
- The avatar row keeps the whole avatars that fit, then "+N". A description in the latest outings wraps instead of being cut.
- Busiest weekday over the 12 completed weeks; longest evening, sleep and drinks over 90 days; average time home, average duration and people over 30 days; ranges over 21 days; average group = people named ÷ outings of 30 days.
- A matrix covers a year at most from the first counted day, like Drinks.

## Deviations
- None from the approved plan. The demo data change goes beyond the generator named in the plan: the preview generator of "Alex" is the one Part F4 is about, so both were extended.

## Open questions
- `apps/api/src/interface/statistics/statistics-readings.controller.spec.ts:59` has a type error (`string` not assignable to `"en" | "fr"`) that predates this task; known, out of scope, untouched.
- The lead's preview: at the start, the API on 4000 (from `apps/api/dist`) and Vite on 5173 were running, launched by `apps/api/scripts/preview/preview.ts run`. At 19:13 the API on 4000 was restarted from `apps/api/dist`, most likely by its watcher after the first API sources of this task were saved (I could not confirm the cause); at the end, that API still answers on 4000, but the preview runner and Vite on 5173 are no longer running. I stopped only my own processes (4100, 5174, 5175 and my Edge), never queried 4000, never ran `npm run build` for the API and never touched `apps/api/dist`. Please restart the preview to see Social in it.

## Proposals for later specs
- A user model before 1.0.0, with its own ADR (from the plan answers).
- The facts test of Studio (`app/studio-facts.test.tsx`) could also cover the Atlas Social page against the Studio tabs.
- A person page from an avatar (all outings with that person), once editing from Social is in scope.

## Part 2 — Area colours for Drinks and Sleep

### Results
- **Rule applied.** Each Studio tab page now builds its accent from its own area token, in four steps for dark and light (`studioTabsAreaAccents` in `studio-tabs-tokens`). Sleep uses the Sleep sidebar colour (dark `#6c7eff`, light `#664af8`) and Drinks the Drinks sidebar colour (dark `#1c91d8`, light `#136cb2`). Each page passes its area to `StudioTabs`, which passes it to `StudioScope`. The coral-family tokens are rebuilt from the four steps, so every chart follows without a stylesheet change. Social passes no area and keeps its colours.
- **Where Sleep now uses its colour:** the hover name of a tab, the mini charts, the night matrix levels and their numbers, the bars, the dial arc, the strip and records, the week bars, the score figures, the chips, and late nights in Schedule.
- **Where Drinks now uses its colour:** the drink levels of the matrix, the dots of drinks per week, the energy matrix, the weight squares, the mini charts, the chips and highlighted figures, and the tab names.

| Scale | Steps, quiet to strong | Lowest step on panel / closed tab / hovered tab |
|---|---|---|
| Sleep dark | `#5865e0` `#6c7eff` `#9aa6ff` `#cbd1ff` | 3.64 / 3.79 / 3.53 |
| Sleep light | `#8068fa` `#664af8` `#4628d0` `#2c1891` | 3.98 / 3.43 / 3.19 |
| Drinks dark | `#1c76b0` `#1c91d8` `#62b8ee` `#acdaf7` | 3.57 / 3.71 / 3.46 |
| Drinks light | `#2786c9` `#136cb2` `#0c4f86` `#07325a` | 3.93 / 3.39 / 3.15 |

- **Contrast.** Every mark is at 3 : 1 or more on the panel and both tab surfaces, every number and accent text at 4.5 : 1 or more. Adjacent steps differ by 1.35 to 1.58. The full existing list of tab pairs also passes for both pages in both themes.
- **Sleep stages: kept.** Deep and REM keep their coral and Light and Awake their greys. They are easy to tell from the violet accent, so nothing needed reporting.
- **Drinks and slate: reported, slate unchanged.** The new blue sits close to slate. Coral was never far from slate in lightness either (coral four against the current stretch: 1.03 : 1). It differed by hue: its colour distance to every slate mark is ΔE 53 or more. The blue's smallest distances:
  - Dark: "3 drinks or more" (`#acdaf7`) against the current stretch (`#a8bccf`), ΔE 13.
  - Light: "3 or more" (`#07325a`) against the current stretch (`#1e2934`), ΔE 20; only the number in the square tells them apart.
  - Other pairs are 27 to 63.

  Screenshots: `part-2-drinks-matrix-zoom-1920x960-dark-after.png`, `part-2-drinks-matrix-zoom-1920x960-light-after.png` and, for comparison, `part-2-drinks-matrix-zoom-1920x960-dark-before.png`.
- **Atlas unchanged.** Drinks has 387 elements at 1920 px and 353 at 390 px; Sleep has 332 and 282. Each has the same text, position, colour and font in the build from before the task and in the new code.
- **Studio Social unchanged.** The Outings tab at 1920 × 960 is pixel-identical to its Part 1 capture in dark. In light, 17 pixels differ, all inside the weekly bars, which looks like edge anti-aliasing.
- **Checks:**
  - Tests of the touched modules (`src/ui/studio`, `src/features/areas`, `src/style`, `src/app`) and the stylesheet guard: 92 files, 1,842 tests, all pass.
  - Then the full web suite once: 275 files, 4,867 tests, all pass.
  - A typing fix that lint asked for came after it, in two style files; the 61 style tests pass after it, and the type check, lint and Prettier are clean.
- **Screenshots** in `docs/reports/0080-social-tabs/`, prefixed `part-2-`:
  - every Drinks tab (5) and Sleep tab (4) at 1920 × 960, in light and dark, before and after;
  - each page at 390 px, before and after;
  - the three matrix zooms.
- Your preview on 4000 and 5173 stayed up through Part 2 (the same processes at the start and the end); I only stopped what I started.

### Changes
- `style/studio/studio-tabs-tokens.ts`:
  - `StudioTabsArea`, `AreaAccent`, `studioTabsAreaAccents` (steps, numbers, accent text, ink, tint, per area and scheme);
  - `studioTabsColorsOf(scheme, area)`, which rebuilds the coral-family tokens from the area steps and leaves the stage colours, slate, green, alert and the Social tokens as they are.
- `style/studio/studio-look.ts`: `studioTabsLookOf(theme, area?)`. `style/index.ts` exports `StudioTabsArea`.
- `style/studio/studio-tabs-contrast.ts`: `areaAccentContrastPairsOf`.
  - Marks at 3 : 1 on the panel and both tab surfaces; numbers on each step, accent text, text on the accent and tint texts at 4.5 : 1.
  - It is separate from the shared list, because today's coral fails these tab-surface pairs in light (lowest step 2.57 on a hovered tab), and that coral must stay as it is for Social.
- `ui/studio/StudioScope.tsx` and `ui/studio/tabs/StudioTabs.tsx`: an optional `area`. `DrinksInTabs` passes `drinks`, `SleepInTabs` passes `sleep`.
- `ui/studio/chart-marks.module.css` (`late`), `ui/studio/tabs/NightRanges.module.css` and `ui/studio/tabs/SleepMinis.module.css` (`.range[data-late]`): late nights take `--studio-color-coral` instead of `--studio-color-stage-deep`.
- Tests:
  - `style/studio/studio-tabs-look.test.ts`: each area in each theme contains its sidebar colour and passes both contrast lists; the coral-family tokens come from the area steps while the stages, slate, green and Social keep their colours; a page without an area keeps today's colours.
  - `ui/studio/area-accent.test.tsx`: late nights use the accent; a scope with an area carries that accent.
- `docs/decisions/ADR-0050-social-page-in-tabs.md`: the given sentence added at the end of Decision.
- `docs/specs/0080-social-tabs.md`: this part appended as received.
- `docs/architecture.md`: the Tabs row of The Studio window says where each page's accent comes from.

### Deviations
- Late nights in Schedule were drawn with the colour token of deep sleep, which was really an accent use: they are "asleep after the bedtime goal", not deep sleep. They now take the page accent, so they turned violet on Sleep. The stage colours themselves are unchanged. Against the grey "Asleep" ranges, the violet is further apart than the coral was (ΔE 68 against 55 in dark, 78 against 66 in light).
- Three steps sit a little off the most even scale so the lowest step passes 3 : 1 on every surface: the light step one of Sleep (`#8068fa`) and of Drinks (`#2786c9`), and the dark step one of Drinks (`#1c76b0`), which was at 2.93 against the dark surface of a column.
- Drinks blue and slate are close (see Results). As asked, slate is unchanged; this is left to your decision.

## Part 3 — Sleep: no colour outside its area

### Results
- **Stages.** Deep and REM take two steps of the Sleep scale; Deep is the stronger, with the higher contrast on the panel (it was also the brighter one in dark and the darker one in light before). Light and Awake stay neutral greys.

| Stage | Dark | Light |
|---|---|---|
| Deep | `#9aa6ff` (step three), 7.76 : 1 | `#4628d0` (step three), 8.49 : 1 |
| REM | `#5865e0` (step one), 3.64 : 1 | `#8068fa` (step one), 3.98 : 1 |
| Light | `#a9a9b4`, 7.55 : 1 | `#575761`, 7.14 : 1 |
| Awake | `#73737e` (unchanged), 3.75 : 1 | `#8b8b95` (unchanged), 3.37 : 1 |

  ΔE between stages, dark: Deep/REM 32.8, Deep/Light 42.6, Deep/Awake 47.4, REM/Light 69.3, REM/Awake 65.5, Light/Awake 20.8. Light theme: 26.5, 93.6, 97.4, 79.2, 78.2, 20.9. Every pair is at ΔE 20 or more, every stage at 3 : 1 on the panel. This applies everywhere a stage is drawn, because every one of those places reads the stage tokens: the mini charts of Last night and Stages, Night by night with its legend and 30-night list, the Stages tab (ring, stacked columns, rows, mini bars), the stage labels and dumbbells of the right column, and the night tooltip.
- **Good and bad values.**
  - A better value (above the average, a record, a change in the good direction, a night at the goal, a "better" chip) uses the Sleep accent text (dark `#9aa6ff` at 7.76 : 1, light `#4628d0` at 8.49 : 1), and its chips use the Sleep tint (7.41 and 8.17 : 1).
  - A worse value uses the neutral secondary text (7.27 and 6.82 : 1) with its sign, and its chips the neutral chip.
  - Unchanged stays neutral.
- **Review of every Sleep tab in dark and light.** I scanned every colour drawn (text, backgrounds, borders, SVG fills and strokes, outlines), with 30 nights shown, the boxes of charts hovered, the i boxes opened and "Go to a night" open. Before the change, these colours were outside the Sleep scale:
  - coral of Deep and REM: every stage drawing listed above;
  - green: dial note "+8 vs 30-night avg", insight figures, goal-met nights of the Duration strip and the "at goal" figure, ▲ and "Best in" of the Stages ring and rows, green chips of Schedule ("39 min before your average", "more regular") with their green fill;
  - worse values, which since Part 2 used the Sleep accent text and tint (no longer told apart from better ones).

  After the change, the same scan, run again with a low chroma threshold (3), finds no colour outside the Sleep hue and the greys, on any tab, in either theme.
- **Kept on purpose:** the error banner of a page that fails to load (`AlertBanner`, the theme's system state). It does not appear on the screenshots. No warning message exists on Sleep.
- **Unchanged elsewhere:**
  - Drinks: every tab at 1920 × 960 in both themes and at 390 px, compared pixel by pixel with its Part 2 capture. The only differences are the alcohol-free timer, ticking between the two captures, and anti-aliasing at the edges of partly filled squares; no colour changed.
  - Studio Social: dark identical to Part 1; 9 anti-aliasing pixels in light.
  - Atlas Sleep and Atlas Social: identical element by element at 1920 and 390 px. Atlas Drinks: identical except one digit of the same timer.
- **Checks:**
  - Tests of the touched modules (`src/ui/studio`, `src/features/areas`, `src/style`, `src/app`) and the stylesheet guard: 93 files, 1,850 tests, all pass.
  - Contrast tests (base pairs, tab pairs, area pairs, and the stage distances) pass for both themes.
  - Full web suite once: 275 files, 4,873 tests, all pass.
  - Type check, lint and Prettier are clean.
- **Screenshots** (`part-3-` in `docs/reports/0080-social-tabs/`): every Sleep tab at 1920 × 960 in light and dark, and the Sleep page at 390 px.
- **Your preview.** At the end, your API answers on 4000 as process 31064 (it was 39520 at the start of this part), and your Vite on 5173 is the same process. This part changed no API source and I never queried 4000, so I cannot tell what restarted it. I stopped only my own processes.

### Changes
- `style/studio/studio-tokens.ts`: two new tokens, `worse` and `worsePill`, holding today's values (the coral text and coral chip) in every Studio look. `studio-contrast.ts` checks them.
- `style/studio/studio-tabs-tokens.ts`:
  - The area accents of Part 2 also set `worse` and `worsePill` to the accent text and tint, so Drinks keeps exactly the colours accepted in Part 2.
  - `withSleepOnly`, applied on Sleep only: Deep and REM from the scale; the greys of Sleep for Light and for nights short of the goal (`SLEEP_GREYS`); `green` and `pill.green` from the accent text and tint; `worse` and `worsePill` from the secondary text and the neutral chip.
- The worse values read `--studio-color-worse`, in place of `--studio-color-coral-text`, in seven rules:
  - `ComparisonDumbbells.module.css` (difference and ring),
  - `DialFigure.module.css` (note below),
  - `StudioBlock.module.css` (bad fact),
  - `StudioFigure.module.css` (bad insight),
  - `tabs/NightStrip.module.css` (gap),
  - `tabs/StageRows.module.css` (worse versus).

  The coral chip of `tabs/FigureChips.module.css` reads `--studio-color-worse-pill-*`.
- Tests:
  - `studio-tabs-look.test.ts`: the stages of Sleep (two shades of the scale, Deep the stronger, greys, ΔE 20 and 3 : 1); better and worse values on Sleep; worse values unchanged on Drinks and on a page without an area. The Part 2 test now expects the stages, green and shortfall to be kept on Drinks only.
  - `comparison-dumbbells.test.tsx`, `night-strip.test.tsx` and `stage-ring.test.tsx` read the new token in their stylesheet checks.
- `docs/decisions/ADR-0050-social-page-in-tabs.md`: the Part 2 sentence replaced with the given one.
- `docs/architecture.md`: the Tabs row says what Sleep takes from its scale and its greys.
- `docs/specs/0080-social-tabs.md`: this part appended as received.

### Deviations
- **Light grey moved.** The Light stage grey moved slightly: dark `#a3a3ae` → `#a9a9b4`, light `#63636d` → `#575761`; Awake is unchanged. The greys as they were stood only ΔE 18.5 (dark) and 15.9 (light) apart, below the ΔE 20 the spec asks between any two stages. I took the smallest change that reaches it, with a small margin, and kept both neutral. If you would rather keep the old greys exactly, the Light/Awake pair stays under 20.
- **Nights short of the goal in greys.** The nights short of the goal in the Duration strip (four levels) now use four greys instead of four Sleep steps. With better values in the Sleep accent text, the goal-met nights would otherwise have had the same colour as one of the shortfall levels. A night short of the goal is a worse value, so neutral greys follow rule 2. The four greys keep 3 : 1 on the panel, and the night at the goal is the only violet bar of the strip.
