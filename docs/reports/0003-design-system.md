# Report 0003 — Design system and style guide

## Status
Done, including Correction 1 and both plan approvals. Every acceptance criterion of the task and of the correction was verified on this machine. Nothing is blocked, and no question remains open.

## Results

### Acceptance criteria, Correction 1
- **Plan approved before implementation.** Yes. Both approvals are appended verbatim to `docs/specs/0003-design-system.md`.
- **Dependencies.** `@phosphor-icons/react` is gone from `apps/web/package.json` and from `package-lock.json` (0 occurrences). `@solar-icons/react` is pinned to `2.5.0`, the current stable release.
- **Single-icon imports are possible.** `@solar-icons/react` publishes one module per icon under a per-weight subpath, for example `@solar-icons/react/bold-duotone/dumbbell-small`. Each module imports only a shared 1.3 kB base component. Nothing had to be worked around.
- **Build, lint, format check, tests.** All exit 0.
  - API: 3 test files, 7 tests passed.
  - Web: 10 test files, 126 tests passed.
- **Production script size.**

  | | Raw | Gzipped |
  |---|---|---|
  | Before (Phosphor) | 395.04 kB | 121.91 kB |
  | After (Solar) | 363.97 kB | 115.92 kB |
  | Difference | −31.07 kB | −5.99 kB |

  The bundle contains exactly 20 icon names, one per icon used, out of the 1530 icons the package ships per weight. The rest is React, React DOM and React Router.
- **No 404.** Loading "/" and "/style-guide" in headless Edge produced 9 responses, all 200 and all on the app's own origin, including `/favicon.svg`. There is no request for `/favicon.ico` any more.
- **Screenshots**, in `docs/reports/0003-design-system/`:

  | File | Size | Content |
  |---|---|---|
  | `style-guide-desktop.png` | 1440×5469 | "/style-guide" at 1440 wide, full page |
  | `home-desktop.png` | 1440×900 | "/" |
  | `style-guide-mobile-drawer-open.png` | 390×844 | "/style-guide", drawer open |
  | `style-guide-mobile-drawer-closed.png` | 390×844 | "/style-guide", drawer closed |
  | `sidebar-closeup.png` | 466×920 | the sidebar alone at 1440 wide, device scale factor 2 |
- **Documents.** ADR-0007's status line now reads "Status: Accepted. The icon family is superseded by ADR-0008."; nothing else in that file changed. `ADR-0008-icon-family.md` was compared programmatically with the block in the spec: identical. README.md ends with a "Credits" section holding exactly the required sentence.
- **Compliance.** No comments in hand-written files. No Git command was run. The only dependency change is the icon package swap. No instruction file addressed to development tools exists, and no file mentions the tools used to produce the code. "Phosphor" appears only where the spec, ADR-0007, ADR-0008 and this report refer to the icon library that was replaced.

### Acceptance criteria, original task
- **Style-literal guard.** `apps/web/test/style-literals.test.ts` scans every `.css` file under `apps/web/src` outside `style/` (14 files). Demonstration: I appended `color: #ef6818; font-family: Arial; padding: 12px;` to `Button.module.css`; the run failed with 1 failed and 122 passed tests, the failing test being "contain no color, font, shadow or length literal" with 3 violations. I restored the file and the suite passed again.
- **Test coverage.** Every area has an accent, an edge and a tint; contrast is computed in the test for every text and link color on each surface where it is used, with a 4.5:1 minimum; the date and time formatters; each component in each of its states; both routes.
- **Fonts load from the app.** The four font files are served from `/assets/`: `plus-jakarta-sans-latin-400`, `-500`, `-600` and `ibm-plex-mono-latin-400`, all `.woff2`. The browser reported all four faces loaded, and no request left the origin.
- **Tabular figures.** Plus Jakarta Sans supports them (`tnum` is in its feature table). KPI numbers, delta badges, sidebar counts and token values use `font-variant-numeric: tabular-nums`; the browser confirmed the computed value.
- **visual-reference.md** changed only in its last section, replaced as Part D says.

### Icons
All imports are from `@solar-icons/react`, one icon per path.

