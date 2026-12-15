# Report 0061 — "On the road" in the Atlas rail

## Status

Done. Every acceptance criterion is met and every check passes. "On the road" is now the last block of the Atlas rail, directly under Records, and the main column goes from Weekly targets straight to the day list.

On the same demo data at 1920 px, the rail now ends at 1,243 px on a page of 1,785 px, so on this day the block adds no height to the page.

**One thing to know:** the loading placeholder has a fixed size, the size of a ready day with three stops. A day with more or fewer stops changes height when it arrives (see "Deviations and choices", 1).

## Checks

All ran on 15 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass. Nothing was listening on 3000, 4000, 4100, 5173 or 5174 before |
| `npm run test` | Passes. Web: 3688 tests (3686 before). Unchanged: contracts 480, API 4585 passed and 2 skipped, updater 202, release tool 23 |
| `npm run test:integration` | Passes: 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo road source |

The 2 skipped API tests are the same as in Report 0060.

## Acceptance criteria

1. **Last in the rail, absent from the main column.** Measured at 1920, 1440 and 390, and also at 1280, where the rail is stacked. The rail reads Logged today, Records, On the road, with 40 px between each.
2. **No horizontal overflow, and a map as wide as the rail.**

   | Screen | Rail | Map |
   | --- | --- | --- |
   | 1920 and 1440 | 376 px | 376 × 280 px |
   | 1280 (stacked) | 1000 px | 1000 × 280 px |
   | 390 (stacked) | 358 px | 358 × 280 px |

3. **Every colour and size comes from tokens.** The stylesheet guard passes. Four sizes are gone: the narrow map, the two side columns and the old placeholder height.
4. **Tests updated.** New tests cover the place in the rail (beside the main column and stacked), Weekly targets followed by the day list, and the order of the parts. Every state is still tested.
5. **Screenshots** are listed below.
6. **Build, lint, format:check, test and test:integration pass.**

## What changed

- **Map height: 280 px** (`--size-atlas-road-map`, 440 before). I compared 280, 320 and 376 px on a wide demo day and a tall one. 280 px reads well on both and keeps the rail shortest; a wide track is drawn at the same size at all three heights.
- **The map stays still.** After a drag, a wheel turn and a scroll, its picture was identical, and the wheel scrolled the page. The credit "© OpenStreetMap" is underlined when the pointer is on it, as before.
- **Type.** As in Records: names at 14 px on the left, values at 14 px in weight 500 on the right. The distance and the time share one line with the drives, which are at the right in the muted 13 px of the record dates. A stop without a name of its own stays muted.
- **Loading.** The placeholder and the ready demo day are both 665 px high, at 1920 and at 390.
- **Other states.** Checked live in the rail: empty, unavailable, not configured (no block and no gap) and no map file.

## Deviations and choices

1. **The placeholder is sized for three stops,** the most common number on the demo days. The number of stops is unknown before the answer. Each stop more or less, up to five, changes the height by 28 px. Beside the main column nothing sits under the block; on a phone, what follows moves by that much.
2. **The distance and the time went from 16 to 14 px,** to match Records.
3. **"Week 51" keeps its smaller grey label.** The spec names the figures, the stops and the totals only.
4. **Documents.** `architecture.md`, `features.md` and `design/visual-reference.md` described the old place and sizes; I updated those lines. The ADRs and the Atlas thumbnail are unchanged.

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433 with the demo data, removed after. `lifeos` was not written to. `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log said `Outbound variables empty: 14 of 14`. For the unavailable state, two held a closed local address and a fake key. The browser made no request outside this computer.
- **`.env`** was never opened or printed; the project's own scripts load it as usual. **Port 4000** was never queried. No git or gh command was run.
- **Left running:** nothing. Docker Desktop was stopped when I began; I started it and stopped it, and the development database keeps its volume.

## Screenshots

In `docs/reports/0061-road-in-rail/`:

| File | Shows |
| --- | --- |
| `ready-1920-default.png`, `ready-1920-dark.png` | Today with a ready day at 1920 |
| `ready-1440-default.png`, `ready-390-default.png` | The same at 1440 and 390 |
| `empty-1920-default.png` | A day without a drive |
| `ready-no-map-1920-default.png` | A ready day without a map file |

## Proposals for later specs

None.

## Files

New: the spec, this report and its screenshots.

Changed:

- `apps/web/src/features/today/atlas/`: `AtlasTodayFrame.tsx`, `AtlasRail.tsx`, `AtlasRoad.tsx`, `atlas-road.ts`, `atlas-road.module.css`, `atlas-road.test.ts`, `atlas-road-today.test.tsx`
- `apps/web/src/style/tokens/scale.ts`
- `docs/architecture.md`, `docs/features.md`, `docs/design/visual-reference.md`

No version change. The CHANGELOG is left to the release.
