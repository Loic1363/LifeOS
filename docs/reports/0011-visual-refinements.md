# Report 0011 — Visual refinements and entry panel redesign

## Status

Complete. Every acceptance criterion is met. The plan was approved with six answers, all applied. The work ran in one session without a context reset, in eight phases (0 to 7), with `docs/reports/0011-progress.md` updated at the end of each phase; its content is folded into this report and the file is deleted.

## Results

### Checks

| Command                    | Result                                                   |
| -------------------------- | -------------------------------------------------------- |
| `npm run build`            | passes                                                   |
| `npm run lint`             | passes, no error and no warning                          |
| `npm run format:check`     | passes                                                   |
| `npm run test`             | contracts 5 files / 80 tests, api 39 / 658, web 34 / 686 |
| `npm run test:integration` | 3 files / 25 tests                                       |

Before the task: contracts 5 / 80, api 39 / 653, web 31 / 607, integration 3 / 25.

The production script is 639.91 kB (196.19 kB gzipped), down from 644.35 kB; the IBM Plex Mono files are gone from the build. The bundler still prints its notice about chunks over 500 kB.

### One typeface

- `@fontsource/ibm-plex-mono` is uninstalled from apps/web; `fonts.ts` loads Onest 400, 500 and 600 only.
- Tokens: `fontFamilies` has one entry, `sans` (Onest). The text style `labelMono` is replaced by `label` (Onest 12/16, weight 500, used in the muted colour) and `tick` (Onest 11/16, weight 400, always with tabular figures).
- Every former `--text-label-mono` use was replaced: section labels (sidebar groups, "This week", "Day", area pages, style guide group labels and token names) use `label`; chart ticks, reference and annotation labels, tooltip leads and the pill counts use `tick` with `tabular-nums`; record list dates use `label` with tabular figures; the folded technical details of the error page use `caption`.
- Test: `style/tokens.test.ts` "one typeface" checks that Onest is the only family, that no family, text style or `--font-*` / `--text-*` custom property matches `mono|plex|courier|consolas|menlo`, and that `label` is Onest 500 at 12 px.
- Search: no "Plex" and no "monospace" in apps/web (sources, tests, configuration, `package.json`, built files) except the test above. In the whole repository, IBM Plex Mono only remains in historical specs, reports and ADRs.

### Area markers

- New `AreaMarker` (ui): a solid rounded square, `sm` 10 px or `md` 12 px, radius 3 px, in the area accent or the neutral grey `#8a8a8a` (3:1 or more against the raised and canvas surfaces, tested).
- `AreaGlyph` is deleted; nothing in apps/web refers to it. The only Solar BoldDuotone icon left is the ghost of the state pages.
- Squares are used in: sidebar area rows (md), area page headers (md), day cards (top right, neutral for Mood and energy), KPI labels (Weight body, Alcohol drinks, Streak and Mood · Energy neutral, Drinks page statistics drinks), panel card headings in both panels (Mood and energy and Memo neutral), and the style guide. No chart legend exists in the app, so there was none to change.
- Solar Linear icons stay for Today, Style guide, Settings, arrows, close, add and the controls. The favicon and the brand mark are unchanged.

### Status headline (Body page)

`planHeadline(corridor, trend)` in `features/areas/body-view.ts`, from `status.position` and `trend.position` of `GET /api/weight-plan`. The API's corridor positions are already normalised: `behind` is above the slow curve and `ahead` below the fast one (inverted for a plan that gains weight). The first matching row wins (approved answer 3). Tested for all twelve combinations in `body-view.test.ts`:

| Corridor | Trend ahead | Trend on track | Trend behind | No trend |
| --- | --- | --- | --- | --- |
| inside | On track (positive) | On track (positive) | Slowing down (neutral) | Not enough data (neutral) |
| above the slow curve | Catching up (neutral) | Catching up (neutral) | Behind plan (negative) | Not enough data (neutral) |
| below the fast curve | Faster than planned (neutral) | Faster than planned (neutral) | Faster than planned (neutral) | Faster than planned (neutral) |

