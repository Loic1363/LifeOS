# Report 0029 — Themes, Settings and profile

## Status

Complete. The seven acceptance criteria are met, and Part F (style guide by theme) is built. Eight things to read first:

- **Apply the migration before you start your API.** `20261118210000_settings_and_profile` exists as a file and is applied to `lifeos_test` only. Run `npm run db:migrate`, then `npm run dev:api`. Without it the settings and profile routes fail, the top bar shows no name and the milestones engine cannot run.
- **Default is unchanged, to the pixel.** Five pages before and after at 1920 × 1080: 0 differing pixels on Sleep, Calendar, Gym and Character; 1 pixel on Today, by one level out of 255, at the same place where two "before" runs already differ. Its 262 custom properties have the values they had.
- **Default Dark passes every contrast rule with the candidate accents; I changed none of them on screen.** The three close pairs are at 41.3, 41.7 and 41.3.
- **Default has ten marks below 3 : 1, not eight.** The eight you confirmed (neutral bar, soft and softest stack segments, reference line, each on the sheet and on the page), and two I had not seen: the Body square on the sidebar and on the Body tint, both 2.94 : 1. All ten are named exceptions in the test, Default only. See Open questions 1.
- **Your processes.** `dev:api` was listening on port 4000 while I prepared the plan. When I went to stop it after your answer, nothing listened on 4000 or 5173 any more: I stopped nothing of yours, and nothing listens there now. My own API (4100) and web server (5174) are stopped.
- **`lifeos` was not touched.** Same row counts and same last migration (`20261117183000_coins_and_missions`) at 20:31 and at 21:28, and none of the three new tables. `lifeos_test` was seeded again at the end.
- **The API side was written by a parallel agent of this session, under my instructions.** I ran all its tests again in the final checks and exercised every new route live.
- **Not seen on screen:** the two component variants (`cardSurface: plain`, `chartCurve: straight`). No shipped theme uses them; they are covered by tests with the test theme only. The full list is under Deviations 30.

`docs/reports/0029-progress.md` was updated after Phase 1, twice during Phases 4 to 6, after Phases 6 and 7 and twice during Phase 8, but not at the end of Phases 2, 3, 4 and 5 one by one; it is folded into this report and deleted. Its first entries carried clock times I had estimated instead of read; I corrected them at 21:13, and every time below comes from the clock or from a log.

## Results

### Checks

Run from the repository root on Wednesday 18 November 2026 between 21:26 and 21:28, after the last change, with nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 20 files / 282 tests, api 182 / 2552, web 123 / 2432 |
| `npm run test:integration` | 19 files / 245 tests |

| Moment | contracts | api | web | integration |
| --- | --- | --- | --- | --- |
| Start of the task (Report 0028) | 18 / 263 | 174 / 2454 | 109 / 2267 | 16 / 215 |
| After Phase 2, 20:35 | 20 / 282 | not run | not run | not run |
| Theme refactor, 20:45 | 20 / 282 | not run | 109 / 2267, one failing | not run |
| After Phase 6, 21:13 | 20 / 282 | 182 / 2552 (the agent's run) | 123 / 2431 | 19 / 245 (the agent's run) |
| End, 21:28 | 20 / 282 | 182 / 2552 | 123 / 2432 | 19 / 245 |

The web bundle grew from 1,042 kB to 1,074 kB (gzip 309 to 319 kB).

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | The migration exists as a file and applies cleanly to `lifeos_test`; `lifeos` not modified | Met. Applied three times to `lifeos_test`: by the integration tests, and twice by `prisma migrate deploy` on the data as it was before the task (21:14 and 21:25). |
| 2 | Switching in Settings or in the profile menu changes every page at once, is the same after a reload and on another browser, first paint without flash | Met, in tests and live (below). One limit: a browser whose local copy is out of date shows the earlier theme for about 70 ms. |
| 3 | Default unchanged; Default Dark passes the contrast tests and every page is readable | Met. |
| 4 | A test theme file added in a test is picked up with no component change | Met. `apps/web/test/themes/test-contrast.ts`, 10 tests in `test/theme-pickup.test.tsx`. |
| 5 | The profile panel saves name, photo, birth date and height; name and photo in the top bar; the birthday achievement uses the birth date | Met, in tests and live. |
| 6 | Build, lint, format:check, test, test:integration | Met. |
| 7 | Screenshots | Met: 28 files in `docs/reports/0029-themes-and-settings/`. |

