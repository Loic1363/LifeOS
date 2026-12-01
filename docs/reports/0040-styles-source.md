# Report 0040 — Styles: a "Style" setting beside the theme, and the "Source" style with a new Today hero

## Status

Complete. The seven acceptance criteria are met. Read Deviation 1 (the Source hero follows its own width) and Finding 1 (Classic does not fit a Compare pane of the style guide) first.

- **Where to look.** `docs/reports/0040-styles-source/` holds 23 images. Start with `today-source-default-dark-1920.png` (the whole page) and `today-source-default-dark-1920-hero.png` (the hero alone), to set beside `docs/design/references/0040-today-hero-source.png`. Then `source-default-dark-1920-tooltip.png`, `source-default-dark-1920-ring-health.png` and `menu-style-chooser-default-dark-1920.png`.
- **Classic is unchanged.** Today, Plans, Body, Calendar and the cards page of the style guide were captured in both themes at 1920 and 390 px before the first code change and again at the end, on the same data with the browser and server clocks frozen:
  - Today at 390 px and the Plans, Body and Calendar pages are identical to the pixel.
  - Today at 1920 differs by 7 pixels (Default) and 5 pixels (Default Dark), each by one colour level on an antialiased rounded corner.
  - The cards page differs only in the guide's section menu, which gained "Today hero".
  - Settings is taller because Appearance has the new Style group, which the spec asks for.
- **Version.** Nothing is versioned: `npm run release` was not run, as you asked. This task is meant to be 0.4.0.
- **Your processes and data.**
  - Nothing listened on port 4000 or 5173 at 18:37, and nothing does at 19:24. Port 4000 was never queried. `.env` was never opened or printed.
  - `lifeos` was not touched. `lifeos_test` on your development server was emptied by `npm run test:integration`, as always.
  - Docker Desktop was not running at the start. I started it and then started your development containers with `npm run db:up`, so `lifeos-postgres-1` and `lifeos-adminer-1` are running now. Stop them with `npm run db:down` if you want them off.
  - The demo data lived in a scratch PostgreSQL container of mine on 5433, now removed. My API on 4100 and my web server on 5174 are stopped, and no headless browser of mine is left.

`docs/reports/0040-progress.md` was kept during the work. It is folded into this report (see "Phases") and deleted.

## Choices

The plan's choices were approved, with your eight answers. These are the points that could have gone another way during the work.

1. **The overrides of a style live in the App layer.** `app/style-overrides.ts` lists them: `source: [overrideOf(TodayHero, SourceTodayHero)]`.
   - The style layer only knows a style's id and label (`style/interface-styles/*.ts`, registered by a glob like the themes), because it may not import components.
   - `defineOverridable(name, Classic)` in `ui/interface-style` makes a component overridable. It renders the override of the active style if there is one, and the Classic version otherwise.
   - `overrideOf` is typed, so an override must take exactly the props of its Classic version.
   - A test checks that every style named in the overrides exists, that Classic has none, and that no component is overridden twice by the same style.
2. **The local copy of the style has its own key.** The plan put the style into the theme's first-paint record. It is kept under `lifeos.first-style` instead, written by the style provider alone, so a theme save and a style save never overwrite each other's copy.
   - The theme record `lifeos.first-paint` and the script in `index.html` are unchanged, so a copy written by 0.3.1 stays valid.
   - When the theme copy exists but the style copy does not (the first load after the update), the page waits for the settings answer once, 1.5 s at most, as it does for the theme on a new browser.
3. **The arrow keys choose in the menu chooser.** The plan said the arrows move between the cards and Enter chooses. The chooser uses the same native radio cards as Settings → Appearance, where the arrows already choose; I kept that behaviour so both places act the same.
   - A click or an arrow applies and saves the choice at once, and the chooser stays open on the new choice.
   - Escape goes back to the menu with the focus on the row it came from; Tab or a press outside closes the menu.
4. **The key figures open their area with an invisible button over each figure.** A KPI card holds headings and paragraphs, which a button may not contain. Each figure therefore keeps its card and gets a button stretched over it, named for example "Sleep score: open Sleep". It calls the page's existing `onOpenArea`, as the arrows of the day list do. Hover and keyboard focus give the figure the sheet surface.
5. **The "Alcohol this week" figure keeps its third line** ("1 of 5 alcohol-free days"). The reference has no such line, but the spec says the figures are "as today".
6. **Week labels in the tooltip** read "23 Nov – 29 Nov", from the Monday of the ISO week to the date of that week's score (today, for the current week).
7. **Round steps.** At most three gridlines, on the smallest step out of 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500 and 1000 that gives three or fewer. For example 307 gives 100, 200, 300; 830 gives 250, 500, 750; 1000 gives 500, 1000.
8. **The pillar change** is a pillar's whole points minus its whole points 30 days earlier, from the same two scores that give the total change. The three changes therefore add up to the total change (a test checks it).
9. **Ties for the biggest gain** go to Health, then Social, then Learning, the order of the rings.
10. **The criteria popover of a ring is the panel of the Classic pillars.** `ProgressBreakdownPanel` was exported from `ui/charts/ProgressBar` and is reused, so it looks and reads the same.