Without a plan the headline stays "No weight plan". The tone colours the headline text only, through `--color-headline-positive` (#177245), `--color-headline-negative` (#b42318) and `--color-headline-neutral` (near black), each at 4.5:1 or more on a raised card (tested). With the demo data the Body page reads "On track" in green.

### Entry panel

Rebuilt after `docs/design/target/entry-panel.png`; see `entry-panel-vs-target.png`.

- **Header:** previous arrow, the date ("Fri 13 Nov") with "Today", "Yesterday" or "N days ago" under it, next arrow, the save status as a coloured dot with its text, close.
- **Cards:** each section is a card with its square, its title and a one-line summary on the right:
  - Body: "Last weigh-in Thu · 101.2 kg", or the date ("5 Nov") beyond six days, or "No earlier weigh-in".
  - Drinks: "2 L water · 4 cups · 99 cl beer", empty without drinks.
  - Evening: "Belongs to the day it starts", as in the image.
- **Body:** a large weight field with "kg", and "−0.2 kg since Thu" beside it once the weight is a number and an earlier weigh-in exists.
- **Drinks:** two groups, "Every day" (water, coffee, soda) and "Alcohol" (beer, wine, spirits), two tiles per row and one per row on narrow screens.
  - A tile shows the name, the day's total under it (only when above zero), the counter and the size pills.
  - Size pills: water 25 cl, soda 33 / 25 cl, beer 50 / 33 / 25 cl, wine 12.5 cl, spirits 4 cl; coffee has none. A single size is a static pill; several sizes are a choice with the unit on the last pill ("50", "33", "25 cl") and the full size as each pill's accessible name.
  - A tile with any quantity takes the drinks tint and its tint line.
  - The ABV is an underlined value at the right of the pill row, edited in place: Enter or leaving the field commits, Escape cancels without closing the panel, and an invalid value shows "Enter a number" and disables +.
  - Servings at another ABV appear inside the tile as compact rows with their own − and +.
- **Alcohol line:** under the alcohol tiles, "Today 3.9 units · 426 kcal" and "This week 3.9 of 14 units" (or "· No limit set"). The kilocalories are the new `alcoholicKcal` of the day totals (approved answer 4).
- **Evening:** a large segmented control "Went out" / "Stayed in", unanswered by default, cleared by choosing the active answer again. Then the description, then Start and End side by side. "Ends next day" is shown as before.
- **How do you feel?:** Mood and Energy as five large buttons each, with "Low" and "High" under the scale. Choosing the active value again clears it.
- **Memo:** a card with a neutral square, with the counter near 2000 characters as before.
- **Footer:** "Changes save automatically" and a black "Done" button that flushes pending changes, then closes and returns the focus to the trigger.
- **Behaviours of Task 0005 kept and still tested:** autosave in one request per burst, save status with retry, field errors under their field or row, focus trap, Escape, the + and − keys on a focused tile (now stopped at the nearest row, so a nested row never also changes its tile), grouped servings, previous and next day without reaching the future, saving the day being left, focus back to the trigger.
- **Layout:** at 390×844 the document and the panel are exactly 390 px wide.

### Typical day: 10 interactions

Asserted by "the typical day is entered in 10 interactions and saved as one grouped day" in `EntryPanel.test.tsx`. The panel opens with the weight field focused, choosing "Went out" focuses the description, and autosave saves the day without "Done":

1. Type the weight `82.45`.
2. Click + on Beer.
3. Click + on Beer.
4. Click + on Beer.
5. Click + on Coffee.
6. Click + on Coffee.
7. Click "Went out".
8. Type the description.
9. Click Mood 4.
10. Click Energy 3.

The saved day holds the weight, coffee × 2, beer 50 cl 5 % × 3 as one grouped serving, the evening with its description, mood 4 and energy 3 (5.9175 units).

### Goals panel

The same family as the entry panel:

- **Header and footer:** the title "Goals" with the save status dot and close; the footer with "Changes save automatically" and "Done".
- **Cards:** four cards with their square and a live summary:
  - Alcohol (drinks): "14 units a week", or "No limit set".
  - Running (activity): "20 km a week", or "Not set".
  - Weight plan (body): "101 → 80 kg by Nov 2027", "Target 80 kg" or "Not set".
  - Weekly weight change (body): "−0.4 kg/week", or "Not set".
- **Fields:** roomy fields with their labels above. Autosave, field errors and the held-back target date are unchanged.

### alcoholicKcal (API and contracts)

`DayTotals` gains `alcoholicKcal`: the kilocalories of the servings containing alcohol, rounded to 6 decimals like the other kilocalories. `containsAlcohol` and `alcoholicKcal` moved from `domain/day/drink-statistics.ts` to `domain/day/day-totals.ts`, which the statistics now import. Tests:

- 3 × 50 cl beer with a soda and coffees gives 645 kcal of alcohol out of 784.92 kcal.
- Beer and wine give 815 kcal; soda and coffee alone give 0.
- `containsAlcohol` is true for a beer and false for a soda and a coffee.
- The empty day has `alcoholicKcal: 0`.
- `GET /api/days/:date` returns 645 for 3 × 50 cl beer.
- The agreement test checks that the contract's `dayTotalsSchema` and the domain's `dayTotals` carry the same fields, `alcoholicKcal` included.

### Screenshots

In `docs/reports/0011-visual-refinements/`, taken with headless Microsoft Edge 157 against `lifeos_test` seeded with the demo generator:

| File | Content |
| --- | --- |
| `entry-panel-filled-1920.png` | Entry panel over Today, 1920×1080, Fri 13 Nov filled |
| `entry-panel-empty-1920.png` | Entry panel, 1920×1080, Thu 12 Nov empty ("Yesterday") |
| `goals-panel-1920.png` | Goals panel over the Body page, 1920×1080 |
| `today-1920.png` | Today, 1920×1080 |
| `body-1920.png` | Body, 1920×1080, headline "On track" in the positive tone |
| `entry-panel-mobile.png` | Entry panel at 390×844 |
| `entry-panel-vs-target.png` | The panel column of `docs/design/target/entry-panel.png` beside the built panel at full height, same day, mood 2 and energy 4 |

Remaining visible differences with the target: the weight shows as typed ("101", the target shows "101.0"); the steppers, tiles and pills are slightly more compact; the data differ (last weigh-in, 426 kcal for 99 cl of 5 % beer).

### Style guide

- Typography: Onest only, with the `label` and `tick` styles in the type scale.
- Colors: the new groups "Status headline tones" and "Neutral area marker", plus the tint line of each area.
- Components: AreaMarker in both sizes, for six areas and neutral; the sidebar sample with squares.
- Entry controls, rewritten:
  - panel cards with summaries
  - drink tiles: empty with one size, filled with the tint, pills and ABV in place, a row at another ABV, refused ABV
  - ScoreScale, the large segmented control, display and roomy fields
  - StatusNote with icons and with a dot
  - a sample panel with its footer
- Cards: a new "Status headline" group with the three tones.

The style-literal guard passes, and `routes.test.tsx` checks the squares, the tones and the new controls.

### Documents

Compared programmatically with the spec:

- ADR-0014 is identical to its block.
- The status lines of ADR-0008 and ADR-0012 are exactly the given sentences, and nothing else in those files changed.
- `visual-reference.md`:
  - The Typography and Icons texts are exact.
  - The Layout and Cards replacements of approved answer 6 are applied.
  - "## Target layouts" is appended, with one sentence per image.

### Other criteria

- **Comments:** none in hand-written files. A scan for `//` and `/*` only matches the glob pattern of the style-literal test.
- **Git:** no Git command was run.
- **Dependencies:** the only dependency change is the removal of `@fontsource/ibm-plex-mono`.
- **Tool references:** no instruction file addressed to development tools, and no file mentions the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format`, `format:check`, `test`, `test:integration`, and per workspace `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`.
- `npm uninstall @fontsource/ibm-plex-mono -w @lifeos/web`.
- Verification:
  - Private API: `node dist/main.js` in `apps/api`, with `API_PORT=3100` and `DATABASE_URL` pointing to `lifeos_test`.
  - Private web server: `npx vite --port 5174 --strictPort` in `apps/web`, with `API_PORT=3100`.
  - Node.js scripts outside the repository:
    - seed `lifeos_test` with the demo generator through `PUT /api/days/:date` and `PUT /api/goals`
    - drive headless Microsoft Edge 157 (`EdgeCore\157.0.4341.46`) through its DevTools protocol for the screenshots and measurements
    - compose the comparison image from an HTML page
- At the end:
  - `lifeos_test` was cleared (367 days written empty, goals reset): it holds no logged day and no goal.
  - Both private servers were stopped; nothing listens on 3100 or 5174.
  - The web server already on 5173 was not touched. Nothing listens on 3000.
  - The database containers are running.

## Changes

### Documents and dependencies

- `docs/specs/0011-visual-refinements.md` (verbatim, with the approval).
- `docs/design/target/today-layout.png` and `entry-panel.png` (renamed from `maquette-A-v2-cible-today.png` and `maquette-panneau-saisie.png`, approved answer 1).
- `docs/decisions/ADR-0008-icon-family.md` and `ADR-0012-typeface.md` (status lines), `ADR-0014-area-markers-and-single-typeface.md` (new).
- `docs/design/visual-reference.md`.
- `apps/web/package.json`, `package-lock.json`.

### Contracts and API

- `packages/contracts/src/day/day.ts`: `alcoholicKcal` in `dayTotalsSchema`.
- `apps/api/src/domain/day/day-totals.ts` (`containsAlcohol`, `alcoholicKcal`, `DayTotals.alcoholicKcal`) and `day-totals.spec.ts`.
- `apps/api/src/domain/day/drink-statistics.ts` and `drink-statistics.spec.ts`: the two functions are imported from day-totals.
- `apps/api/src/interface/day/day-response.ts` and `day.controller.spec.ts`.
- `apps/api/src/interface/contracts-agreement.spec.ts`: the day totals fields.

### Web

- **Style:**
  - `tokens/scale.ts`: one family, `label`, `tick`; radii `xl` 12 and `marker` 3; sizes `panel` 560, `markerSm` 10, `markerMd` 12, `controlLg` 40, `controlDisplay` 56, `scoreButton` 40, `weightField` 120, `inlineField` 64, `statusDot` 6; opacity `glyphSecondary` removed.
  - `tokens/theme.ts` and `themes/light.ts`: `marker.neutral`, `headline` tones, per-area `tintLine`.
  - `fonts.ts`, `index.ts`.
  - `format/date-time.ts`: `formatDayDistance`. `format/quantities.ts`: `formatKilometres`.
  - Tests.
- **UI:**
  - New: `AreaMarker`, `ScoreScale`, `InlineNumberEdit`.
  - Deleted: `AreaGlyph`.
  - Changed:
    - `PanelSection`: card with marker, summary and a `card-header` part.
    - `SidePanel`: footer, white header, canvas body.
    - `TextField`: width `weight`; scale `roomy` and `display`.
    - `ChipGroup`: accessible labels; a single option is a static pill.
    - `SegmentedControl`: size `large`.
    - `CounterRow`: `tile` density, `highlight`, `extra`; keys stop at the nearest row.
    - `StatusNote`: `dot` indicator.
    - `EntryCard`: always a square; `icon` removed.
    - `KpiCard`: `marker`.
    - `Sidebar`: lead box; `index.ts`.
    - CSS of charts, `ChipGroup`, `RecordList`, `StatePanel`.
  - Tests: `panel-controls.test.tsx` (new), `controls.test.tsx`, `cards.test.tsx`, `entry-controls.test.tsx`.
- **Features:**
  - `daily-entry/`:
    - `EntryPanel.tsx` (`EntryContext`), `DrinksSection.tsx`, `EveningSection.tsx`, `entry-summaries.ts` (new), `drink-catalog.ts` (groups), `drink-lines.ts` (`usualSize`), `entry-panel.module.css`.
    - Tests: `EntryPanel.test.tsx`, `entry-summaries.test.ts` (new), `drink-lines.test.ts` (new).
  - `goals/`: `GoalsPanel.tsx`, `goals-summaries.ts` (new), `goals-panel.module.css`, `goals.test.tsx`.
  - `areas/`: `body-view.ts` (`planHeadline`, `headlineTone`), `PlanStatusCard.tsx` (extracted from `BodyPage.tsx`), `BodyPage.tsx`, `DrinksPage.tsx`, `GarminPage.tsx`, `SocialPage.tsx`, `areas.module.css`, `body-view.test.ts`, `area-pages.test.tsx`.
  - `today/`: `TodayPage.tsx` (panel context, no smile icon), `day-kpis.ts` (markers), `day-view.test.ts`, `today.module.css`.
  - `autosave/SaveStatusNote.tsx`: indicator.
  - `style-guide/`: `EntrySection.tsx`, `CardSection.tsx`, `ComponentSection.tsx`, `ChartSection.tsx`, `ColorSection.tsx`, `ScaleSections.tsx`, `style-guide.module.css`.
- **App:** `AppSidebar.tsx`, `routes.test.tsx`.
- **Test support:** `test/fake-api.ts` (`alcoholicKcal`).

### Phases

0. Spec, images, ADRs.
1. `alcoholicKcal`, tokens, font removal.
2. ui layer.
3. Status headline.
4. Entry panel.
5. Goals panel.
6. Style guide and documents.
7. Verification and report.

## Deviations

1. **Target image names (approved answer 1).** The images arrived as `maquette-A-v2-cible-today.png` and `maquette-panneau-saisie.png`. They are renamed to `today-layout.png` and `entry-panel.png` and referenced by those names.
2. **visual-reference.md, Layout and Cards (approved answer 6).** "monospace label" became "small Onest label in the muted colour", and "the area glyph" became "the area square". The literal replacement makes the Layout sentence read "titled by a small, muted, small Onest label in the muted colour"; nothing else was touched (see Proposal 3).
3. **Unknown corridor.** When a plan exists but the latest weight has no corridor position (no weight inside the plan period), the headline follows the trend alone: ahead or on track → "On track", behind → "Behind plan", no trend → "Not enough data". Tested.
4. **"Today" under the date** is measured from the API's default day, which the Today page already treats as today. Between 00:00 and 05:00 the previous calendar day therefore reads "Today".
5. **A tile opens on the size the day already uses.** When the day holds servings of a type at the current ABV, the tile preselects the size with the most servings; otherwise the default size. Without this, a day with 3 × 33 cl beer opened on 50 cl with the counter at 0 under a total of 99 cl. The target shows 33 selected with 3. Tested. The typical day is unaffected.
6. **Live figures of the alcohol line** come from the saved day and the week progress of the API, so they follow the counters after each autosave (about a second), instead of duplicating the unit calculation in the browser. "This week" is the ISO week of the edited day, up to that day, as on Today.
7. **Pills.** Only the last size of a type carries its unit ("50", "33", "25 cl"), as in the target; each pill's accessible name is the full size. A type with one size shows one static pill instead of a one-option choice.
8. **Coffee in the drinks summary** reads "4 cups" without a type name, as in the target.
9. **Evening description.** Its label is hidden, as in the target, with the placeholder "What, where and with whom"; the counter near 120 characters is shown as the field's hint, under the field.
10. **Panel width** is 560 px instead of 480 px, so that two tiles fit side by side, close to the target's proportions.
11. **Card header element.** The card header is a `div` with `data-part="card-header"`. A `header` element there would count as a page banner for assistive technology and tests.
12. **PlanStatusCard** is extracted from the Body page so the style guide can show the three tones. The style guide reuses a feature component, as it already does with the error pages (Report 0009, Deviation 14).
13. **Domain move.** `containsAlcohol` and `alcoholicKcal` moved from the drinks statistics to the day totals, to avoid a circular import. The statistics use them unchanged.
14. **The test database was wiped mid-verification.** `npm run test:integration` uses `lifeos_test` and emptied it while the screenshots were pending; I seeded it again before taking them. `db:seed` refuses databases ending in `_test`, so seeding went through `PUT` requests with the demo generator, outside the repository, dropping null fields as in Report 0009.

## Proposals for later specs

1. Split the bundle (style guide, area pages) to return under 500 kB; it is 640 kB.
2. `useDayEntry` computes each edit from the rendered draft. Two edits inside the same JavaScript task (impossible by hand, possible from a script) keep only the last one. Applying edits to the latest draft would make it robust.
3. Rephrase the Layout sentence of `visual-reference.md` ("a small, muted, small Onest label in the muted colour").
4. Show the weight with one decimal once typed ("101.0"), as in the target, if that is the wanted reading.
5. A script that seeds the test database with the demo data through the use cases, and integration tests that use their own database, so live checks are not wiped by `test:integration`.
6. Use an en dash in time ranges ("19:30–23:45"), still pending from Reports 0007 and 0009.

## Open questions

1. Is preselecting the size already in use (Deviation 5) the behaviour you want, rather than always the default size?
2. Should "Today" under the date follow the calendar day instead of the API's default day between 00:00 and 05:00 (Deviation 4)?
