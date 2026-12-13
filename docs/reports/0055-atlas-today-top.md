# Report 0055 — Atlas style, part 1: Today page frame, level hero and key figures

## Status

Done. Every acceptance criterion is met and every check passes. `lifeos` and `lifeos_preview` were not touched. No git or gh command was run.

Please read one thing first. While I took the screenshots, my test API on port 4100 started its automatic Garmin sync. It read the Garmin key from `.env` and wrote real Garmin data into `lifeos_test`. Nothing was written anywhere else. I stopped that API, reloaded the demo data, started it again with Garmin turned off, and took every screenshot again. The section "Incident: a Garmin sync from the test API" has the details.

## Checks

All run on 13 December 2026 after the last change to the code.

| Check | Result |
| --- | --- |
| `npm run build` | Passes. Nothing was listening on 4000 or 5173 at any point, so it ran in the tree |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Passes. Contracts: 27 files, 443 tests. API: 271 files, 4386 passed and 2 skipped. Web: 186 files, 3546 tests. Updater: 12 files, 202 tests. Release tool: 1 file, 23 tests |
| `npm run test:integration` | Passes: 36 files, 403 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Type check of the web app | `npx tsc --noEmit` in `apps/web`: 0 errors |
| Live run | Done with the preview demo data in `lifeos_test`, API on 4100 and Vite on 5174 (see "Screenshots") |

The 2 skipped API tests are the Files tests that only run on a POSIX system or a case-sensitive drive. They were skipped before this task too.

## Acceptance criteria

1. **Atlas is selectable, and the Classic and Source tests pass unchanged.** Atlas appears in the profile menu and in Settings → Appearance, in the order Classic, Atlas, Source, with its own preview. It is not the default. No Classic or Source behaviour test was changed. Three tests that list the registered styles gained Atlas (Deviation 2).
2. **The hero, key figures and records match the reference.** Their arrangement and hierarchy follow the reference at 1920 and 390 px in both themes, with the preview demo data. See "Screenshots".
3. **The level rule is a tested domain module.** It is `apps/api/src/domain/score/score-level.ts`. Its spec covers 0, 99, 100, 799, 800, 824, 999 and 1000, values outside the range, the points to the next level, and the top level.
4. **Nothing from the private reference is in the repository.** No place name, map or content of it appears. The image was read and not copied. The documentation describes the design as built and never refers to the image. Test and documentation values that came from the reference were replaced by fixture values. A scan of the code, tests and documentation for the place names in the image finds nothing. "On the road" appears in one test, which checks that the block is absent; it is the spec's block name.
5. **Build, lint, format:check, test and test:integration pass.** See "Checks".

## What was built

### Registration and the frame (Part A)

- **The style.** `style/interface-styles/atlas.ts` holds `{ id: "atlas", label: "Atlas" }`. The registry sorts Classic first, then the others by label.
- **A new overridable frame.** `features/today/TodayFrame` uses the slot `today-frame`; its props are the hero props and the Today sections.
  - `ClassicTodayFrame` renders the top block, then This week and the day list, exactly as before. Classic and Source produce the same page as they did.
  - `TodayPage` changes only in wrapping its top block and its two sections in `TodayFrame`.
- **The Atlas overrides.** `app/style-overrides.ts` gives Atlas two: `TodayFrame` → `AtlasTodayFrame` and `TodayHero` → `AtlasTodayHero`.
- **The frame layout.** `atlas-frame.ts` chooses it from the frame's own width, never the window's:

| Window | Content | Layout | Main column | Rail |
| --- | --- | --- | --- | --- |
| 1920 | 1624 | two columns | 1167 | 376, behind a hairline with 40 px each side |
| 1440 | 1160 | two columns | 703 | 376 |
| 1280 | 1000 | one column | 1000 | under the key figures |
| 390 | 358 | one column | 358 | under the key figures |

All widths are in px. The live run measured the same numbers.

- **The preview.** `StylePreview` has an Atlas sheet: a triangle, a level figure, ten segments and a rail of records.

### Hero (Part B)

`features/today/atlas/atlas-hero.ts` holds the view functions and `AtlasTodayHero.tsx` draws them. The hero takes one of three layouts from the width of the main column:

| Layout | Main column | Arrangement |
| --- | --- | --- |
| wide | 1000 px and more | 352 px radar beside the score |
| regular | 640 to 999 px | 264 px radar; the change and sparkline become one row |
| narrow | under 640 px | level block first, radar under it |

The parts:

