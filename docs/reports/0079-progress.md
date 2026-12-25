# Progress 0079 — Studio polish series 2

## Parts done

- Part 1 (25 December 2026): Last night's bottom row, hours coloured by score and weeks as a bar list.
- Part 2 (25 December 2026): Duration's top row (30-night strip, record bars, matrix header with key, marked nights and loupe), and "Go to a night" no longer scrolls the page.
- Part 3 (25 December 2026): Stages' top row (the ring of the night, the rows of REM, Light and Awake with 7-night mini bars).

Reports of the parts are in `0079-studio-polish-2.md`.

## Test counts at the end of Part 3

- Tests of the touched modules: 125 files, 2,149 tests, all passing.
- Full suites: not run yet (at the final check of the series).

## Files touched

- Docs: `docs/specs/0079-studio-polish-2.md` (Parts 1 to 3), `docs/reports/0079-studio-polish-2.md` and its folder of screenshots, `docs/features.md`, `docs/architecture.md`.
- Web style: `style/studio/studio-tabs-tokens.ts`, `studio-tabs-contrast.ts`, `studio-tabs-look.test.ts`, `style/index.ts`, `style/format/formats.ts`, `style/format/french-formats.test.ts`.
- Web UI (`ui/studio/`):
  - Part 1: `tabs/RoundedBars`, `tabs/BarList`, `tabs/use-bar-growth.ts`, `tabs/use-touchable-point.ts`, `tabs/rounded-bars.test.tsx` (new); `tabs/row-plot.ts`, `tabs/row-plot.test.tsx`, `tabs/SquareColumns`.
  - Part 2: `tabs/NightStrip`, `tabs/RecordFigures`, `tabs/night-strip.test.tsx` (new); `DayMatrix.tsx` and `.module.css`, `day-matrix.test.tsx`, `matrix-layout.ts`, `chart-marks.ts` and `.module.css`, `tabs/StudioTabs.module.css`.
  - Part 3: `tabs/StageRing`, `tabs/StageRows`, `tabs/stage-ring.test.tsx` (new); `tabs/FigureBox.tsx` and `.module.css`; `ui/charts/ChartFrame.tsx`.
  - `index.ts`.
- Sleep feature (`features/areas/studio/sleep/`):
  - Part 1: `last-night-bars.ts` and `.test.ts` (new), `LastNightTab.tsx`, `sleep-columns.ts`.
  - Part 2: `duration-figures.ts`, `duration-figures.test.ts` (new), `DurationTab.tsx`, `SleepCharts.tsx`, `sleep-tabs.test.ts`.
  - Part 3: `stage-figures.ts`, `stage-figures.test.ts` (new), `StagesTab.tsx`, `sleep-tabs.test.ts`.
  - Parts 1 and 2: `sleep-matrices.ts`.
- Wording: `language/messages/en/studio-sleep-tabs.ts`, `language/messages/fr/studio-sleep-tabs.ts`.
- Page tests: `app/studio-sleep-tabs.test.tsx`, `app/studio-facts.test.tsx`.

## Next step

Wait for Part 4 from the project lead. Append it verbatim to `docs/specs/0079-studio-polish-2.md` (`spec79.mjs` in this session's scratchpad tools), then report it as "Part 4". At "final check": run `npm run test` and `npm run test:integration` once, fold this file into the report and delete it. If the preview is running then, build the parts separately (contracts, web, updater with `-w`; the API with `tsc -p tsconfig.build.json` into the scratchpad).
