# Report 0085 — Body visual corrections and removal of the Drinks sidebar layout

## Summary

Done. On Studio Body, the Weight chart again draws the daily weigh-in line of the page before task 0082 (thin, in the text colour, crimson above the plan corridor), with the milestone badges ringed in Body step two on top of it, and it has no entrance motion at all. The Plan and Patterns tab minis now show the same weeks and weekdays as the main chart of their tab, each bar coloured by one shared role function. Accent bars on the Body page use Body step two; neutral bars use the existing grey.

Studio Drinks always shows the tabs layout. The sidebar layout, its setting, its stored column, and every module, style, token, message and test used only by it are gone. A settings update that still sends the old field is accepted and the field is ignored. ADR-0054 is recorded and the ADR-0048 status line is changed.

Atlas, Classic and Source Body and Drinks pages are unchanged: element by element identical, and the pixel differences are at the noise level of the same build captured twice. Full suites, lint, format check and build pass. The migration applies on `lifeos_test` from an empty database.

## Phases

| Phase | Content |
|---|---|
| 1 | Parts A–C: weight line and badges, no motion, tab minis, Body colours |
| 2 | Part D: sidebar layout, setting, contracts, API, migration, tests, docs, ADRs |
| Checks | Live run on a scratch database, before/after comparison, integration tests, full suites |

## Part A — Weight chart

