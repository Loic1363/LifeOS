# Task 0078 — progress

Updated 23 December 2026, 19:15.

## Parts done

- Part 1, "Show 30 nights" on Sleep: done.
- Part 1, Correction 1 (lighter hover in dark): done.
- Part 2, preview data reach today: done.
- Part 3, stage dumbbells with a period selector: done.
- Part 3, Correction 1 (real night count in the comparison text): done.
- Part 3, Correction 2 (difference kept as one node, scripted fade): done.
- Part 4, "You slept" as a 24-hour dial: done.

All four are reported in `docs/reports/0078-studio-polish.md`. Part 3: web tests 4623 in 257 files of the touched areas passed after the French wording fix (one French typography failure, then fixed and rerun), `routes.test.tsx` 87, lint, format:check and the web build pass. Touched tests pass: web 153 (7 files), API 116 (11 files). Lint and format:check pass. The web build passes. The full `npm run build` was skipped for Part 2 because the lead's preview was running; it must run at the final check. Full suites not run yet.

## Files touched

- Docs:
  - `docs/specs/0078-studio-polish.md`: the spec with Part 1, Part 1 Correction 1 and Part 2.
  - `docs/reports/0078-studio-polish.md` and its folder of 7 screenshots.
  - `docs/development.md`.
  - This file.
- Web:
  - `apps/web/src/style/studio/studio-tabs-tokens.ts`
  - `apps/web/src/style/index.ts`
  - `apps/web/src/ui/studio/ListToggle.tsx`, `ListToggle.module.css`, `list-lines.ts`, `row-presence.ts`, `use-kept-in-view.ts`
  - `apps/web/src/ui/studio/NightBars.tsx`, `NightBars.module.css`, `index.ts`
  - `apps/web/src/features/areas/studio/sleep/LastNightTab.tsx`
  - Tests: `apps/web/src/ui/studio/list-toggle.test.tsx`, `row-presence.test.ts`; `apps/web/src/app/studio-sleep-tabs.test.tsx`; `apps/web/src/style/studio/studio-tabs-look.test.ts`; `apps/web/src/ui/studio/tabs/studio-tab-hover.test.tsx`; `apps/web/test/css-rules.ts`, `setup.ts`, `viewport.ts`
- API:
  - `apps/api/scripts/preview/preview-data-loader.ts` and `preview-data-loader.spec.ts` (new)
  - `apps/api/scripts/preview/preview.ts`, `preview-database.spec.ts`
  - `apps/api/src/application/demo/demo-data-seeding.ts` and its spec
  - `apps/api/src/interface/demo/demo-data-database.ts`
- `tools/local/local.ps1`
- Part 3:
  - `apps/web/src/ui/studio/StudioSegments.tsx` and `.module.css`, `ComparisonDumbbells.tsx` and `.module.css`
  - `apps/web/src/ui/studio/StudioBlock.tsx`, `index.ts`
  - `apps/web/src/features/areas/studio/sleep/stage-comparison.ts`, `LastNightTab.tsx`, `last-night-figures.ts`
  - `apps/web/src/style/format/quantities.ts`; `apps/web/src/language/messages/en/studio-sleep-tabs.ts` and `fr/studio-sleep-tabs.ts`
  - Tests: `apps/web/src/ui/studio/comparison-dumbbells.test.tsx` (new); `apps/web/src/features/areas/studio/sleep/stage-comparison.test.ts` (new); `sleep-tabs.test.ts`; `apps/web/src/app/studio-sleep-tabs.test.tsx`; `apps/web/src/app/studio-facts.test.tsx`; `apps/web/src/style/studio/studio-tabs-look.test.ts`
  - Docs: 3 screenshots (`part-3-*`)
- Part 3 Correction 2 and Part 4:
  - `apps/web/src/ui/studio/ComparisonDumbbells.tsx` and `.module.css`
  - `apps/web/src/ui/studio/dial-geometry.ts`, `DialFigure.tsx` and `.module.css` (new); `apps/web/src/ui/studio/index.ts`; `apps/web/src/ui/motion/use-count-up.ts`
  - `apps/web/src/style/studio/studio-tabs-tokens.ts`, `apps/web/src/style/index.ts`
  - `apps/web/src/features/areas/studio/sleep/last-night-figures.ts`, `LastNightTab.tsx`
  - `apps/web/src/language/messages/en/studio-sleep-tabs.ts` and `fr/studio-sleep-tabs.ts`
  - Tests: `apps/web/src/ui/studio/dial-figure.test.tsx` (new); `apps/web/src/ui/studio/comparison-dumbbells.test.tsx`; `apps/web/src/features/areas/studio/sleep/sleep-tabs.test.ts`; `apps/web/src/app/studio-sleep-tabs.test.tsx`; `apps/web/src/app/studio-facts.test.tsx`; `apps/web/src/style/studio/studio-tabs-look.test.ts`; `apps/web/src/app/drinks-layout-setting.test.tsx`
  - Docs: 5 screenshots (`part-4-*`)

## Next step

Wait for the next part from the project lead. Append it verbatim to `docs/specs/0078-studio-polish.md` after a blank line, with `spec78b.mjs` in the scratchpad tools. Implement it, add "Part N" to the report and update this file.

Before any build, check ports 4000 and 5173. If the lead's preview is running, build the web only and type-check the API.

At "final check":

1. Run the full `npm run build`, once the preview is stopped.
2. Run `npm run test`.
3. Run `npm run test:integration`, after reading its database target line.
4. Fold this file into the report and delete it.