- **Radar.** A new `ui/charts/RadarChart` with a pure `radar-model`.
  - The pillars run clockwise from the top: Health, Social, Learning.
  - Each vertex shows the pillar's name and share in its area colour, with "points / maximum" under them.
  - A pillar that isn't tracked sits at the centre and reads "Not tracked yet".
- **Level block.**
  - "Evolution score".
  - "Level 6" in the existing `--text-level`.
  - "685 / 1000".
  - "up from level 4 a month ago", "same level as a month ago" or "down from level 7 a month ago".
  - The fresh-start note, as in Source.
- **Top right.**
  - The change over 30 days as a `DeltaBadge`, for example "−19 in 30 days".
  - A new `ui/charts/Sparkline` of the weekly totals, with a pure `sparkline-model`.
- **Segments.** A new `ui/SegmentedMeter` (`role="meter"`) of ten segments of 100 points, with the current one partly filled.
  - On the left: "15 points to level 7". At one point left it reads "1 point to level 10"; at level 10, "Highest level".
  - On the right: "Biggest gain this month: Learning +51". This is left out when no pillar rose.
- **Milestone.** "Next milestone: Under 100 kg", with "0.6 kg to go, about 5 weeks at your pace" and the 6 px track in the Body colour.

### Key figures (Part C)

- **The five figures.** Weight, Sleep score, Steps and Resting heart rate come from the Today figures, through Source's `keyFigures`. "Alcohol this week" and "Streak" are left out. The fifth is "Alcohol-free for", built in `atlas-key-figures.ts`.
- **"Alcohol-free for".**
  - It shows the two largest units with the next one smaller: "9 d 0 h" and "37 min". Under a day it reads "4 h 12 min"; under an hour, "12 min".
  - Its line reads "1 h 7 min to beat your record". It reads "Your longest stretch yet" when the running stretch is the longest, and "Under a minute to beat your record" in the last minute.
  - It shows "No drink logged yet" without data, and "–" while loading.
  - Only this figure re-renders each second.
- **Look.** `KpiCard` at the `compact` density inside Source's hugging surface. Each figure opens its area page; "Alcohol-free for" opens Drinks.
- **Columns.** Five columns from a main column of 1000 px and three below (three, then two), as decided. On a phone there are two, with the fifth figure across both. The live run checked that no figure wraps or overflows at any of the four widths.

### Rail (Part D)

- **The block.** `AtlasRail` and `atlas-rail.ts` draw "Records" with `HighlightList`.
- **The rules.** Source's rules apply: no logging streak, no alcohol-free stretch, no weak week, and no lowest weight on the day it is set.
- **How many.** The rail shows every qualifying record, at most six, without fitting. When the rail is stacked it shows the two most recent.
- **Not here.** Nothing else is in the rail; "On the road" is absent.

### Level rule (Part E)

- **Where it lives.** `domain/score/score-level.ts`: `levelOf(points)` = floor(points / 100), kept between 0 and 10. `nextLevelOf(points)` gives the next level and the points to it, or `null` at 1000. `scoreLevel(points, earlierPoints)` returns both levels and the next one.
- **The answer.** The response mapping computes the level on the whole total of the answer, so the score shown and the level always agree. `GET /api/score` now carries `level: { current, earlier, next: { level, points } | null }`.
- **The contract.** It adds `SCORE_LEVEL_POINTS` (100), `SCORE_HIGHEST_LEVEL` (10), `scoreLevelSchema` and `scoreNextLevelSchema`. The change is additive and the field is required.
- **Edge cases.**
  - Level 0 shows "Level 0", no filled segment, and "100 points to level 1".
  - Level 10 shows "Level 10", every segment full, and "Highest level".
  - At a boundary, for example 800, it shows "Level 8" and "100 points to level 9".

### Phone and themes (Part F)

At 390 px the page stacks as asked: the level block, the radar, the key figures, then the records, followed by the Classic This week and day list. There is no horizontal scroll at any width, and both themes were checked.

### Tokens

- **New sizes in `sizesPx`:** `atlasRail` 376, `atlasSplit` 1120, `atlasHeroWide` 1000, `atlasHeroNarrow` 640, `atlasRadar` 352, `atlasRadarSm` 264, `sparklineWidth` 168 and `sparklineHeight` 48.
- **Nothing else changed:** no existing token, font, colour or theme. All drawing colours come from area, chart and text tokens.

### Documentation

- `docs/specs/0055-atlas-today-top.md`: the spec, verbatim.
- `docs/decisions/ADR-0039-atlas-style-and-score-levels.md`: verbatim, and added to the index in `docs/README.md`.
- `docs/architecture.md`:
  - Styles: Atlas, the frame slot, and that Classic and Source are frozen.
  - A new section, "The Atlas Today".
  - Evolution score: the `level` field.