### Default, before and after

Both sets were taken in headless Microsoft Edge 157 at 1920 × 1080 on the same data (a dump of `lifeos_test` restored before the second set), with the browser clock frozen at 20:45, so the timer did not need masking. The second set was retaken at 21:25 with the final code.

| Page | Differing pixels | Two "before" runs against each other |
| --- | --- | --- |
| Today | 1 (one level, at 263, 1016) | 1, the same pixel |
| Sleep | 0 | 0 |
| Calendar | 0 | 0 |
| Gym | 0 | 0 |
| Character | 0 | 0 |

### Default Dark

| Token | Value |
| --- | --- |
| Sidebar, top bar, page, sheet, hover | `#111111`, `#141414`, `#161616`, `#1e1e1e`, `#2a2a2a` |
| Hairline, soft hairline, control border | `#2c2c2c`, `#252525`, `#3a3a3a` |
| Ink, secondary, muted | `#f2f2f2`, `#c8c8c8`, `#a8a8a8` |
| Positive, negative | `#5ad097`, `#ff8b7b` |
| Primary button | `#f2f2f2` with `#141414` text |
| Chart: quiet bar, emphasis, line, reference | `#6e6e6e`, `#f2f2f2`, `#8a8a8a`, `#8f8f8f` |
| Drawings: fill, mist, tone, ground, shade, dark, outline | `#1e1e1e`, `#2a2a2a`, `#3d3d3d`, `#4a4a4a`, `#6a6a6a`, `#c8c8c8`, `#f2f2f2` |

| Area | Accent | On the sheet |
| --- | --- | --- |
| Body | `#d86e41` | 4.9 : 1 |
| Sleep | `#6c7eff` | 4.8 : 1 |
| Activity | `#27b393` | 6.3 : 1 |
| Heart | `#ec74f0` | 6.6 : 1 |
| Drinks | `#1c91d8` | 4.8 : 1 |
| Social | `#ff5a9c` | 5.7 : 1 |
| Learning | `#dea416` | 7.5 : 1 |
| Gym | `#82ba1e` | 7.1 : 1 |

- Tints are the accent mixed at 14 % into the sheet, tint lines at 34 %, link colours the accent mixed at 70 % with white; tile tints keep the 62 % rule.
- 79 text pairs at 4.5 : 1 or more and more than 90 mark pairs at 3 : 1 or more are checked per theme (`style/theme-contrast.ts`). Default Dark misses none.
- Heart and Social are 41.3 apart, Sleep and Heart 41.7, Body and Learning 41.3; every pair of accents is 40 or more apart; Gym stays 45 or more from the others and from the positive green.
- The gym figures and the pixel drawings have a light outline on a dark fill.

### First paint, frame by frame

Sampled on every animation frame of a load, with Default Dark stored by the API.

| Situation | What was drawn |
| --- | --- |
| Local copy says Default Dark | Dark background from the first frame (29 ms); the page drawn dark at 351 ms. No light frame. |
| No local copy (a browser that never opened LifeOS) | Nothing drawn until the settings answer; the first drawn frame, at 344 ms, is dark. Default is never shown. |
| Local copy says Default (theme changed elsewhere) | Default for 7 frames (330 to 394 ms), then Default Dark, and the local copy corrected. |

### Live run

Headless Edge against my own instances.