| Use | Weight | Path | Export |
|---|---|---|---|
| body | BoldDuotone | `bold-duotone/scale` | `ScaleIcon` |
| sleep | BoldDuotone | `bold-duotone/moon-sleep` | `MoonSleepIcon` |
| activity | BoldDuotone | `bold-duotone/dumbbell-small` | `DumbbellSmallIcon` |
| heart | BoldDuotone | `bold-duotone/heart-pulse` | `HeartPulseIcon` |
| drinks | BoldDuotone | `bold-duotone/waterdrop` | `WaterdropIcon` |
| social | BoldDuotone | `bold-duotone/confetti` | `ConfettiIcon` |
| brand mark | Bold | `bold/heart-pulse` | `HeartPulseIcon` |
| search field | Linear | `linear/magnifier` | `MagnifierIcon` |
| open drawer | Linear | `linear/hamburger-menu` | `HamburgerMenuIcon` |
| close drawer | Linear | `linear/close` | `CloseIcon` |
| add row, primary button | Linear | `linear/add` | `AddIcon` |
| pill and user chip chevron | Linear | `linear/alt-arrow-down` | `AltArrowDownIcon` |
| notifications | Linear | `linear/bell` | `BellIcon` |
| help | Linear | `linear/question-circle` | `QuestionCircleIcon` |
| style guide | Linear | `linear/palette` | `PaletteIcon` |
| settings | Linear | `linear/settings` | `SettingsIcon` |
| pill calendar | Linear | `linear/calendar-minimalistic` | `CalendarMinimalisticIcon` |
| positive delta | Linear | `linear/arrow-right-up` | `ArrowRightUpIcon` |
| negative delta | Linear | `linear/arrow-right-down` | `ArrowRightDownIcon` |
| neutral delta | Linear | `linear/minus` | `MinusIcon` |

Area glyphs get their second tone from the icon itself: the duotone shape is drawn in the current color at 50% opacity, so the area accent token remains the only color involved. Sizes come from `--size-icon` and `--size-icon-sm` through the `Icon` component's CSS Module.

A lint rule forbids importing `@solar-icons/react` or a bare weight path anywhere in `apps/web`, so the whole set cannot be bundled by accident. Demonstration: two temporary imports, `@solar-icons/react/linear` and `@solar-icons/react`, produced:

```
apps\web\src\ui\Icon\Icon.tsx
  1:1  error  '@solar-icons/react/linear' import is restricted from being used by a pattern. Import one icon from its own path, such as @solar-icons/react/linear/add, so the whole icon set is never bundled  no-restricted-imports
  2:1  error  '@solar-icons/react' import is restricted from being used by a pattern. Import one icon from its own path, such as @solar-icons/react/linear/add, so the whole icon set is never bundled         no-restricted-imports
```

Both lines were removed and lint exits 0 again.

### Favicon
`apps/web/public/favicon.svg` is a 20×20 SVG: a near-black rounded square (radius 6) holding the Bold `heart-pulse` path in white at half scale, the same geometry as the brand mark. `index.html` declares it, so no icon request falls back to `/favicon.ico`. A test compares its two colors with `action.primary` and `text.onPrimary` of the light theme.

### Dependencies (web workspace, pinned exactly)
| Package | Version |
|---|---|
| @fontsource/plus-jakarta-sans | 5.3.0 |
| @fontsource/ibm-plex-mono | 5.3.0 |
| @solar-icons/react | 2.5.0 |
| react-router | 8.5.1 |

`npm audit` still reports the same 10 moderate findings (minimatch through lint tools), accepted in the spec.

### Edge colors adjusted for contrast
Two edges failed 4.5:1 as link text on their tint and were darkened minimally (uniform RGB scaling):

| Area | Original edge | Ratio on tint | Adjusted edge | Ratio on tint |
|---|---|---|---|---|
| body | #d25917 | 3.78 | #bd5015 | 4.53 |
| activity | #168677 | 4.28 | #158273 | 4.51 |

The other four pass unchanged: sleep 6.61, heart 5.45, drinks 4.89, social 5.33. Accents are unchanged, as approved.

### Text contrast
| Text token | Value | Lowest ratio on its surfaces |
|---|---|---|
| text-primary | #141414 | 16.17 (hover surface) |
| text-secondary | #5c5c5c | 5.87 (hover surface) |
| text-muted | #6b6b6b | 4.68 (hover surface) |
| text-on-primary | #ffffff | 14.0 or more on the primary action and its hover |
| delta positive | #177245 on #e8f6ee | 5.34 |
| delta negative | #b42318 on #fdecec | 5.76 |
| delta neutral | #5c5c5c on #f0f0f0 | 5.87 |