1. **Line.** `weight-chart-model` draws one line through every logged weight of the period. It uses the line rule of the Atlas page (`bodyChart` series and `LineChart`):
   - estimated weights are included, as Atlas does, so their hollow marks sit on the line;
   - the line is not broken at days without a weight;
   - it is curved with the chart curve of the theme (`smooth`);
   - it is split at the corridor, and only the parts above the corridor take the existing `overPlan` token.

   The line is `--studio-color-text` at `weightLine: 1.5` px, the width of the Atlas line (`chart.lineWidth`), checked by a look test. The hatched corridor, the start and target labels, the today marker, the dashed projection, the period selector, the cursor and the day box are unchanged. The cursor dot now sits on the line (on the day's weight, or interpolated between two weights), and the end dot sits at the last logged weight.
2. **Trend.** It is no longer drawn. It still feeds the milestones, the figures, the Plan tab and the Patterns tab, all unchanged. The scale also includes the weigh-ins, so the line never leaves the plot.
3. **Badges.** Same rule. Each badge is a circle filled with the panel colour (`--studio-color-window`), with a ring in Body step two (`--studio-color-matrix-area-two`: `#d86e41` dark, `#b0480c` light) and the kilogram number in the text colour. The size is unchanged: 13 px radius, 26 px across. Three digits fit, as the zoomed shots show.
4. **A milestone day without a weigh-in** (my choice): the badge goes on the nearest earlier weigh-in, if that weigh-in is inside the period shown. Otherwise it goes on the trend value of the milestone day (`milestonePlaceOf`). The badge still opens the box of its milestone day.
5. **No motion.** `useWeightMotion`, every `data-draw`, `data-fade`, `data-pop` and `data-order`, and the `replayKey` prop are removed. So are the motion tokens `weightDraw`, `weightFade`, `weightBadge` and `weightBadgeStep`, and the pop `transform-box` rules. The only transition left is the existing fade of the end dot and estimated marks while pointing.
   - Unit test: `element.animate` is never called, with and without reduced motion, on first render and after a re-render with another period.
   - Live: 0 animations on the chart on load, 100 ms to 850 ms after the first frame, right after a period change and right after a tab change.
6. **Cause of the broken line animation.** The draw animation read each path's length once, at the chart's first render at its fallback width (live on the old build: dash pattern `170px, 170px`). It was not restarted when the chart re-rendered at its real width (path of 419 px), because its effect depended on the data key only, so for 1.2 s the line was drawn as 170 px dashes with 170 px gaps. An entrance animation that reads a geometry must be restarted by that geometry (or keyed on it), not only by the data — or not exist.

## Part B — Tab minis match their tab's chart

- **Plan:** the 14 weeks of `weekChangesOf`, the series of "Trend per week". The monthly series (`monthChangesOf`, `MonthChange`, `PLAN_MONTHS`) is removed.
- **Patterns:** the 7 weekdays of `weekdayDifferencesOf`.
- **Weight:** unchanged (60-day trend).
- **One role rule per series**, used by both the main chart and the mini:
  - `weekBarRoleOf(change, plan)`: accent at the needed pace or faster, otherwise neutral.
  - `weekdayBarRoleOf(mean)`: accent when the value, rounded to the tenth shown, is a loss; zero, gains and missing weekdays are neutral.
  - The earlier mini rule for Patterns (`difference < 0`, unrounded) differed from the main chart; it is gone.
- **Sharing the role:** `BarRole` and `roleMarkOf` live in `ui/studio/chart-marks`. `ZeroBar.strong` became `role` (`ZeroBars` is used by Body only). `TabBar` gains an optional `role`, read by `miniBarMarkOf`. Bars without a role keep their earlier marks, so Activity, Heart and Social are unchanged.
- Live: Plan mini 14 bars, Patterns mini 7 bars, each with the role of its main-chart bar. Tests compare keys, values and roles between both series.

## Part C — Body colours

Accent bars (Plan weeks, Patterns weekdays, the three minis) use the mark `area-two`, Body step two. Neutral bars use the `neutral` mark. The badge ring uses the same step. The contrast and look tests pass, so no step was adjusted.

| | Dark | Light |
|---|---|---|
| Accent (step two) | `#d86e41`, 5.21 : 1 on the panel, 5.41 : 1 on a closed tab | `#b0480c`, 5.56 : 1 on the panel, 4.79 : 1 on a closed tab |
| Neutral | `#6e6e6e`, 3.45 : 1 | `#858585`, 3.69 : 1 |
| Weight line (text) | `#f5f5f7`, 16.15 : 1 | `#1d1d1f`, 16.83 : 1 |
| Over plan | `#f0476d` (unchanged) | `#c8143f` (unchanged) |

No other Studio colour changed: the role is used only by Body, and the shared `area-two` mark keeps its colour elsewhere.

## Part D — Drinks sidebar layout removed

**How the removal was decided.** I built the TypeScript program from `app/main.tsx`, with the barrel files resolved symbol by symbol, and listed the modules that become unreachable without the sidebar layout. I then compared, against an untouched copy of the tree:

- exports with no remaining user;
- message keys with no remaining reader, through property references, destructuring included;
- `var(--…)` names.

**Web, deleted:**

- `features/areas/studio`: `DrinksInSidebar`, `use-drinks-layout`, `AlcoholFreeRing`, `ChosenDaySentence`, `DrinksCharts` (the sidebar one; `tabs/DrinksCharts` stays), `DrinksMatrix`, `DrinksOverview`, `WeekDayRows` with `week-day-rows.module.css`, `drinks-views`, `strip-days`.
- `features/settings/DrinksLayoutChoice`.
- `ui/studio`: `StudioWindow` with its stylesheet, `PhoneBar` and `PhonePageList` with their stylesheets, `StudioLink`, `window-entries`.

**Web, trimmed:**

- `drinks-figures`: `weekFacts`, `dailyFacts`, `bodyWeightText`, `monthFactsOf`, `impactFactsOf`, `daysOfWeek`.
- `day-matrices`: `dayMatrixOf` and the readings only it used.
- `StudioPanel`, `StudioColumns`, `fillsWindowAt`, `isTightAt`.
- `drinks-sentence` keeps only `bestInWeeks` and `limitStandingOf`, which the tabs use, and is renamed `drinks-weeks`.
- Messages, English and French:
  - `studioDrinks`: the sentences, `views`, `sections`, `strip`, `ring`, `month`, `period`, `impact`, `dots`, `timerTitle`, and seven leaves of `charts`, `week` and `matrix`;
  - `studioWindow`: the nine navigation keys;
  - `settings.appearance.drinksLayout`.
- Tokens: the `current` colour pair (and its contrast pairs), the sizes `toolbar`, `sideWide`, `sideRegular`, `branch`, `weekRowMost`, `weekMeter` and `sheetEntry`, the radii `entry`, `tabBar` and `tab`, and the text styles `title` and `tab`.

**Web, other changes:** `StudioDrinks` renders `DrinksInTabs` directly and no longer waits for the settings.

**Settings:** the "Drinks layout" section, the `drinksLayout` key of `use-setting-choice` and its messages are gone. Settings → Appearance in Studio shows Theme, Style, then Language.

**Contracts:** `DRINKS_LAYOUTS`, `DEFAULT_DRINKS_LAYOUT`, `drinksLayoutSchema` and `DrinksLayout` are removed. `settingsSchema` answers `{ themeId, styleId, language }`. `settingsInputSchema` stays strict and accepts the old field with any value, then drops it in a transform; another unknown field is still refused. The empty-change message is now "must hold a theme, a style or a language".

**API:**

- `domain/settings/drinks-layout` and its spec are deleted.
- Domain settings, repository, response, controller and their specs are updated.
- New controller test: `PUT /api/settings` with only the old field answers 200 and changes nothing; with the old field beside `language`, it changes the language only.
- Live, on the scratch API: `{"drinksLayout":"sidebar"}` gave 200 with unchanged settings; `{"accent":"red"}` gave 400.

**Database:**

- Migration `20261227120000_drop_drinks_layout` (`ALTER TABLE "app_settings" DROP COLUMN "drinks_layout";`), `schema.prisma` updated, Prisma client regenerated.
- The old migration test became `settings-without-drinks-layout-migration.integration.spec.ts`. It applies every earlier migration in a scratch schema, stores the sidebar value, applies the drop, and checks that the settings row is unchanged and the column is gone.
- The whole history applied from an empty database twice:
  - on the scratch container's `lifeos_test` (32 migrations; the settings columns are now `created_at, id, language, statistics_from, style_id, theme_id, updated_at`);
  - in the integration set-up on `lifeos_test` (target printed: `127.0.0.1:5432, lifeos_test`).

**Export and import:** `data:export` is a whole `pg_dump`, migration history included. `data:import` restores it, then the migrate step applies the pending migrations, so an export made before this task still imports and loses the column on the first start. Nothing else needed changing.

**Test helpers:** `drinksLayout` is removed from `fake-api` and `studio-fixtures`. These tests were updated:

- `studio-drinks-tabs`: no more sidebar case.
- `studio-style`: the sidebar describes are removed; the "no note under a chart" and French checks now run on the Drinks tabs.
- `studio-facts`: the Atlas checks are kept; the Studio places of Drinks are checked in the tabs only, Sleep as before.
- `first-appearance`.
- `recent-averages`: the `weekFacts` checks are removed.

These tests were deleted with their code: `drinks-layout-setting`, `day-matrices`, `studio-sentences` (its two helper tests moved to `drinks-weeks.test.ts`) and `studio-window` (its span, scope and popover tests moved to `studio-scope.test.tsx`).

**Docs:** `docs/architecture.md` loses the rows "Window", "Two layouts of Drinks" and "One screen". The Styles, Contracts, Sidebar, Widths, Addresses, Charts and Pages rows are reworded; Body's line, badges, roles and the 14-week mini are described. ADR-0054 is recorded verbatim. ADR-0048's status line reads "Accepted, amended by ADR-0054".

**Search for leftover references** (apps, packages, tests, `docs/architecture.md`; `node_modules`, `dist` and the generated Prisma client left out). These are all the hits:

- the two migrations: the 21 December one that added the column, which history must keep, and the new drop;
- the new migration test;
- the two tests proving the old field is ignored (contracts and API);
- the retired key in `packages/contracts/src/settings/settings.ts` (`drinksLayout: z.unknown().optional()`), which is what lets the update accept and ignore it.

There are no hits for `DrinksInSidebar`, `DrinksLayout`, `DRINKS_LAYOUT` or "Drinks layout", and none in `docs/architecture.md`.

## Choices and deviations

1. **Line rule.** The weigh-in line includes estimated weights and runs across empty days, as the Atlas line does. The over-plan parts now have the same 1.5 px width as the line, as on the pre-0082 page. This replaces 0082's "slightly thicker than the trend" (lead's answer 3), since the trend line no longer exists. The tokens `trendLine` and `overPlanLine` became `weightLine`.
2. **Weight mini.** Every bar is accent (step two). Before, only today's bar was in the pale step four and the others already used step two.
3. **Retired field.** The input schema names the retired key so that it can stay strict for every other field. A lax schema would also have accepted typos silently, and existing tests require unknown fields to be refused.
4. **Drill-down of the app sidebar kept.** `ui/Sidebar/page-navigation`, `SidebarPage` and the `AppSidebar` drill-down are shell code of ADR-0046, used by every style's shell. Removing them would change that ADR, so I kept them and their tests. No page publishes a navigation any more, so the tests now run on a small test page (`test/page-with-sub-pages.tsx`, through `vi.mock` of `StudioDrinks`).
5. **`StudioWindow` removed.** It and its phone parts had no user left after the sidebar layout. The section heading "The Studio window" in architecture.md is kept, since other documents point to it.
6. **ADR-0048.** The status line is exactly the text the spec gives, so its former "Amends ADR-0046." is no longer on that line. The Context still names ADR-0046.
7. **Part name.** The new line paths are `data-part="weight-weigh-ins"`, not "weight-line", which `WeightLines` on Drinks already uses.