- **Settings.** Four sections: Appearance, Profile, Goals, Garmin. Choosing "Default Dark" restyled the page at once and stored `default-dark`; choosing "Default" put it back; the local copy followed each time.
- **Account menu.** "Edit profile", "Settings", then "Default" checked and "Default Dark"; the focus lands on "Edit profile". Choosing "Default Dark" there changed the theme without leaving the page; it held on another page and after a reload.
- **Profile panel.** Opened with the focus on "Display name". I set 12 April 1990, typed 183 and uploaded a real 1920 × 1080 picture: stored as a 512 × 512 PNG of 69 kB, shown in the panel, in the Settings page and in the top bar; "36 years old"; "Saved".
- **Birthday achievement.** Locked without a birth date ("0 of 1 week"). Still locked with 12 April after I made the week of 19 October dry in `lifeos_test`. Unlocked as soon as the birth date became 21 October, dated 25 October 2026, +50 coins, and the chest played it over the Character page.
- **Artwork per theme.** With `ARTWORK_PATH` on a scratchpad folder holding `chest/coin.png`, `default-dark/chest/coin.png` and `pixel-art/chest/coin.png`: the listing gave the three files; the Shop page loaded the shared coin in Default and the Default Dark coin in Default Dark; a file outside the five folders answered 404. Your `artwork/` folder was not touched.
- **Garmin.** My instance has no key and no automatic sync, so the section read "Not set up: no Garmin key on the server", "Garmin not set up", "Automatic sync: Off". The configured case is covered by tests only.

### Screenshots

In `docs/reports/0029-themes-and-settings/`, headless Microsoft Edge 157, device scale 1.

| File | Content |
| --- | --- |
| `default-{today,sleep,calendar,gym,character}-before.png`, `-after.png` | The five pairs for Default, 1920 × 1080 |
| `settings-1920.png` | The Settings page in Default |
| `profile-menu.png` | The open account menu, cropped to the top right corner |
| `profile-panel.png` | The profile panel with the photo, the birth date, the height and the age |
| `today-dark.png`, `sleep-dark.png`, `drinks-dark.png`, `calendar-dark.png`, `learning-dark.png`, `gym-dark.png`, `guided-dark.png`, `character-dark.png`, `achievements-dark.png` | Default Dark at 1920 × 1080 |
| `chest-dark.png` | The chest over Character: "Gold badge unlocked, Dry birthday week, +50 coins" |
| `today-dark-390.png` | Today in Default Dark at 390 px, whole page |
| `style-guide-colours-default.png`, `style-guide-colours-dark.png` | The Colours section previewed in each theme, the application staying in Default |
| `style-guide-compare-charts.png` | "Charts and insights" in Default and Default Dark side by side |
| `style-guide-menu-390.png` | The section menu at 390 × 844 |

### What was built

