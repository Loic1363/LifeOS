Task 0029 — Themes, Settings and profile

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (theme model and registry, token coverage, dark palette, artwork per theme, persistence and first paint, profile menu, Settings page, profile data and photo, migration, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

Context
- Report 0028 (achievements and coins) is accepted. Two answers from it: the last chest card keeps waiting for "Done"; the harder missions keep their 15 and 50 coins.
- The project lead finds the current look functional but not yet to his taste. Before deciding what a new look should be, he wants the theme system itself: a Settings page with a theme choice, where a theme changes the whole visual aspect of LifeOS. This task builds the mechanism with two themes, "Default" (the current light look, the default) and "Default Dark". A more personal theme will be designed later as its own task.
- He also wants a profile menu: clicking his name in the top bar opens a menu with "Edit profile" and "Settings".
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/character-assets.md, docs/design/explorations/03-today-simplified/README.md (its dark rendition and contrast table), docs/decisions/ADR-0007, ADR-0008, ADR-0012, ADR-0014, ADR-0025, ADR-0028, ADR-0029, docs/reports/0024 to 0028, config/achievements.json, docs/ideas.md, the style layer (tokens, themes/light.ts, the style-literal guard), the top bar, the sidebar, the existing Settings entry and the goals panel in apps/web, and the related code in apps/api and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Theme model (ADR-0030)
1. A theme is a named, complete set registered in the style layer: every design token (colours including area accents, edges and tints, text, surfaces, hairlines, hatch, chart colours, illustration greys, gym figure tokens, pixel palettes of the character, badges and chest; fonts; sizes; radii; shadows; motion), plus optional component variants (propose the few that a theme may switch, for example card surface style or chart style), plus an optional artwork folder.
2. Every visible part of the application reads the active theme: pages, panels, charts, insight markers, calendar, day tiles, gym figures, pixel character, badges, chest, coin, style guide. Report any place that cannot follow and why. The style-literal guard must cover the new code.
3. Artwork per theme: artwork/<theme-id>/ is looked up first, then artwork/, then the generator (contract of docs/design/character-assets.md, extended).
4. Adding a theme later must be one new file in the style layer (and optionally an artwork folder), with no change to components. Document how in docs/design/themes.md.

Part B — The two themes
1. "Default": the current light look, unchanged (compare screenshots before and after on Today, Sleep, Calendar, Gym, Character).
2. "Default Dark": neutral dark surfaces, light ink, area colours lifted for contrast, starting from the dark rendition and contrast table of exploration 03 (watch the three close pairs it names). Every text at 4.5 : 1 or more on its surface, every colour square, chart mark and icon at 3 : 1 or more; tests assert it from the tokens. Gym figures, the pixel character, badges and chest must remain readable on dark (the outline becomes light where needed).

Part C — Profile menu and Settings
1. Clicking the user name in the top bar opens a menu: "Edit profile", "Settings", and the current theme as a quick switch.
2. A Settings page at /settings, also reached from the existing Settings entry of the sidebar (merge with whatever it holds today; report what it held). Sections:
   - Appearance: the theme choice with a small preview of each theme;
   - Goals: the existing goals, or a clear link opening the goals panel;
   - Garmin: connection state, last sync, sync interval as configured (read-only), "Sync now".
   Propose any other setting that is clearly useful and already backed by data; do not invent new features.
3. The theme choice is stored by the API (one per installation), so it is the same on every device. The page must paint in the right theme on first load with no flash of the other theme (keep a local copy for the first paint and reconcile with the API).
4. No automatic switching by system preference or time of day.

Part D — Profile
1. "Edit profile" opens a panel: display name (shown in the top bar), photo (upload, cropped square, shrunk in the browser like book covers, stored like covers), birth date, height in cm (optional).
2. The birth date feeds the "Dry birthday week" achievement of config/achievements.json: let its "around" parameter accept "birthday" and set it so in the catalogue; it stays locked while no birth date is set.
3. Age is shown in the profile panel, computed from the birth date.
4. No authentication, accounts or passwords in this task.

Part E — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0030 ---
ADR-0030 — Themes

Status
Accepted. Extends ADR-0007 (design tokens) and the artwork contract of ADR-0028.

Context
The look of LifeOS is defined by design tokens and a single light theme. The user wants to change the whole visual aspect from a Settings page and to add personal themes later, possibly with their own illustrations, without reworking components.

Decision
A theme is a complete named set of design tokens, with optional component variants and an optional artwork folder, registered in the style layer. Every component, chart and illustration reads the active theme; nothing visual is written outside it. Two themes exist: "Default", the current light look and the default, and "Default Dark". The choice is stored by the API for the installation and applied on first paint. Artwork is looked up in the theme's folder, then the shared folder, then the generator. There is no automatic switching.

Consequences
A new theme is one file and, if wanted, one artwork folder. Contrast rules are checked per theme by tests. Every future visual change goes through tokens, so themes stay complete.
--- END ADR-0030 ---

Acceptance criteria
1. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified.
2. Switching the theme in Settings or in the profile menu changes every page at once, is the same after a reload and on another browser, and the first paint shows the stored theme with no flash.
3. "Default" is visually unchanged (before and after screenshots of five pages); "Default Dark" passes the contrast tests and every page is readable in it.
4. A test theme file added in a test (not shipped) is picked up with no component change.
5. The profile panel saves name, photo, birth date and height; the name and photo show in the top bar; the birthday achievement uses the birth date.
6. Build, lint, format:check, test and test:integration pass; the report gives real counts.
7. Screenshots in docs/reports/0029-themes-and-settings/: settings-1920.png, profile-menu.png, profile-panel.png, and in Default Dark at 1920 × 1080: today-dark.png, sleep-dark.png, drinks-dark.png, calendar-dark.png, learning-dark.png, gym-dark.png, guided-dark.png, character-dark.png, achievements-dark.png, chest-dark.png; plus today-dark-390.png and five before/after pairs for Default.

Out of scope
- A new personal theme beyond Default Dark (next design task).
- Automatic switching, authentication, accounts.
- Backups (next task).

Save this spec verbatim in docs/specs/0029-themes-and-settings.md, write the report in docs/reports/0029-themes-and-settings.md, and print the full report at the end.

Plan 0029 approved, with these answers and one addition.

Answers
1. Stop it for me: stop only the dev:api process tree on port 4000 (root 24108). Leave the web server running; npm run build is allowed once the API is stopped.
2. Yes, choice 5: sizes and timings read from the active theme, about 20 files.
3. Yes, cardSurface and chartCurve as the two variants.
4. The candidate accents of choice 12, final values fixed on screen and reported.
5. Confirmed: Default's chart marks below 3 : 1 stay as they are, listed as named exceptions in the contrast test, Default only.
6. An automatic centre crop is enough.
7. Keep choice 18: wait for the settings answer, bounded at 1.5 s, then Default.
8. Summaries with "Edit goals", as choice 22.
9. Yes, "Loïc" written by the migration.
10. In docs/ideas.md, replace "Dark theme, after the light theme is complete" with nothing (it is done), and change "Dark theme and switchable themes, including a pixel-art theme" to "Pixel-art theme (the switchable themes exist since ADR-0030)".

Addition — Style guide by theme (Part F of this task)
1. The style guide gets a theme selector at its top. It previews any registered theme inside the style guide only (ThemeScope); it never changes the application theme.
2. The style guide is split into sections, each its own route under /style-guide/<section> with a section menu: Colours, Typography, Spacing and radii, Controls, Cards and sheets, Day tiles, Charts and insights, Calendar, Gym figures, Pixel character, Badges, Chest and coin, plus any existing section. No single long page; each section loads on its own.
3. A "Compare" mode shows the current section in two chosen themes side by side, at the same scroll position, so a difference between themes can be named precisely.
4. The test theme of choice 31 appears in the selector during tests.
5. Screenshots added to the report: style-guide-colours-default.png, style-guide-colours-dark.png, style-guide-compare-charts.png, style-guide-menu-390.png.

Also confirmed: the theme object and registry by glob, ThemeProvider, useTheme and ThemeScope, the new token groups and the three guard checks, the dark neutrals and derived colours, artwork lookup per theme, /api/settings with slug validation, the first-paint script without colour literals, reconcile and revert, UserMenu, the Settings page sections, /api/profile and the photo routes with the shared shrink module, the birthday parameter, the three-table migration, the tests of choices 30 to 33, the eight phases with the progress file, and the pixel comparison with the timer masked.

Proceed.