## Open questions

1. **Pale peach outside the listed bars.** Dark Body step three (`#eea27f`) still draws three things that the out-of-scope list protects: the Plan ring arc (`dial.arc`), the "Current pace" bar, and the weigh-in day squares of the Patterns matrix. It is also the accent text colour. The acceptance line "no pale peach remains on the Body page" and the out-of-scope list "no change to the Plan ring, … pace bars, the Patterns matrix" conflict here, so I left them. Should they move to step two in a later task?
2. **Unused drill-down mechanism.** Should a later task remove it, or keep it for a future page with sub-pages?

## Findings (pre-existing, not fixed)

- `npx tsc -p apps/api/tsconfig.json` (which includes the specs) reports `statistics-readings.controller.spec.ts(59,7) TS2322` (`language = "en"` inferred as `string`). The untouched copy reports it too; the build, lint and tests are not affected.
- `features/areas/studio/tabs/use-drinks-insight.ts` had no importer before this task. It is the only user of `studio-insight` besides a test, so I left both.
- `docs/` is outside Prettier, as before; `architecture.md` was already unformatted.

## Verification

| Check | Result |
|---|---|
| Web suite | 292 files, 5,093 tests passed |
| API unit suite | 343 files, 5,183 passed, 2 skipped |
| Contracts | 35 files, 539 passed |
| Updater / release | 202 / 23 passed |
| Integration (`lifeos_test`) | 42 files, 429 passed; the set-up applied `20261227120000_drop_drinks_layout` |
| `npm run lint`, `npm run format:check`, `npm run build` | pass |