| Part | Content |
| --- | --- |
| A, theme model | A theme is one object: id, label, scheme, colours with the pixel palette, hatch, chart colours, gym figure tokens, shadows, the scale (fonts, text styles, spacing unit, radii, borders, sizes, gutters, chart and calendar metrics, breakpoints, motion, sprite and chest timings) and two variants. Every `.ts` file of `apps/web/src/style/themes` is a theme, found by a glob. `ThemeProvider`, `useTheme` and `ThemeScope` in the ui layer. 26 modules that read sizes or timings as constants now read the active theme. |
| A, artwork | `artwork/<theme-id>/…`, then `artwork/…`, then the generator. |
| A, guard | Three more checks: no colour literal in `.ts` and `.tsx` outside the style layer, none in the inline script of `index.html`, the same property names in every theme. It caught one literal of mine, in a test. |
| B, themes | `themes/default.ts` (today's values) and `themes/default-dark.ts`. |
| C, menu and Settings | `UserMenu` in the top bar; `/settings` with Appearance (a miniature of each theme drawn in that theme), Profile, Goals (summaries and "Edit goals"), Garmin (key, expiry, last sync, interval, "Sync now"). `GET` and `PUT /api/settings`. A local copy for the first paint and a script in `index.html`. |
| D, profile | `GET` and `PUT /api/profile`, `PUT` and `DELETE /api/profile/photo`, `GET /api/profile/photos/:id`; the panel saves by itself; the photo is centre-cropped and shrunk to 512 px in the browser; `"around": "birthday"`. |
| E, ADR | `docs/decisions/ADR-0030-themes.md`, the text of the spec under the headings of ADR-0019. |
| F, style guide | Fifteen sections, each at `/style-guide/<section>`, with a section menu; a theme selector that previews inside the guide only; "Compare" with two themes side by side; `?theme=` and `?compare=` in the address. |
| Documents | `docs/design/themes.md` (how to add a theme), `architecture.md`, `character-assets.md`, `visual-reference.md`, `ideas.md` (your two edits), `artwork/README.md`. |

**What the sidebar "Settings" entry held:** only a button that opened the goals panel. It is now a link to `/settings`; the goals panel opens from "Edit goals" there and from Today, as before.

**Places that cannot follow a theme:** `favicon.svg` (a static file, it keeps the mark of Default); drawn artwork files, which bring their own colours, hence the folder per theme; covers, posters and the profile photo; the first load of a browser with no local copy, which draws nothing until the API answers; a browser with an out-of-date local copy, for about 70 ms.

## Deviations

1. **Ten named exceptions in Default, not eight.** The Body square (`#ef6818`) is at 2.94 : 1 on the sidebar surface and on the Body tint. An existing test already allowed 2.8 for the tile line.
2. **Default gained custom properties.** The four groups of the plan (`--color-pixel-*`, `--figure-*`, `--hatch-*`, `--shadow-*`) and four sizes: `--size-theme-preview`, `-height`, `-rail` and `--size-guide-menu`.
3. **Applying a theme also sets `color-scheme` and the background of the page element.** In Default that is `light` and the page colour, with no visible change.
4. **The page attribute `data-theme` reads `default`,** where it read `light`. No stylesheet used it.
5. **A fault found live and fixed.** After a switch away from an out-of-date local copy, the page element kept the colour that copy had given it. `applyTheme` now sets it; a test covers it.
6. **The pixel canvas paints from the palette of the theme object,** no longer from computed styles. `readPixelPalette` and `PALETTE_PROPERTIES` are gone.
7. **The spacing step names are not per theme;** a theme changes the spacing unit.
8. **Pure modules take the scale as an argument with the default scale as default** (chart geometry, month capacity, detail card position, chest timeline, entrance duration), so their existing tests are unchanged.
9. **`cardSurface: plain` covers day tiles, entry cards and calendar events** and nothing else; it adds no border.
10. **Shadows.** `--shadow-overlay` is wired to the menus, the search popover, the event detail card, the chart tooltip, the side panel, the drawer and the chest dialog; `--shadow-raised` to the Today sheet and the Settings sections. Both are `none` in both themes.
11. **A stored theme that is not installed** shows Default with a sentence in Settings; nothing is saved until you choose.
12. **The settings are read again when the window regains focus,** so a change made on another device shows without a reload.
13. **Without a local copy the first render waits for the settings,** 1.5 s at most; `main.tsx` uses a top-level `await` for it.
14. **Settings sections.** Appearance, Profile, Goals, Garmin. "Profile" and the expiry date of the Garmin key are the two settings I added as already backed by data.
15. **"Connection state" is whether a key is set on the server,** and "Key rejected by Garmin" when the last sync failed that way. The API does not test the connection.
16. **Photo.** A PNG stays a PNG, so its transparency is kept; anything else becomes a JPEG. A square picture of 512 px or less in an accepted format is sent as it is. The API checks the format and the 2 MB limit, not that the picture is square.
17. **The photo routes answer 200 with the profile;** the web reloads the profile after them.
18. **A missing row** in `app_settings` or `profile` reads as the default and is written again at the next save, as `goals` behaves.
19. **"Loïc" is in three places:** the migration, `domain/profile/profile.ts` (the reset by `db:seed` and the missing-row case) and the reset of the integration tests.
20. **Birthday.** The 29 February rule applies to `"birthday"` only; an explicit `"02-29"` still matches leap years only. A past dry birthday week unlocks at once, dated on its Sunday. A later change of birth date removes nothing.
21. **`db:seed` resets the theme and the profile;** a chosen theme or a filled profile alone does not make it ask for confirmation.
22. **Constructor arguments.** `RunMilestones` and `GetMilestones` take a profile reader, `GetGarminStatus` the sync interval, `DemoDataSeeding` the settings and the profile; their call sites and tests were updated.
23. **`CoverImageError` is now the shared `ImageFileError`** under its old name; its `name` property reads `ImageFileError`.
24. **Style guide sections.** Your twelve, plus the existing "Learning", "States" and "Formats". "Entry controls" sits under "Controls", "Sheet" under "Cards and sheets", "Hatched surface and chart tokens" under "Charts and insights". The day tiles left "Cards" for their own section.
25. **Each section has its own route and renders alone, but the sections are not separate bundles.** See Open questions 3.
26. **Compare.** The two sides sit in one page flow, so they scroll down together by construction; their sideways scroll is kept in step by code. Each side is half as wide as the single view.
27. **`/style-guide` and an unknown section** open "Colours"; an unknown `?theme=` shows the theme of the application.
28. **A deprecated call replaced.** `fetchQuery` is deprecated in the installed TanStack Query; `settingsWithin` uses `query`.
29. **My own slips, all in `lifeos_test` or in my tools.**
    - After restoring the "before" dump, the first `migrate deploy` failed with "relation app_settings already exists": the restore does not drop newer tables. I dropped the three tables there and applied it again.
    - A `curl` from my shell stored the display name with a broken "ï". I rewrote it from Node; the first chest screenshot showed it, so I put its two gains back to "not shown" in `lifeos_test` and took it again.
    - The Compare switch stretched across the bar in its first screenshot; I narrowed it and retook the four style guide screenshots.
30. **Not verified live:**
    - the two variants on screen (tests only);
    - a real phone, and any browser but Edge 157;
    - a second physical device: "another browser" was an emptied and an out-of-date local storage;
    - the Garmin section with a real key, and "Sync now" (tests);
    - "Remove photo" from the panel, a JPEG upload, and the refusals of the panel (tests; the API routes were called live);
    - the keyboard in the account menu (tests);
    - a 29 February birthday (tests);
    - the theme previews and Compare at widths other than 1920 and 390 px.

## Open questions

1. **Body square in Default, 2.94 : 1.** Keep it as a named exception, or darken `#ef6818` slightly in a later task? That would change Default.
2. **The character in Default Dark** is an inverted line drawing: dark fill, light outline, so the hair reads white. It is readable; tell me if you prefer that it keep a light body on the dark page.
3. **Style guide bundles.** Do you want each section loaded as its own bundle? It would lighten the main bundle and make the route tests asynchronous.
4. **Out-of-date local copy.** About 70 ms of the earlier theme on a device where the theme was changed elsewhere. Acceptable, or should the first render always wait for the API?
5. **"Loïc" in `domain/profile/profile.ts`** (Deviation 19). Acceptable, or should the reset by `db:seed` use a neutral name?

## Proposals for later specs

1. Look at `cardSurface: plain` and `chartCurve: straight` on screen when the personal theme is designed, and adjust them then.
2. A crop control for the photo.
3. A favicon per theme, and a `theme-color` for the browser chrome.
4. Lift the quiet chart marks of Default to 3 : 1, if you want Default to pass without exceptions.
5. A lint rule for colour literals, beside the test.
6. Separate bundles for the style guide sections and the area pages (the bundle is 1,074 kB).
7. Remove `EntryCard` from the ui layer and the style guide (carried over).

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0029-themes-and-settings.md`, `docs/decisions/ADR-0030-themes.md`, `docs/design/themes.md`, `docs/architecture.md`, `docs/design/character-assets.md`, `docs/design/visual-reference.md`, `docs/ideas.md`, `artwork/README.md`, this report and its 28 screenshots |
| Configuration | `config/achievements.json` (entry `dry-birthday-week`) |
| Contracts | `src/settings/settings.ts`, `src/profile/profile.ts` and their specs, `src/garmin/garmin.ts` and its spec, `src/index.ts` |
| API, database | `prisma/migrations/20261118210000_settings_and_profile/migration.sql`, `prisma/schema.prisma` |
| API, domain | `domain/settings/*`, `domain/profile/*` (profile, birthday, profile-photo), `domain/pictures/picture-file.ts`, `domain/learning/cover-file.ts`, `domain/milestones/achievements/parameters.ts`, `history.ts`, `families/drinks.ts`, `domain/milestones/life-history.ts` |
| API, application | `application/settings/*`, `application/profile/*`, `application/milestones/life-history-reader.ts`, `run-milestones.ts`, `get-milestones.ts`, `application/garmin/get-garmin-status.ts`, `application/demo/demo-data-seeding.ts` |
| API, infrastructure | `prisma-settings-repository.ts`, `prisma-profile-repository.ts`, `milestones/folder-artwork-store.ts` |
| API, interface | `interface/settings/*`, `interface/profile/*`, `app.module.ts`, `repository/repository.module.ts`, `validation/contract-pipes.ts`, `garmin/garmin-response.ts`, `garmin/garmin.module.ts`, `milestones/milestones.module.ts`, `demo/demo-data-database.ts` |
| API, tests | `test/fake-settings-repository.ts`, `test/fake-profile-repository.ts`, `test/start-test-api.ts`, `test/demo-stores.ts`, `test/life-history.ts`, `test/achievement-history.ts`, `test/integration/test-database.ts`, and the specs beside each module |
| Web, style | `tokens/theme.ts`, `tokens/scale.ts`, `tokens/pixel.ts`, `themes/default.ts` (was `light.ts`), `themes/default-dark.ts`, `theme-registry.ts`, `registered-themes.ts`, `custom-properties.ts`, `first-paint.ts`, `theme-contrast.ts`, `color/derive.ts`, `figures/gym-figures.css` (generated), `index.ts`, `tokens.test.ts`, `themes.test.ts`, `first-paint.test.ts` |
| Web, ui | `ui/theme/*`, `ui/UserMenu/*`, `ui/UserChip/*`, `ui/pixel/themed-artwork.ts`, `use-themed-artwork.ts`, `canvas.ts`, `PixelCanvas.tsx`, the four pixel components, `ui/charts/*` (geometry, three models, four components, `use-chart-style.ts`, `use-chart-width.ts`), `ui/calendar/TimeGrid.tsx`, `MonthGrid.tsx`, `month-capacity.ts`, `EventDetailCard.tsx`, `ui/AppShell/use-narrow-viewport.ts`, `use-width-class.ts`, `ui/GymFigure/GymFigure.tsx`, seven stylesheets for the shadows and three for the card surface, `ui/index.ts` |
| Web, data | `endpoints/settings-endpoints.ts`, `profile-endpoints.ts`, `queries/settings-queries.ts`, `profile-queries.ts`, `query-keys.ts`, `index.ts` |
| Web, features | `features/settings/*`, `features/profile/*`, `features/images/shrink-image.ts`, `features/learning/shrink-cover.ts`, `features/style-guide/StyleGuidePage.tsx`, `guide-sections.tsx`, `guide-tokens.ts`, `DayTileSection.tsx`, six section files and the stylesheet, `features/rewards/chest-timeline.ts`, `use-chest-moment.ts`, `RewardsProvider.tsx`, `features/today/entrance.ts`, `use-day-row-arrangement.ts`, `today.module.css`, `features/milestones/CharacterPage.tsx` |
| Web, app | `main.tsx`, `App.tsx`, `first-theme.ts`, `AccountMenu.tsx`, `SettingsRoute.tsx`, `StyleGuideRoutes.tsx`, `AppLayout.tsx`, `AppSidebar.tsx`, `routes.tsx`, `paths.ts`, `index.html` |
| Web, tests and scripts | `test/themes/test-contrast.ts`, `test/test-themes.ts`, `test/theme-pickup.test.tsx`, `test/app-providers.tsx`, `test/default-theme-reference.json`, `test/style-literal-guard.ts`, `test/style-literals.test.ts`, `test/fake-api.ts`, `test/fake-garmin-api.ts`, `scripts/gym-figures/stylesheet.ts` and its test, and the tests beside each module |

No dependency was added.