## Deviations

1. **The Source hero lays itself out from its own width, not from the window.**
   - The approved layout keyed the one-column version to the window's width class. In the style guide's Compare panes that broke the hero, the same trap the day list met in task 0039.
   - The hero now measures itself: two columns from 1200 px of its own width, one column below, and 20 px margins with two figures a row below 640 px.
   - Two size tokens were added for this, `--size-hero-wide` and `--size-hero-narrow`.
   - On Today this matches the plan at 1920 (sheet 1624 px, wide) and at 390 (sheet 358 px, narrow). Between them the switch happens at the sheet's width rather than at the window's.
2. **The style guide shows both heroes one after the other**, in the theme chosen in the guide, rather than side by side. Each sheet is wider than half the guide. "Both themes" is the guide's theme selector; the two screenshots `guide-today-hero-default-1920.png` and `guide-today-hero-default-dark-1920.png` show it.
3. **More tokens than the plan listed.**
   - `--proportion-choice-compact` (0.6): the menu chooser draws the Settings previews at that zoom.
   - The hero span sizes of Deviation 1.
   - The rest are as planned: `--motion-count-up` and `--motion-ring-fill` (700 ms); `--ease-decelerate` and `--ease-standard`; `--opacity-layer-fill` (0.22) and `--opacity-layer-dimmed` (0.2); `--chart-ring-diameter` (80 px), `--chart-ring-stroke` (8 px), `--chart-stacked-height` (200 px), `--chart-end-dot-radius` (4 px) and `--chart-progress-height-thick` (6 px); `--color-surface-band` (`#1a1a1a` in Default Dark, halfway between the sheet and the page as in the reference; `#fafafa` in Default).
4. **`first-theme.ts` became `first-appearance.ts`**, which returns both the theme and the style. Its test file was replaced the same way.
5. **Rule 12.** Phase 7 was not closed in the progress file before this report: the report is the last action of that phase.

## Findings

1. **Classic does not fit a Compare pane of the style guide.**
   - Classic's sheet follows the window's width class, so in a half-width pane its columns overlap.
   - Shown in the guide, the Classic hero is correct only at the full width of the guide (the single-theme view). The section says so.
   - Fixing it would mean changing Classic's layout rules, which this task must not do. It is listed under "Proposals".
2. **Today at 1920 in the pixel comparison.** 12 pixels over both themes, each one colour level apart (for example 253 against 252), on the antialiased corners of the day-list sheet and of three "Done" buttons. The stylesheets now load in a different order (new modules), which can shift the rasterisation of a rounded corner by one level. Nothing visible changed.

## Part A — Styles

| Where | What |
|---|---|
| Database | `app_settings.style_id`, 40 characters at most, `classic` by default; migration `20261201180000_interface_style`. Every existing installation is on Classic after it. |
| API | `Settings` holds `themeId` and `styleId`. `PUT /api/settings` takes either or both and keeps the other: `ChangeSettings` loads, merges, validates and saves. An empty body is refused ("must hold a theme, a style or both"). `db:seed` puts the style back to Classic. |
| Contracts | `settingsSchema` answers `{ themeId, styleId }`; `settingsInputSchema` takes either or both. |
| Web, style | `style/interface-styles/classic.ts` and `source.ts`; `interface-style-registry.ts` (slug ids, Classic first and the fallback, duplicates and a missing Classic refused); `first-paint.ts` (`lifeos.first-style`). |
| Web, ui | `ui/interface-style` (`InterfaceStyleProvider`, `useInterfaceStyleId`, `defineOverridable`, `overrideOf`); `ui/ChoiceCards` (the cards of Appearance, moved out of `settings.module.css` with the same rules; `compact` for the menu); `UserMenu` (rows "Theme: Default Dark ›" and "Style: Classic ›", each opening its chooser in place, with a back row). |
| Web, features | `use-setting-choice` (save, local copy, the API winning over the copy, the earlier value put back on failure), shared by `ThemeChoiceProvider` (same public API as before) and the new `StyleChoiceProvider`; `StylePreview`; `appearance-choosers`. Settings → Appearance has two groups, "Theme" and "Style", and names a stored style that is not installed, as it does for a theme. |
| Web, app | `first-appearance.ts` picks the theme and the style before the first render; `main.tsx` waits for it, so the other style is never painted. `App` nests `StyleChoiceProvider` inside `ThemeChoiceProvider`. |

## Part B — The Source hero