**Live run.** Scratch `postgres:18` container on 127.0.0.1:5433 with `lifeos_test` and the preview demo data. API on 4100 from `apps/api/dist`, with the preview's environment: "Outbound variables empty: 14 of 14", "Automatic Garmin sync is off". The new build was served on 5176; the build of the untouched tree was served on 5175, through a local proxy that adds the old field to the settings answer. Headless Edge blocked every non-local request (0 attempted). Neither `lifeos`, port 4000 nor `.env` was touched by me.

**Body measures at 1920 and 390, light and dark:**

- no horizontal overflow and no cut text;
- line 1.5 px in the text colour, crimson parts above the corridor;
- badges inside the plot (three at 1920, one at 390 where they would touch);
- minis: Weight 45 bars at 1920 and 60 at 390, Plan 14, Patterns 7;
- the Plan chart itself shows 14 weeks at 1920 and its newest 8 on the phone, as before.

**Atlas, Classic and Source comparison.** Body and Drinks, both themes, 1920 and 390, reduced motion, page clock frozen:

- every one of the 24 cases has identical element records (position, size, colour, font);
- pixel byte differences range from 0 to 369;
- capturing the before build against itself gives the same range on the same pages (up to 369), so these are drawing noise;
- Studio Drinks (tabs) was compared too: identical elements, noise-level pixels.

**Screenshots** (`docs/reports/0085-body-corrections-and-drinks-sidebar-removal/`):