### Tokens
- Defined once in TypeScript: `style/tokens/scale.ts` (type, spacing, radii, borders, sizes, motion, opacity, breakpoint), `style/tokens/theme.ts` (the `Theme` type) and `style/themes/light.ts` (the only theme).
- `toCustomProperties(theme)` flattens them into custom properties; `applyTheme(theme, root)` sets them on the document root in `main.tsx`. A dark theme is one more `Theme` object.
- Each text style is one `font` shorthand property, for example `--text-body: 400 13px/20px "Plus Jakarta Sans", system-ui, sans-serif`.
- The style guide lists every token with its name and value; a test checks that none is missing from the page.

### Components
| Component | States covered by tests |
|---|---|
| AppShell | wide; narrow; exactly at and just below 768 px; drawer opened; closed by button, scrim, Escape and link |
| Sidebar, SidebarSection | navigation landmark, header, labelled section |
| SidebarItem | inactive, with count, active, as link, click |
| SidebarAddItem | muted row, click |
| AreaGlyph | six areas, six different icons, decorative and labelled |
| Button | secondary, primary with icon, click, disabled |
| IconButton | click, disabled |
| PillSelect, PillGroup | value, icon and chevron; click; joined group |
| SegmentedControl | selected option, change |
| SearchField | value and placeholder, typing |
| UserChip | name, initial, click |
| EntryCard | six areas, without link, with link |
| KpiCard | positive, negative and neutral delta; with and without unit and comparison |
| Brand | mark and name |
| favicon | theme colors, geometry, declaration in the page |

### Narrow screens
Below 768 px the sidebar leaves the layout and opens as a 280 px drawer over a scrim, from an icon button in the top bar. At 390×844 the browser measured a document width of exactly 390 px and no element of the content area extending past the right edge, with the drawer closed and open.

## Commands
- `npm view <package> version|peerDependencies|exports`, `npm pack` of the font and icon packages into a temporary folder to read their feature tables, module layout and license.
- `npm install -w @lifeos/web --save-exact` for the allowed packages, `npm uninstall -w @lifeos/web @phosphor-icons/react`.
- `npm run build`, `npm run lint`, `npm run format`, `npm run format:check`, `npm run test`, `npm run test -w @lifeos/web`, `npx eslint <file>`.
- `npx vite preview --port 4173 --strictPort` in `apps/web`, then headless Microsoft Edge 157 driven through its DevTools protocol by Node.js scripts kept outside the repository: screenshots, response log, layout measurements, font check.
- Node.js and `grep` for the contrast table, the icon names present in the bundle, the verbatim comparison of ADR-0007 and ADR-0008, and the compliance scans.
- `npm audit`.

## Changes
- `apps/web/package.json`, `package-lock.json`: `@solar-icons/react` replaces `@phosphor-icons/react`; the fonts and router are unchanged.
- `apps/web/vite.config.ts`: `css: true` for tests.
- `apps/web/index.html`: the favicon link.
- `apps/web/public/favicon.svg`: new.
- `apps/web/src/style/`: `tokens/areas.ts`, `tokens/scale.ts`, `tokens/theme.ts`, `themes/light.ts`, `custom-properties.ts`, `color/contrast.ts`, `format/date-time.ts`, `fonts.ts`, `global.css`, `index.ts`, and tests `tokens.test.ts`, `format/date-time.test.ts`.
- `apps/web/src/ui/`: one folder per component (`AppShell`, `AreaGlyph`, `Brand`, `Button`, `EntryCard`, `Icon`, `IconButton`, `KpiCard`, `PillSelect`, `SearchField`, `SegmentedControl`, `Sidebar`, `UserChip`), each with its CSS Module; `area-labels.ts`, `index.ts`; tests `AppShell.test.tsx`, `Sidebar.test.tsx`, `Button.test.tsx`, `controls.test.tsx`, `cards.test.tsx`.
- `apps/web/src/features/style-guide/`: `StyleGuidePage.tsx`, five section files, `guide-layout.tsx`, `guide-tokens.ts`, `style-guide.module.css`.
- `apps/web/src/app/`: `App.tsx` and `main.tsx` rewritten; new `AppLayout.tsx`, `AppSidebar.tsx`, `routes.tsx`, `paths.ts`, `routes.test.tsx`; `App.test.tsx` removed.
- `apps/web/test/`: `setup.ts` updated; new `viewport.ts`, `style-literal-guard.ts`, `style-literals.test.ts`, `favicon.test.ts`.
- `eslint.config.mjs`: the icon import restriction.
- `README.md`: the Credits section.
- Removed the `.gitkeep` files of `style`, `ui` and `features`, which now have content.
- `docs/design/visual-reference.md`, `docs/decisions/ADR-0007-design-system.md`, `docs/decisions/ADR-0008-icon-family.md`, `docs/specs/0003-design-system.md`, `docs/reports/0003-design-system.md` and its five screenshots.