`features/today/TodayHero` is the overridable top block of Today. `ClassicTodayHero` is the former markup of `TodayPage`, moved without a change. `features/today/source/SourceTodayHero` is its Source version. "This week", the day list and the entry panel stay in `TodayPage` and are shared by both styles; a test renders both styles and finds those two sections identical, generated ids aside.

| Part | Built |
|---|---|
| Sheet | Main column and the right column of Classic's width (`--size-sheet-aside`), one vertical hairline. The right column has no other line. The figures sit on a band of `--color-surface-band` with a hairline on its top edge and no line between them. 40 px margins on every side; five equal columns over the full width, the first starting under the score. |
| Score | Classic's score size, "/ 1000", then "↗ +93 in 30 days · biggest gain Learning +112" (seeded data; the guide sample reads "+141 in 30 days · biggest gain Health +63"). The gain is left out when no pillar rose. The fresh-start note stays under the line while it applies. |
| Rings | Health, Social, Learning; 80 px, 8 px stroke, in the area colour (Health in the Body colour), the rounded share inside, the name and "points / maximum" beside. A pillar without a source reads "Not tracked yet" with an empty ring. |
| History | `ui/charts/StackedAreaChart` with the model `stacked-area-model`: Health at the bottom, then Social, then Learning; a light fill and a solid line per layer; round gridlines, dotted; month labels; a dot in the primary text colour and the current total at the end. It spans the main column, its value labels starting under the score. |
| Right column | The alcohol-free timer of Classic; `MilestoneCard` with `track="thick"` (6 px in the colour of its marker) and `separated={false}`; the records without "Longest logging streak". |
| Key figures | The figures of Classic minus the streak: weight, sleep score, steps, resting heart rate, alcohol this week. |
| Markers | `MarkerShapeProvider` turns every marker inside the hero into a round dot; the day list keeps its squares. |

### Data

- `GET /api/score/history` gives each week `pillars: [{ key, points }]`, with the same rounding as the total, which they add up to.
- `GET /api/score` gives each pillar `change`. Both were approved in the plan.

## Part C — Motion

- **On the first display of Today each day**, as the Classic entrance: the score counts up from 0 (`useCountUp`, `--motion-count-up`, `--ease-decelerate`) and the rings fill (`--motion-ring-fill`). The final score is in the page at once for a screen reader; the counting digits are hidden from it.
- **Chart.** A dashed vertical line and a tooltip (week, total, each pillar with its dot) follow the pointer. With the keyboard the chart is a slider: focus reads the last week, and the arrows, Home and End move week by week. Its spoken value is the tooltip's text.
- **Rings.** Hover or focus dims the other layers and the end total to `--opacity-layer-dimmed`, over `--motion-fast` with `--ease-standard`, and opens the criteria popover. Leaving or blurring restores the chart; Escape closes the popover.
- **Key figures.** Hover or focus gives the sheet surface; a click opens the area page.
- **Reduced motion.** The entrance rests, so there is neither count-up nor fill. `useCountUp` also checks the media query itself. Transitions are already set to zero by `global.css`.
- **Tests:**
  - first display of the day plays;
  - a later display rests;
  - reduced motion rests even on the first display;
  - the count-up reaches its value within its duration and never under reduced motion;
  - the focus of a ring isolates and explains like hovering;
  - the chart is read from the keyboard.

## Style guide

`/style-guide/today-hero`, between "Cards and sheets" and "Day list": the Classic hero, then the Source hero, from one sample day modelled on the reference (`features/style-guide/today-hero-samples.ts`). See Deviation 2 and Finding 1.

## Checks

All run from the repository root at the end, on the final code (only the contracts test of Choice 8 was rewritten after the first run, to satisfy lint, and its 404 tests were run again).

| Check | Result |
|---|---|
| `npm run build` | Passes (contracts, API, web, updater, release tool) |
| `npm run lint` | Passes, after fixing one unnecessary assertion in `StylePreview.tsx` and one unused variable in `score.spec.ts` |
| `npm run format:check` | Passes |
| `npm run test` | Contracts 26 files, 404 tests. API 248 files, 3865 tests passed and 2 skipped. Web 171 files, 3218 tests. Updater 11 files, 199 tests. Release tool 1 file, 18 tests. All pass. |
| `npm run test:integration` | 32 files, 364 tests, all pass |
| Classic before/after | See "Status"; the scripts and both sets of captures are in my scratch folder, not in the repository |

New or rewritten tests, by subject:
- **Settings:** domain, merge, controller, repository, migration, contracts and their agreement with the API.
- **Score:** pillar change and pillar points per week (unit and on a year of demo data).
- **Style layer:** registry, style copy, easing helper, new tokens, band surface.
- **Overrides and choosers:** override and fallback, `StyleChoiceProvider`, the menu choosers, Settings → Appearance with styles, the theme pickup in the menu.
- **Source hero:** stacked chart model and component, ring gauge, marker shape, milestone options, count-up, Source view model, the Source page.
- **Style guide:** the section and its menu.

