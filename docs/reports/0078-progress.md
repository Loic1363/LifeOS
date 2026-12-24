# Task 0078 — progress

Updated 24 December 2026.

## State

- Parts 1 to 5 and their corrections are done, and the final check ran after Part 5 Correction 1. All of it is in `docs/reports/0078-studio-polish.md`.
- Part 6 and its Correction 1 (every block of the bottom row the height of the matrix block, the row at the bottom of a panel that reaches the page bottom) are done after that final check. Its checks, after the correction: touched tests 1997 of 1997 in 116 files, lint, format:check and the web build pass. The API did not change.
- Files of Part 6: `apps/web/src/ui/studio/tabs/row-plot.ts` (+ test, new), `tabs/StudioBoard.tsx` and `.module.css`, `tabs/SquareColumns.tsx` and `.module.css`, `DayMatrix.tsx` and `.module.css`, `style/studio/studio-tabs-tokens.ts` (`columnFoot`), `features/areas/studio/sleep/SleepInTabs.tsx` and `LastNightTab.tsx`, `style/studio/studio-tabs-look.test.ts`, `app/studio-sleep-tabs.test.tsx`; Correction 1 adds `tabs/StudioTabs.module.css`; 4 screenshots `part-6-*`.

## Next step

Wait for the next part from the project lead. Append it verbatim to `docs/specs/0078-studio-polish.md`, implement it, add "Part N" to the report and update this file.

At the next "final check": check ports 4000 and 5173 first. Run the build (if the preview runs, ask how, as for the first final check), `npm run test`, and `npm run test:integration` after reading its target line. Then fold this file into the report and delete it.