## Deviations
1. **The icon import restriction lives in every web layer.** Approval answer 5 allowed the rule. Flat lint configs let a later block replace `no-restricted-imports` entirely, so putting the rule only on `apps/web/**` left it inactive inside `src/style`, `src/ui`, `src/data`, `src/features`, which is where icons are imported. The pattern is now added to each web layer boundary as well, and the demonstration above shows it firing inside `src/ui`.
2. **`Icon` has no `weight` prop any more.** In Solar the weight is the import path, so the prop would have been meaningless.
3. **The favicon holds two color literals**, as approved, guarded by a test that compares them with the light theme tokens. It is a static asset served as is, so it cannot read custom properties.
4. **`dumbbell-small` for activity**, per approval answer 2, rather than the plain `dumbbell` named in the correction.
5. **AppShell props.** The first plan listed `sidebar`, `topBar`, `children`. It is `sidebar`, `topBarStart`, `topBarEnd`, `children`, so the shell can place the drawer button, the search field and the actions without layout CSS in the app layer.
6. **Tokens added beyond the first plan's list.** Text styles `caption-strong` (12/16, 500) and `title` (14/20, 600, used by the wordmark); sizes `icon-sm` 12, `mark` 20, `avatar` 20, `search` 280, `card-min` 200, `swatch` 40, `content-max` 1120; `opacity-disabled` 0.45.
7. **Tokens changed from the first plan.** `size-control-sm` is 24 px, not 28: it is the segment height inside a 32 px segmented track. The hatch line is #f0eff0, not #efefef, to stay closer to the canvas tint.
8. **Components beyond the Part B list.** `Icon`, `Brand`, `PillGroup` and the `areaLabels` map.
9. **The mark's glyph** is the Bold `heart-pulse` icon, the same drawing as the heart area, in white on near black.
10. **Drawer animation.** The drawer is not mounted while closed, so it animates when opening and disappears at once when closing.
11. **Guard scope.** The style guard is stricter than asked: it also rejects `rem`, `em`, `pt`, `ch` and `ex` lengths, shadows, and a `font` shorthand not taken from a token. A second test rejects any `var(--…)` that the theme does not define. It allows percentages, viewport units, unitless numbers and the `transparent` keyword.
12. **Inline styles in the style guide.** Swatches, type samples, spacing bars and radius samples set one inline property to `var(--token)`, so each sample is drawn from the token it documents. No literal is involved.
13. **Chart swatch geometry.** Sample bar heights are percentages in the style guide's CSS Module. They are drawings of the tokens, not tokens.
14. **Latin subset only.** Only the `latin` subset of both fonts is imported, since the product is English only. It covers "Loïc". The build also emits `.woff` fallbacks, which no current browser requests.
15. **Test files.** `controls.test.tsx` and `cards.test.tsx` each cover several small components, instead of one test file per component as planned. Coverage is unchanged.
16. **`css: true` in the test configuration.** The guard needs the real stylesheets; without this setting the test runner replaces them with empty modules.
17. **Inert controls.** Area rows, "Add area", "Settings", the search field, the help and notification buttons and the user chip do nothing, because their screens are out of scope. "Style guide" is the only working link.
18. **Scrim.** `--color-scrim` is an `rgba()` value. It carries no text, so it is not part of the contrast test.

## Proposals for later specs
1. A link from the wordmark to "/".
2. A closing animation for the drawer, and a focus trap inside it.
3. A dark theme object, now that every color is a token.
4. Split the script into chunks if its size matters on the Pi: it is 363.97 kB raw, 115.92 kB gzipped, almost entirely React, React DOM and React Router.
5. A README line pointing to "/style-guide".
6. A PNG or ICO fallback next to the SVG favicon, if a browser without SVG icon support ever has to be supported.

## Open questions
None.