- `docs/design/visual-reference.md`: a new section, "Today, Atlas style".

## Screenshots

In `docs/reports/0055-atlas-today-top/`, all full pages with the preview demo data:

- `atlas-1920-default.png`, `atlas-1920-dark.png`
- `atlas-390-default.png`, `atlas-390-dark.png`
- `atlas-1440-default.png`, `atlas-1280-default.png`

The preview loader refuses any database but `lifeos_preview`, and that one belongs to your preview. So a scratch script outside the repository loaded the same `generatePreviewData` into `lifeos_test`, after printing and checking `Database target: lifeos_test`. The API ran on 4100 and Vite on 5174, both stopped at the end.

Measured in the browser:

| Width | Frame | Main column | Hero layout | Figure columns | Horizontal scroll | A figure overflows |
| --- | --- | --- | --- | --- | --- | --- |
| 1920 | two columns | 1167 | wide | 5 | no | no |
| 1440 | two columns | 703 | regular | 3 | no | no |
| 1280 | one column | 1000 | wide | 5 | no | no |
| 390 | one column | 358 | narrow | 2 | no | no |

## Tests added

| File | What it covers |
| --- | --- |
| `apps/api/src/domain/score/score-level.spec.ts` | The level from 0 to 10 at 0, 99, 100, 799, 800, 824, 999 and 1000; values out of range; the next level and its points; none at 1000 |
| `apps/api/src/interface/score/score.controller.spec.ts` | Two cases: the level now and 30 days earlier with the points to the next level; level 0 with no data |
| `packages/contracts/src/score/score.spec.ts` | The level is required, from 0 to 10, with the next level's points between 1 and 100; the two constants |
| `apps/web/src/ui/charts/radar-model.test.ts` | Axis order, the box, clamping, a missing share, the rings, label sides for three and four axes |
| `apps/web/src/ui/charts/sparkline-model.test.ts` | Fewer than two values, scaling, a flat history, a non-number |
| `apps/web/src/ui/SegmentedMeter/segment-fills.test.ts` | Fills at 824, 0, 1000, at a boundary, out of range |
| `apps/web/src/ui/atlas-parts.test.tsx` | `RadarChart`, `Sparkline` and `SegmentedMeter` in the DOM |
| `apps/web/src/features/today/atlas/atlas-hero.test.ts` | The level wording (up, same, down; singular; Highest level; 0 and 10), the level view, the trend, the radar axes, the milestone line |
| `apps/web/src/features/today/atlas/atlas-key-figures.test.ts` | The stretch figure in every unit range, the time to the record, the record yet, under a minute, no data, loading; the choice and order of the four measured figures |
| `apps/web/src/features/today/atlas/atlas-frame.test.ts` | Frame and hero layout by width at 1920, 1440, 1280 and 390 and at each threshold; the key figure columns by width (5, 3 then 2, 2); the rail records (all, two when stacked, Source rules, empty, loading) |
| `apps/web/src/features/today/atlas/atlas-today.test.tsx` | Today in Atlas: the frame and its regions, This week and the day list identical to Classic, the level block, the segments, the radar, the milestone, the five figures opening their areas, the records in the rail, and the layouts at 1000, 703 and 358 px |

## Deviations

1. **The `level` field is required.** This was approved, but it has a consequence: every `ScoreResponse` built in tests now needs it. The shared fixtures (`apps/web/test/score-fixtures.ts`) and the style guide sample (`features/style-guide/today-hero-samples.ts`) gained the field. Their behaviour did not change.
2. **Test files changed that were not new tests.**
   - Three tests list the registered styles and gained Atlas: `style/interface-styles.test.ts` and `features/settings/StyleChoiceProvider.test.tsx`, as approved, and also `app/settings-and-profile.test.tsx`, which lists the style cards and their previews.
   - `style/themes.test.ts` keeps a list of the token groups allowed since the reference theme, which earlier tasks extended the same way. It gained `--size-atlas-` and `--size-sparkline-`, under approval 3.
3. **Two key-figure columns on a phone.** The decision covered main columns under 1000 px (three, then two). On a phone the 358 px column would leave about 110 px per figure in three columns, and "Alcohol-free for" would wrap. I kept the planned two columns there, with the fifth figure across both.
4. **No integration test for `GET /api/score`.** The plan mentioned one, but none existed. The route is covered by `score.controller.spec.ts`, which runs the real controller and the real domain on fakes. I added the level cases there.
5. **The records use `HighlightList` directly**, not `MilestoneCard` without a milestone. This gives the rail a real "Records" heading (an h2, `--text-heading-sm`) as in the reference, instead of the card's muted label. The record logic is Source's.
6. **The trend row in the regular layout.** At 1440 the change chip and the sparkline sit in one row under the level, as on a phone, instead of top right. The score column is only 392 px wide there and wrapped them badly.
7. **Hairlines.** The key figures carry a hairline above and below. A stacked rail draws no line of its own, so two lines never sit together.

