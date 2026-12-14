# Report 0059 — Atlas thumbnail and centred rail squares

## Status

Done. Every acceptance criterion is met and every check passes. The coloured squares of the left rail are now exactly centred in all style thumbnails, and the Atlas thumbnail shows a hexagon, "LVL" above "8", a 10-segment meter, three rows and a map tile. `lifeos` and `lifeos_preview` were not touched. `.env` was never opened or printed, port 4000 was never queried, and no git or gh command was run.

Please read two things first:

- **The cause of the off-centre squares was a 1 px border.** The divider between the rail and the page was the rail's own right border, inside its 48 px. The squares were centred in the remaining 47 px: 18.5 px on the left, 19.5 px on the right (10.9 against 11.9 px in the account menu). The divider now belongs to the page beside the rail. The squares sit 19 px from each edge, and the divider is 1 px further right than before.
- **The words "light", "dim" and "dark" are read as in the dark theme** (see "Choices and deviations", 2). In the default light theme the same tokens show the inverse: the hexagon, the six filled segments and the end dot are near-black, and the map tile is the light grey of the rail.

## Checks

All of these ran on 14 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build` | Passes. Nothing was listening on 4000, 5173, 4100 or 5174 before it ran |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Passes. Contracts: 29 files, 465 tests. API: 290 files, 4530 passed and 2 skipped. Web: 192 files, 3630 tests (190 files and 3607 tests before). Updater: 12 files, 202 tests. Release tool: 1 file, 23 tests |
| `npm run test:integration` | Passes: 37 files, 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live check | The built API on port 4100 against `lifeos_test` with the preview demo data, Vite on 5174, headless Edge. See "Live check" |

The 2 skipped API tests are the Files tests that only run on a POSIX system or a case-sensitive drive. They were skipped before this task too.

The screenshots and measures were taken before a last refactoring required by lint: the SVG strings are now built by joining `String(value)` instead of template literals. The strings are identical (`0 0 20 20`, `0 0 28 20`, the same points and paths), and a test checks the view boxes.

## Acceptance criteria

1. **Equal gaps within 0.5 px, measured in the browser.** In Settings, at 1920 and 390 and in both themes, every square of every thumbnail is 19 px from both rail edges: a difference of 0. In the account menu (cards zoomed to 0.6), the gaps are 11.391 and 11.406 px: a difference of 0.016 px. Before the change the differences were 1 px and 1.015 px. See "Live check".
2. **The Atlas thumbnail shows every part, and no triangle or dashed line remains.** It shows one hexagon (six corners, pointy top, outline only), "LVL", "8", a meter of 10 segments (6 light, 4 dim), three rows (square and grey line) and a map tile with one violet route and a light dot at its end. The two triangles are gone. The meter is made of distinct short segments with rounded ends, not a dashed line.
3. **Every colour and size comes from tokens.** The stylesheet guard (`test/style-literals.test.ts`) passes. The new sizes are two tokens in the existing `--size-theme-preview` group: `--size-theme-preview-segment` (3 px) and `--size-theme-preview-segment-gap` (2 px). The only numbers in the component are SVG drawing coordinates inside a view box (the hexagon corners and the route), as the earlier triangle had.
4. **Tests cover the thumbnail content and the centring rule.** See "Tests".
5. **Screenshots.** See "Screenshots".
6. **Build, lint, format:check, test and test:integration pass.** See "Checks".

## What changed

### Part A — Centred rail squares

All thumbnails draw their rail from the same rules in `features/settings/settings.module.css`, so one fix covers all three styles:

- `.previewRail` lost its `border-right`. Its full 48 px are rail, and `align-items: center` centres the squares in all of it.
- `.previewPage` gained `border-left` with the same hairline token. The divider looks the same.
- The squares keep their size (`--size-marker-sm`), their 8 px spacing and their colours.

### Part B — New Atlas thumbnail

`features/settings/StylePreview.tsx` draws the Atlas sheet in two parts, inside the same bordered panel as Classic and Source:

- **Left part.** A pointy-top regular hexagon in a single stroke with no fill, then "LVL" (caption, muted) above "8" (the same display figure as "838" in the other thumbnails). Under them, 10 segments in one row, the first 6 filled.
- **Right part,** after a hairline divider. Three rows, each an area square (body, sleep, gym: orange, violet, green, as before) and a grey line. Under them, a map tile in the rail colour with one curved route in the violet of the palette, ending in a light dot.

The geometry is in a new module, `features/settings/style-preview-shapes.ts`. It computes the hexagon's corners (`pointyTopHexagon`), the route (`routePath`, one cubic curve from the lower left to the upper right), the end dot (`dotPath`, a path of no length drawn with a round cap whose width is a token) and the view boxes. Classic and Source are unchanged.

### Part C — Everywhere

The thumbnails are built in one place, `useAppearanceChoosers` (`features/settings/appearance-choosers.tsx`), and rendered in:

1. **Settings, Appearance, Style** (`features/settings/SettingsPage.tsx`, `ChoiceCards`). New Atlas thumbnail and centred squares.
2. **The account menu, Style** (`app/AccountMenu.tsx` → `ui/UserMenu`, compact `ChoiceCards` zoomed to 0.6). This is the preview menu of styles in the top bar. New Atlas thumbnail and centred squares.
3. **Settings, Appearance, Theme and the account menu, Theme** (`features/settings/ThemePreview.tsx`). These theme thumbnails are not style thumbnails, but they use the same frame (`.preview`, `.previewRail`, `.previewPage`), so their squares are centred too: 19 / 19 px measured. Their content is unchanged.

No other place renders a style thumbnail: the style guide, the first-paint code and the style registry do not.

## Tests

- `features/settings/StylePreview.test.tsx` (new, 13 tests):
  - Atlas: one polygon with six corners and the top corner first, and no "reading" triangle; the "LVL8" text; the meter states (6 `true`, then 4 `false`); the three rows (body, sleep, gym); one route, whose last point is the dot's point; nothing else (the only parts are level, meter, records and map; no emphasized column, no inline style, no text but "LVL8").
  - Classic and Source unchanged: Classic has "838", one square per area and six columns; Source has "838", three rings and three layers; neither draws an SVG.
  - The centring rule, for each of the three styles, read from the stylesheet rules that apply to the elements: the rail centres its items; its only horizontal box property is `padding` with 0 on the sides (no border, no one-sided margin or padding); the squares have no one-sided property; the page beside the rail carries the divider. jsdom does not expand a `border-left` shorthand that holds `var()` (its computed border style reads `none` either way), so the test reads the declarations instead of computed styles. On the old stylesheet it fails: the rail declared `border-right` and the page had no `border-left`.
- `features/settings/style-preview-shapes.test.ts` (new, 9 tests): six corners at the radius from the centre; six equal sides; the top and bottom corners straight above and below the centre; the corners fit the drawing box; points, view box, route and dot strings; the route climbs from the lower left to the upper right inside the tile.
- `app/settings-and-profile.test.tsx` (1 new test): Settings and the account menu's Style chooser show the same three thumbnails, with identical markup, and the Atlas one has its hexagon and map.

## Live check

The API ran from `apps/api/dist` on port 4100 against `lifeos_test` (refused anything else; printed `Database target: host 127.0.0.1:5432, database lifeos_test`). Its environment was the preview launcher's (`apiEnvironment`) with every outbound setting cleared: `Outbound variables empty: 14 of 14; sync interval 0`, and the log said "Automatic Garmin sync is off". `lifeos_test` held the preview demo data (profile name "Alex"). Vite ran on 5174 with `API_PORT=4100`. Both were stopped before the final build. Headless Edge measured, for every rail on the page, the distance from the first square to each rail edge and the largest left/right difference over the five squares:

| Place | Before | After |
| --- | --- | --- |
| Settings, 1920, default | 18.5 / 19.5 px, difference 1 | 19 / 19 px, difference 0 (Atlas, Classic, Source, and both theme thumbnails) |
| Settings, 390, default | — | 19 / 19 px, difference 0 (all five) |
| Settings, 1920, dark | 18.5 / 19.5 px, difference 1 | 19 / 19 px, difference 0 (all five) |
| Account menu, 1920, Style | 10.891 / 11.906 px, difference 1.015 | 11.391 / 11.406 px, difference 0.016 (all three) |

At 390 px the page is 390 px wide (`scrollWidth` 390): no sideways scrolling.

## Screenshots

In `docs/reports/0059-atlas-thumbnail/`:

| File | Shows |
| --- | --- |
| `style-picker-1920-default.png` | Settings, Appearance: theme and style pickers at 1920, default theme |
| `style-picker-1920-dark.png` | The same in the dark theme |
| `style-picker-390-default.png` | The style picker at 390, default theme |
| `style-menu-1920-default.png` | The account menu's Style chooser, open over Today at 1920 |
| `thumbnails-zoom-default.png` | The three style thumbnails of Settings at three times their size, default theme |
| `thumbnails-zoom-dark.png` | The same in the dark theme |

## Choices and deviations

1. **The Atlas content sits in the bordered panel.** Before, it was drawn straight on the page without the panel Classic and Source have. The spec speaks of "the main panel", and the reference picture shows the panel, so Atlas now uses the same sheet in a side-by-side layout. The divider between the parts is a hairline.
2. **Colour words follow the dark theme, through existing tokens.**
   - "light": `--color-text-primary`, used for the hexagon, the filled segments and the dot.
   - "dim": `--color-hairline`, as the unfilled segments used before.
   - "dark map tile": `--color-surface-sidebar`, the colour of the rail. The reference draws the tile in the rail's colour.
   - "accent violet": `--color-area-sleep-accent`, the violet of the area palette and of the second rail square. The theme has no separate violet accent.

   In the light theme these read as near-black marks and a light grey tile.
3. **The hexagon stroke is 2 px (`--border-focus`),** the width of the Source rings. I read "light" as its colour, like the reference. If you meant a thin stroke, it is a one-line change to `--border-hairline` (1 px, 0.6 px in the menu).
4. **Two new size tokens for the meter.** With the 4 px spacing step between them, the 10 segments came out 4.5 px wide and looked like dots. The meter now uses a 2 px gap and 3 px tall segments, as two tokens in the existing `--size-theme-preview` group (already registered in `NEW_TOKEN_GROUPS`).
5. **The page content of every thumbnail is 1 px narrower and starts 1 px further right,** because the divider moved into the page. The page keeps its 190 px width, and the Classic and Source content is unchanged.
6. **The meter fills 6 of 10, the spec's sample** (it was 8 of 10).

No ADR was created or changed. No dependency was added.

## Proposals for later specs

1. **A darker map tile in the light theme.** In the default theme the tile is `#f7f7f7` on a white panel, so it reads as a light patch rather than a dark tile. If you want it dark in both themes, a token such as `--color-surface-map` would let each theme choose. The "On the road" map of Task 0060 may need such a token anyway.

## Files

New:

- `apps/web/src/features/settings/style-preview-shapes.ts`
- `apps/web/src/features/settings/style-preview-shapes.test.ts`
- `apps/web/src/features/settings/StylePreview.test.tsx`
- `docs/specs/0059-atlas-thumbnail.md`
- `docs/reports/0059-atlas-thumbnail.md`
- `docs/reports/0059-atlas-thumbnail/` (6 screenshots)

Changed:

- `apps/web/src/features/settings/StylePreview.tsx`: the Atlas sheet
- `apps/web/src/features/settings/settings.module.css`: the divider moved from the rail to the page; Atlas rules replaced (`previewAtlas`, `previewRadar` removed; `previewLevel`, `previewHexagon`, `previewLevelText`, `previewLevelLabel`, `previewMap`, `previewMapDrawing` added)
- `apps/web/src/style/tokens/scale.ts`: `themePreviewSegment`, `themePreviewSegmentGap`
- `apps/web/src/app/settings-and-profile.test.tsx`: one test

No version change. The CHANGELOG is left to the release.