## Screenshots

`docs/reports/0040-styles-source/`. All captures are of the seeded demo day, Tuesday 1 December 2026 at 19:30.

| Image | What |
|---|---|
| `today-{classic,source}-{default,default-dark}-{1920,390}.png` | Today, full page: 8 images |
| `…-hero.png` beside each | The top sheet alone: 8 images |
| `source-default-dark-1920-tooltip.png` | The tooltip of the week of 21 to 27 September |
| `source-default-dark-1920-ring-health.png` | Health hovered: its criteria, the other layers dimmed |
| `menu-style-chooser-default-dark-1920.png`, `menu-theme-chooser-default-390.png` | The choosers of the profile menu |
| `settings-appearance-default-1920.png` | Appearance with Theme and Style |
| `guide-today-hero-{default,default-dark}-1920.png` | The style guide section in both themes |

## Files

- **Added:**
  - `docs/specs/0040-styles-source.md`, `docs/decisions/ADR-0036-styles.md`, this report and its images.
  - API: the migration `20261201180000_interface_style`; `interface-style-migration.integration.spec.ts`.
  - Style layer: `style/interface-style-registry.ts`, `registered-interface-styles.ts`, `interface-styles/{classic,source}.ts`, `interface-styles.test.ts`, `motion/cubic-bezier.ts` (+test).
  - UI layer: `ui/interface-style/` (+test), `ui/ChoiceCards/`, `ui/RingGauge/`, `ui/charts/stacked-area-model.ts` (+test), `StackedAreaChart.tsx` and its stylesheet, `ui/motion/use-count-up.ts` (+test), `ui/source-parts.test.tsx`.
  - Features: `features/settings/{use-setting-choice.ts, StyleChoiceProvider.tsx (+test), StylePreview.tsx, appearance-choosers.tsx}`; `features/today/{today-hero.ts, ClassicTodayHero.tsx, TodayHero.tsx}`; `features/today/source/` (5 files); `features/style-guide/{TodayHeroSection.tsx, today-hero-samples.ts}`.
  - App: `app/{first-appearance.ts (+test), style-overrides.ts (+test)}`.
- **Changed:**
  - Contracts: settings and score (+specs), index.
  - API: the Prisma schema; settings domain, use case, repository, response, controller and pipe; score response; their tests and the seeding test.
  - Web, style: scale, theme type, both themes, custom properties, first paint, index, token tests.
  - Web, ui: `AreaMarker`, `ProgressBar`, `charts.module.css`, `MilestoneCard`, `UserMenu` (+test), index.
  - Web, features: `ThemeChoiceProvider`, `SettingsPage` and its stylesheet; `TodayPage`, `hero.ts` (exports); `ScaleSections.tsx`, `guide-sections.tsx`.
  - Web, app: `App`, `main.tsx`, `AccountMenu`.
  - Web tests: the fake API, the score fixtures, the test theme, the app providers, the Today render helper, and the tests of settings, themes, the guide and the theme pickup.
  - Docs: `README.md`, `docs/architecture.md` ("Styles", "The Source hero", settings and score), `docs/design/themes.md`, `docs/design/visual-reference.md` ("Today, Source style"), `docs/ideas.md` (the Garmin smart scale under "Later", as you asked).
- **Removed:** `apps/web/src/app/first-theme.ts` and its test (replaced by `first-appearance.ts`).

## Phases

| Phase | Time | Content |
|---|---|---|
| 1 | 18:37–18:40 | Spec, ADR, ideas entry, progress file, Classic baseline (two identical runs) |
| 2 | 18:40–18:47 | Contracts and API |
| 3 | 18:47–18:51 | Style layer: registry, tokens, first paint |
| 4 | 18:51–18:59 | Overrides, style choice, menu choosers, Settings |
| 5 | 18:59–19:11 | Classic hero moved out, Source hero, motion |
| 6 | 19:11–19:16 | Style guide, docs; the hero moved to its own width |
| 7 | 19:16–19:24 | Checks, Classic comparison, screenshots, report |

## Proposals for later specs

1. **Classic's top sheet laid out by its own width**, so that the Classic hero also fits a Compare pane of the style guide (Finding 1).
2. **A preview of the chosen style in the theme chooser of the menu.** The theme cards show the Classic arrangement whatever the style.
3. **Records on one line in the right column.** "Best sleep score in 30 nights 88" wraps in both styles at 1920. A shorter title, or a wider value column, would match the reference.
4. **Promote Source pieces to Classic** once you prefer them, as ADR-0036 foresees. Candidates are the round markers and the thick milestone track.