## Incident: a Garmin sync from the test API

My launcher for the test API loaded `.env` the way the API does and only swapped the database to `lifeos_test` and the port to 4100. The Garmin key in `.env` was still active, so a minute after starting, the automatic sync called the Garmin Personal API and wrote the answer into `lifeos_test`. I noticed it on the first screenshots: different figures, "Synced just now" and new reward cards.

- **What changed.** Only `lifeos_test`. `lifeos` and `lifeos_preview` were never connected to, and `.env` was never opened or printed.
- **What I did.**
  - Stopped that API.
  - Replaced everything in `lifeos_test` with the demo data again.
  - Started the API with `GARMIN_PERSONAL_API_KEY` empty and `GARMIN_SYNC_INTERVAL_MINUTES=0`; its log then read "Automatic Garmin sync is off".
  - Took every screenshot again; `/api/garmin/status` answered `lastSync: null`.
  - The integration tests then emptied `lifeos_test`, so none of that data is left.
- **What it may mean for you.** One extra request reached Garmin with your key. Your own syncs are unaffected.

## Not done, by design

- **Out of scope (part 2 and later):** the weekly targets as rings, the day list in Atlas, "Logged today", Atlas as the default, "On the road", and the Character page wording. This week and the day list stay Classic inside the Atlas main column. At 1440 px they are narrower (703 px), so This week folds its labels onto two lines. That is Classic behaviour; part 2 replaces it.
- **Not added:** the count-up of the score and the hover or focus criteria of the pillars, which Source has. The spec did not ask for them.

## Proposals for later specs

1. Focusing or hovering a radar vertex could show its criteria, like the Source rings.
2. The level and the score could count up on the first display of the day, like the Source score.
3. The style guide page `/style-guide/today-hero` could show the Atlas hero beside Classic and Source.
4. In the records list, the value could align to the right next to the date, as in the reference, rather than following the title.
5. A repository script for a test API on 4100 against `lifeos_test`, with Garmin off and the Files variables empty, would prevent the incident above.

## Files

| Area | Files |
| --- | --- |
| Docs | `docs/specs/0055-atlas-today-top.md`, `docs/decisions/ADR-0039-atlas-style-and-score-levels.md`, `docs/README.md`, `docs/architecture.md`, `docs/design/visual-reference.md`, this report and its screenshots folder |
| Contracts | `packages/contracts/src/score/score.ts`, `score.spec.ts`, `src/index.ts` |
| API | `apps/api/src/domain/score/score-level.ts`, `score-level.spec.ts`; `apps/api/src/interface/score/score-response.ts`, `score.controller.spec.ts` |
| Web, style | `style/interface-styles/atlas.ts`, `style/tokens/scale.ts`, `style/interface-styles.test.ts`, `style/themes.test.ts` |
| Web, ui | `ui/charts/radar-model.ts`, `RadarChart.tsx`, `RadarChart.module.css`, `sparkline-model.ts`, `Sparkline.tsx`, `Sparkline.module.css`, their tests; `ui/SegmentedMeter/segment-fills.ts`, `SegmentedMeter.tsx`, `SegmentedMeter.module.css`, `segment-fills.test.ts`; `ui/atlas-parts.test.tsx`; `ui/index.ts` |
| Web, features | `features/today/today-frame.ts`, `ClassicTodayFrame.tsx`, `TodayFrame.tsx`, `TodayPage.tsx`; `features/today/atlas/` (`atlas-frame.ts`, `AtlasTodayFrame.tsx`, `atlas-frame.module.css`, `atlas-rail.ts`, `AtlasRail.tsx`, `atlas-rail.module.css`, `atlas-hero.ts`, `atlas-key-figures.ts`, `AtlasTodayHero.tsx`, `atlas-hero.module.css` and four test files); `features/settings/StylePreview.tsx`, `settings.module.css`, `StyleChoiceProvider.test.tsx`; `features/style-guide/today-hero-samples.ts` |
| Web, app and test support | `app/style-overrides.ts`, `app/settings-and-profile.test.tsx`, `apps/web/test/score-fixtures.ts` |

The progress file `docs/reports/0055-progress.md` was kept during the work and is now folded into this report and deleted.
