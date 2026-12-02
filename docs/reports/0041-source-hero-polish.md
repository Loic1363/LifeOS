# Report 0041 — Source hero polish: rings, vertical space, compact key figures, more records

## Status

Complete. The seven acceptance criteria are met. Read Finding 1 (why the rings were full) and Deviation 1 (the fill now plays once) first.

- **Where to look.** `docs/reports/0041-source-hero-polish/` holds 31 images.
  - Start with `before-source-default-dark-1920.png` and `after-source-default-dark-1920.png`.
  - Then `rings-firefox-before.png` and `rings-firefox-after.png`, then `after-hover-default-dark-1920.png`.
- **Rings.** In Firefox 161 the three rings were drawn full in every state. They now show their share in Firefox 161, Edge 158 (Chromium) and WebKit 27.2, in all four states:
  - while the first display of the day fills them, and after that fill;
  - on a later display;
  - under reduced motion.
- **Heights at 1920 × 1080**, the 0040 demo day with the browser and server clocks frozen:

  | Measure | 0.4.0 | 0.4.1 |
  |---|---|---|
  | Hero, band included | 691 px | 639 px (−52 px, −7.5 %) |
  | Key-figures band | 179 px | 119 px (66.5 %) |
  | Chart | 200 px | 224 px |
  | Change line to the top of the chart | 32 px | 16 px |
  | Change line to the first drawn mark | 52.5 px | 18.6 px |

  The main column went from 510 to 518 px: the chart is 24 px taller and the gap above it 16 px shorter. Firefox and WebKit measure 638 and 118.5 px.
- **Records.** At 1920 three of the six records fit, and the right column keeps the main column's height (518 px). At 1500 four fit. In one column the two most recent show.
- **Classic is unchanged.** I captured 24 pages before the first code change and again at the end, on the same data with both clocks frozen:
  - the pages: Today, Settings, Plans, Body, Calendar and the cards page of the style guide;
  - in both themes, at 1920 and 390 px.

  All 24 are identical to the pixel. Two baseline runs were identical too, so the comparison is exact.
- **Version.** Untouched, as you asked: no `package.json`, no changelog, no `npm run release`. The task is meant to be 0.4.1.
- **Your processes and data.**
  - Nothing listened on ports 4000, 4100, 5173, 5174, 5432 or 5433 at the start or at 15:55. Port 4000 was never queried, and `.env` was never opened or printed.
  - `lifeos` was not touched. `lifeos_test` was emptied by `npm run test:integration`, as always.
  - **Your `lifeos-postgres-1`.** It was stopped ("Exited (255)") when I started. I started it, and only it, for the integration tests, then stopped it with `docker stop`. It logged a fast shutdown and started its shutdown checkpoint, but Docker reports exit code 137 about 3 seconds later. The container has no custom stop timeout, so I can't explain this. PostgreSQL replays its write-ahead log on the next start, so committed data is safe, but expect a recovery message then. `lifeos-adminer-1` was not touched.
  - **Scratch database.** The demo data lived in my own scratch PostgreSQL container on 5433: the dump of 0040's seeded database, migrated to the current level. That container is removed. My API on 4100 and my Vite on 5174 are stopped.
  - **Your Firefox.** My first headless Firefox call, a `--screenshot` without its own profile, may have attached to the Firefox you had open. If a tab shows a local page called `ring.html` from my scratch folder, you can close it. Every later Firefox run used its own profile in my scratch folder.
  - **WebKit.** It was installed with Playwright inside my scratch folder only. Nothing was installed system-wide.

`docs/reports/0041-progress.md` was kept during the work. It is folded into this report (see "Phases") and deleted.

## Choices

The plan was approved with nine decisions. These are the points that could have gone another way during the work.

1. **The arc is an SVG attribute.** `RingGauge` puts `stroke-dashoffset = 100 − share` on the arc circle (`pathLength` 100). The `--ring-share` property and the `calc()` are gone. The fill keyframe (`from { stroke-dashoffset: 100 }`, no `to`) and the transition stay in the stylesheet, so the animation always ends on the attribute. `RingGauge` is used by the Source hero only.
2. **The chart's top room.**
   - The plot of `stacked-area-model` keeps only the room the end total needs: the tick height, the label gap and the dot radius, 22 px instead of 30.
   - The 8 % headroom above the highest total is gone, so the highest total touches the top of the plot.
   - `--chart-stacked-height` is 224 px (200 before). Only the Source hero uses this chart.