- `weight-`, `plan-`, `patterns-` × `1920`/`390` × `default`/`default-dark` (the 390 shots are full pages);
- `weight-badges-zoom-default(-dark)`;
- `hover-tab-plan-1920-default`, `hover-tab-patterns-1920-default-dark` (closed tab hovered, its mini shown);
- `weight-period-change-1920-default`, `weight-after-tab-change-1920-default`;
- `drinks-1920-default`;
- `settings-appearance-1920-default` (Studio).

## Files

- **Web, changed:**
  - `ui/charts/chart-geometry.ts` (`placedLinePathOf`)
  - `ui/studio/{chart-marks.ts, index.ts, studio-span.ts, StudioBlock.tsx, StudioBlock.module.css, StudioColumns.tsx, StudioColumns.module.css}`
  - `ui/studio/tabs/{weight-chart-model.ts, WeightPlanChart.tsx, WeightPlanChart.module.css, zero-bars-model.ts, ZeroBars.tsx, MiniBars.tsx}`
  - `style/studio/{studio-tokens.ts, studio-tabs-tokens.ts, studio-contrast.ts}`
  - `features/areas/studio/{StudioDrinks.tsx, drinks-figures.ts, day-matrices.ts, drinks-weeks.ts (renamed from drinks-sentence.ts)}`
  - `features/areas/studio/body/{WeightTab.tsx, weight-tab-view.ts, plan-tab-view.ts, patterns-view.ts, body-tab-summaries.ts}`
  - `features/areas/studio/tabs/{month-figures.ts, week-chips.ts}`
  - `features/settings/{SettingsPage.tsx, use-setting-choice.ts}`
  - `language/index.ts`, `language/messages/{en,fr}/{studio-drinks.ts, studio-window.ts, settings.ts}`
- **Web tests:**
  - changed: `ui/studio/tabs/{body-charts.test.tsx, mini-bars.test.ts}`, `style/studio/{studio-tabs-look.test.ts, studio-look.test.ts}`, `features/areas/studio/{body/body-views.test.ts, recent-averages.test.ts}`, `app/{studio-body-tabs, studio-style, studio-facts, studio-drinks-tabs, sidebar-drill-down}.test.tsx`, `app/first-appearance.test.ts`, `test/{fake-api.ts, studio-fixtures.tsx}`
  - new: `ui/studio/studio-scope.test.tsx`, `features/areas/studio/drinks-weeks.test.ts`, `test/page-with-sub-pages.tsx`
  - deleted: as listed in Part D
- **Contracts:** `src/settings/settings.ts`, `src/settings/settings.spec.ts`, `src/index.ts`.
- **API:**
  - `prisma/schema.prisma`, new `prisma/migrations/20261227120000_drop_drinks_layout/`, the regenerated Prisma client
  - `src/domain/settings/{settings.ts, settings.spec.ts}` (`drinks-layout.ts` and its spec deleted)
  - `src/infrastructure/database/{prisma-settings-repository.ts, prisma-settings-repository.integration.spec.ts, settings-without-drinks-layout-migration.integration.spec.ts}`
  - `src/interface/settings/{settings.controller.ts, settings.controller.spec.ts, settings-response.ts}`
  - `src/interface/{settings-and-profile-contracts-agreement.spec.ts, statistics/statistics.controller.spec.ts}`
  - `src/application/demo/demo-data-seeding.spec.ts`
- **Docs:** this spec, this report and its screenshots, `docs/decisions/ADR-0054-drinks-keeps-only-the-tabs-layout.md`, `docs/decisions/ADR-0048-tabs-on-a-studio-page.md` (status line), `docs/architecture.md`.

## Proposals for later specs

1. Decide the step of the Plan ring arc, the current-pace bar and the weigh-in day squares in dark (Open question 1).
2. Remove or keep the app sidebar's drill-down (`page-navigation`, `SidebarPage`, the `AppSidebar` drill-down), now unused by any page.
3. Remove `tabs/use-drinks-insight.ts` and, if nothing else needs it, `studio-insight.ts`; rename the message group `studioWindow`, which now only holds the shared words "in progress", "over …" and "not enough …".
4. Type the `language` parameter of `statistics-readings.controller.spec.ts` so `tsc -p apps/api/tsconfig.json` is clean.