3. **The compact value uses `--text-term` (24/32).** This is the existing token closest to 24 px (decision 7), so no token was added. The label, unit, change and note are `--text-body` (13/20), and the lines have no gap between them.
4. **Compact is a density of `KpiCard`.** `density="compact"` is set only by the Source band. The default stays regular and Classic's DOM is unchanged.
5. **`DeltaText` has a third size, `body`** (13 px), for the change line of a compact figure.
6. **Week records are dated on the day the week reached its total**: the last run, or the last workout, of that week (approved in the plan). The running week is rounded to 0.1 m, as the running-week page does.
7. **The records list belongs to the Source hero.**
   - `features/today/source/source-records` builds it. It takes the two existing items from `recordHighlights` (Classic's list, unchanged) and adds the four new ones.
   - Every date goes through Classic's `recordDate`, now exported. A record set today therefore reads "Tue 1 Dec", like the others.
   - Same-day ties follow the list order: Longest run, Best sleep score in 30 nights, Lowest weight, Most steps in a day, Best running week, Most gym sessions in a week.
8. **How the records fit.**
   - `MilestoneCard` has `highlightsFit` (`all` by default, `space` in the wide Source hero).
   - In `space`, the records block takes the space left in the column with `contain: size`, so it never makes the column taller. The alcohol-free block and the milestone keep their natural size and are never clipped.
   - The new `ui/fitting` measures which rows end inside the block, first in a layout effect, then in a `ResizeObserver` callback under `flushSync`. Both run before paint.
   - The rows that do not fit get `visibility: hidden`. This removes them from sight and from the accessibility tree while keeping them laid out, which keeps the measurement stable.
   - When no row fits, the block and its "Records" heading are hidden.
9. **Week grouping for records.** Weeks are keyed by their ISO Monday, and ties go to the most recent record, as the two existing records do.

## Deviations

1. **The ring fill is held at its start while the first display waits for its data.**
   - Verification showed a double fill once the arc became an attribute. On the first display of the day, Today waits for its data (`data-entrance="wait"`). The share arrived during that wait, the arc's transition started filling, and then the entrance animation restarted the fill from empty. Edge, sampled frame by frame, reached half the ring before jumping back to empty.
   - While waiting, the arc now holds the fill animation paused at its start (`transition: none`), so the fill plays once. Edge and WebKit, sampled frame by frame, show a single fill.
   - A stylesheet test covers it.
2. **The band uses 12 px of padding, not the 16 px of the plan.** With 16 px the band was 127 px, 71 % of 0.4.0. With `--space-3` (12 px) above and below it is 119 px, 66.5 %.
   - The hover surface therefore hugs the figure 4 px above and below (`--space-1`) instead of 8, which keeps it 8 px inside the cell's top and bottom edges.
   - Beside the figure it hugs 12 px (8 px in the two-column layout). It is at least 28 px from the cell's left edge and 16 px from its right edge (12 px in two columns).
3. **The new integration test is in the interface layer** (`interface/records/records.integration.spec.ts`), because it checks the response mapping too.

## Findings

1. **Why the rings were full on the Pi.**
   - `stroke-dashoffset: calc(100 - var(--ring-share))` computes to a plain number. Chromium and WebKit accept that; Firefox does not once the variable is filled in. The value then falls back to `0`, and a zero offset draws the whole dash: a full ring.
   - Firefox 161 showed `0px` for every ring in every state (`rings-firefox-before.png`); Edge 158 and WebKit 27.2 drew them right. This is the only stylesheet of the application that used this pattern.
   - The 0040 screenshots were taken in Edge, which is why they looked right.
2. **On the demo day, the lowest weight is today's weight.** The record "Lowest weight 101 kg, Tue 1 Dec" repeats the "Weight 101 kg" key figure. A weight that keeps falling sets this record most days, much like the best score you left out. See Proposal 1.
3. **On a first load at 1920, the records painted two rows for a few frames before three.** This is most likely the web font arriving and narrowing the rows. It never showed more rows than fit.

## Part A — Rings

- `ui/RingGauge`: the arc is an attribute (Choice 1). While the entrance waits, the fill is held at its start (Deviation 1).
- **Tests:**
  - `ui/source-parts.test.tsx`: the arc for 34, 47, 3, 100 % and no value; no `stroke-dashoffset` declaration outside the keyframe, and no variable in a dash property; the wait hold.
  - `features/today/source/source-today.test.tsx`: with pillar shares like those read on the production device, each arc keeps the same length in each state: on a later display, while the first display plays and after it ends, and under reduced motion.
- **In the browsers:** the ring states in Firefox 161, Edge 158 and WebKit 27.2, before and after.

  | State | Firefox before | Firefox after | Edge after | WebKit after |
  |---|---|---|---|---|
  | After the fill of the first display | 0 0 0 (full) | 11 18 24 | 11 18 24 | 11 18 24 |
  | Later display | 0 0 0 (full) | 11 18 24 | 11 18 24 | 11 18 24 |
  | Reduced motion | 0 0 0 (full) | 11 18 24 | 11 18 24 | 11 18 24 |
  | While waiting for data | — | 100 (held empty) | 100 | 100 |

  The offsets are in px on a 100 scale, for the demo shares 89, 82 and 76 %. Edge and WebKit already drew 11, 18 and 24 in 0.4.0.

## Part B — Vertical space

- **The change line to the chart** is `--space-4` (16 px), the gap of the main column. Under the fresh-start note it is the same gap, since the note is the last line of the score block.
- **The chart** is 224 px high. Its top keeps 22 px for the end total and has no headroom, so the drawing starts 18.6 px under the change line.
- **Heights:** see "Status". In one column, at 1440 and 1280, the hero went from 1432 to 1320 px and the band from 337 to 217 px. At 390 the hero went from 1511 to 1390 px and the band from 464 to 355 px.
- **Tests:** `stacked-area-model.test.ts` (the top room, and the highest total touching the top) and `tokens.test.ts` (224 px).

## Part C — Compact key figures

- **Cells:** 12 px above and below (`--space-3`), 40 px on the left so the figures stay under the score, and five equal columns.
- **Text:** label, unit, change and note at 13 px; the value at 24 px.
- **Hover and focus:** a rounded surface (`--radius-lg`, `--color-surface-raised`, `--motion-fast`) as wide as the figure's widest line, inset from the cell edges (Deviation 2).
  - The focus ring follows the same shape.
  - The invisible button that opens the area page covers only that surface, so what lights up is what opens the page.
- **Band height:** 179 px → 119 px at 1920 (cells 178 → 118).
- **Tests:**
  - `ui/source-parts.test.tsx`: the compact density, the `body` change size, and a plain figure unchanged without a density.
  - `source-today.test.tsx`: five compact figures, each with its surface and button; Classic's figures stay regular.

## Part D — More records

### API and contract

`GET /api/records` gains four nullable fields. There is no best evolution score (decision 3).

| Field | Rule |
|---|---|
| `lowestWeight` `{ date, weightKg }` | The lowest weigh-in since the tracking start (all history when there is none); estimated weights are left out |
| `mostSteps` `{ date, steps }` | The Garmin day with the most steps, today included, over all history |
| `bestRunningWeek` `{ date, distanceM }` | Runs summed per ISO week over all history, dated on the week's last run |
| `mostGymSessions` `{ date, sessions }` | Workouts counted per ISO week over all history, dated on the week's last workout |

Ties go to the most recent record. `GetRecords` now also takes the gym repository. On the demo year the endpoint answered in 10 to 50 ms on this PC.

### Web

- **Order:** six records, the most recent first; the logging streak and the alcohol-free stretch never appear.
- **Two columns:** as many as fit under the milestone (Choice 8).
- **One column:** the two most recent (decision 2).
- **In the browser:**
  - No painted frame showed an overflowing row or a clipped block. This covers loading at 1920, 1500, 1440, 1280 and 390, and 13 resizes between the wide and one-column layouts.
  - Each frame was sampled after paint.
  - Firefox and WebKit show the same counts as Edge: 3 of 6 at 1920 and 4 of 6 at 1500, nothing clipped, and the right column the height of the main one.

### Tests

- **Domain:** `records.spec.ts`, 14 new cases: rules, ties, estimated weights, today counted, week dates and rounding.
- **HTTP:** `records.controller.spec.ts`, the empty answer and the four records through the API.
- **Fresh start:** `tracking-start.spec.ts`, the lowest weight from the start, while the steps, running and gym records keep the whole history.
- **Contract:** `records.spec.ts`, the full answer and the refusals.
- **Integration:** `records.integration.spec.ts`, the demo year in PostgreSQL gives exactly the records of the same use case in memory, and fits the contract.
- **Web:**
  - `ui/fitting/fitting-rows.test.tsx`: the fitting rule, the rows shown, nothing shown, measuring again on resize, and the default leaving every row unmarked.
  - `source-records.test.ts`: order, ties, no duplicate of the hero, the date of a record set today and one of another year, markers, and the one-column limit.
  - `source-hero.test.ts` and `source-today.test.tsx`: the Source records, and Classic's records unchanged.

## Checks

All run from the repository root on the final code. Lint and format:check were run again after the last change.

| Check | Result |
|---|---|
| `npm run build` | Passes (contracts, API, web, updater, release tool) |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Contracts: 26 files, 405 tests. API: 248 files, 3881 passed and 2 skipped. Web: 173 files, 3250 tests. Updater: 11 files, 199 tests. Release tool: 1 file, 18 tests. All pass. |
| `npm run test:integration` | 33 files, 365 tests, all pass |
| Classic before/after | 24 of 24 pages identical to the pixel (see "Status") |

0040 ended at 404 / 3865 / 3218 / 199 / 18 and 364 integration tests.

## Screenshots

`docs/reports/0041-source-hero-polish/`. All captures are of the 0040 demo day, Tuesday 1 December 2026 at 19:30, in Edge unless the name says otherwise.

| Image | What |
|---|---|
| `before-source-{default,default-dark}-{1920,1440,1280,390}.png` | The Source hero in 0.4.0: 8 images |
| `after-source-{default,default-dark}-{1920,1440,1280,390}.png` | The Source hero in 0.4.1: 8 images |
| `after-today-source-{default,default-dark}-{1920,390}-page.png` | Today, full page, 0.4.1: 4 images |
| `before-hover-default-dark-1920.png`, `after-hover-{default,default-dark}-1920.png` | The Weight figure hovered, before (the whole cell) and after (the hugging surface) |
| `rings-firefox-before.png`, `rings-firefox-after.png`, `rings-firefox-after-later-display.png`, `rings-firefox-after-reduced-motion.png` | The rings in Firefox 161 |
| `rings-edge-after.png`, `rings-webkit-after.png` | The rings after the fill in Edge 158 and WebKit 27.2 |
| `after-firefox-default-dark-1920.png`, `after-webkit-default-dark-1920.png` | The whole hero in Firefox and WebKit |

## Files

- **Added:**
  - Docs: `docs/specs/0041-source-hero-polish.md`, this report and its images.
  - API: `apps/api/src/interface/records/records.integration.spec.ts`.
  - Web: `apps/web/src/ui/fitting/{fitting-rows.ts, use-fitting-rows.ts, fitting-rows.test.tsx}` and `apps/web/src/features/today/source/{source-records.ts, source-records.test.ts}`.
- **Changed:**
  - Contracts: `records/records.ts` (+spec), `index.ts`.
  - API, records: `domain/records/records.ts` (+spec), `application/records/get-records.ts`, `interface/records/{records.module.ts, records-response.ts, records.controller.spec.ts}`.
  - API, fresh start: `application/fresh-start/tracking-start.spec.ts`.
  - Web, style: `tokens/scale.ts`, `tokens.test.ts`.
  - Web, ui: `RingGauge`, `charts/stacked-area-model.ts` (+test), `KpiCard`, `DeltaText`, `HighlightList`, `MilestoneCard`, `index.ts`, `source-parts.test.tsx`.
  - Web, features: `today/milestone.ts` (`recordDate` exported, unchanged), `today/source/{SourceTodayHero.tsx, source-hero.ts, source-hero.module.css, source-hero.test.ts, source-today.test.tsx}`, `style-guide/today-hero-samples.ts` (the new fields at `null`).
  - Web test fixtures (the four new fields at `null`): `test/fake-api.ts` and the tests `data/queries/server-state`, `today/TodayPage`, `today/day-list-page`, `today/day-list`, `today/milestone`.
  - Docs: `docs/architecture.md` ("The Source hero"; `GetRecords` and the tracking start) and `docs/design/visual-reference.md` ("Today, Source style").
- **Removed:** `docs/reports/0041-progress.md` (folded into this report).

## Phases

| Phase | Time | Content |
|---|---|---|
| 1 | 14:55–15:10 | Ring cause reproduced in Firefox; spec; scratch database from the 0040 dump; build; Classic baseline twice; Source baseline; rings in Firefox, Edge and WebKit |
| 2 | 15:10–15:14 | Rings: the attribute and its tests; checked in the three engines |
| 3 | 15:14–15:22 | Vertical rhythm, compact key figures, hover surface |
| 4 | 15:22–15:30 | Records API, contract, integration test |
| 5 | 15:30–15:45 | Records on the web, fitting, frame-by-frame checks |
| 6 | 15:45–15:57 | Firefox and WebKit checks, the wait hold of the fill, docs, checks, Classic comparison, screenshots, report |

## Proposals for later specs

1. **The lowest weight record when it is today's weight.** It repeats the Weight key figure most days while the weight falls (Finding 2). For example, it could be left out on the day it equals today's weigh-in, or replaced by the weight lost since the tracking start.
2. **The style guide sample with the new records.** The guide's Source hero shows two records, because the sample has no values for the four new fields.
3. **The entrance of Classic's progress bars.** Classic uses the same `wait` then `play` pattern. I did not check whether its bars also fill during the wait and then start again.
4. **Records on one line** (0040 Proposal 3), still open: "Best sleep score in 30 nights 88" wraps in the right column at 1920.

## Correction

The four points of the follow-up, on the same branch, with the same rules and the same frozen 0040 demo day.

1. **Lowest weight on the day it is set.**
   - The Source list leaves it out when its date is today, and the next record takes its place. Classic's list and the API are unchanged: `GET /api/records` still answers `lowestWeight`.
   - On the demo day the record is dated today, so it is gone. At 1920 the column now shows four records, against three before.
   - Tests in `source-records.test.ts`:
     - it is left out today, with the next record in its place, in both layouts;
     - it is back the next day, with its usual date.
   - Test in `source-today.test.tsx`: a lowest weight set today is not shown, and the next two records take the one-column list.
2. **Labels.** Source only; Classic keeps its own labels.
   - New: "Best sleep, 30 nights" and "Gym sessions, best week".
   - Unchanged: "Longest run", "Lowest weight", "Best running week" and "Most steps in a day". "Most steps in a day" fits on one line, so it stays.
   - Each of the six labels was measured with its demo value and date, in the real records list, at 1920 (list 311 px) and 1280 (list 918 px), in both themes. All are on one line; none wraps at 1280.
3. **Style guide.** The Source hero sample has values for the four new fields:
   - lowest weight 99.4 kg on 24 Nov;
   - most steps 21,430 on 18 Oct;
   - best running week 24.6 km on 15 Nov;
   - 4 gym sessions in the week of 8 Nov.

   At 1920 the guide's Source hero is wide (1342 px). Four of its six records fill the column and the last two are hidden, as on Today.
4. **`docs/ideas.md`.** The check of Classic's progress bars (Proposal 3) is under "Technical".

Also updated:

- `docs/architecture.md` and `docs/design/visual-reference.md`: the new labels and the today rule.
- `after-source-{default,default-dark}-{1920,1280}.png`, replaced.
- At 1920 the hero is still 639 px and the band 119 px. The right column is still 518 px, the height of the main one, and the last record ends exactly at its content edge (621 px). Nothing is clipped. At 1280 the two most recent records show.

### Checks

All run from the repository root on the corrected code.

| Check | Result |
|---|---|
| `npm run build` | Passes |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Contracts: 26 files, 405 tests. API: 248 files, 3881 passed and 2 skipped. Web: 173 files, 3253 tests (+3). Updater: 11 files, 199 tests. Release tool: 1 file, 18 tests. All pass. |
| `npm run test:integration` | 33 files, 365 tests, all pass |

### Your processes and data

- **Your `lifeos-postgres-1`.** I started it again for the integration tests, then stopped it. At that start, PostgreSQL replayed its log after the forced end reported above ("redo done", then "ready to accept connections"). This time I stopped it with a 30-second timeout. Its shutdown checkpoint took 8.6 s, it logged "database system is shut down", and it exited with code 0. That checkpoint time probably explains the earlier exit code 137. It is stopped, as it was before the task.
- **Scratch database.** My scratch database was recreated from the migrated 0040 dump for the captures, then removed.
- **Ports and other processes.** My API and Vite are stopped. Nothing listens on 4000, 4100, 5173, 5174, 5432 or 5433 (16:16). Port 4000 was never queried, and `.env` was never opened.

The files of the correction:

- `apps/web/src/features/today/source/{source-records.ts, source-records.test.ts, source-hero.test.ts, source-today.test.tsx}`
- `apps/web/src/features/style-guide/today-hero-samples.ts`
- `docs/ideas.md`, `docs/architecture.md`, `docs/design/visual-reference.md`
- the four screenshots, and this section.
