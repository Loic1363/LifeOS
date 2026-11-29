# Report 0037 — Layout fixes: Files full page, style guide navigation, one spelling, plans in the month view

## Status

Complete. The seven acceptance criteria are met. Two open questions need you: old coin history entries keep British names (Open question 1), and the address of the first style guide section is still `/style-guide/colours` (Open question 2).

- **Where to look.** `docs/reports/0037-layout-fixes/` holds 13 images. Start with `files-before-1920.png` next to `files-after-1920.png`, then `guide-middle-1920.png` and `month-busy-1920.png`.
- **What changed.**
  - Files: on a desktop the explorer now fills the whole content area.
  - Style guide: the section list sticks one gutter below the top bar, and scrolls on its own when the window is too short for it.
  - Spelling: visible text is in American English (44 lines changed).
  - Calendar: on a desktop, the month view folds two plans or more of a day into "Plans · N".
  - Flaky test: the theme test passed 50 runs in a row.
- **Your processes and data.**
  - Nothing listened on port 4000 or 5173 at the start (14:08) or at the end (14:33). Port 4000 was never queried. `.env` was never opened or printed.
  - `lifeos` was not touched. `lifeos_test` on your development server was emptied by `npm run test:integration`, as always.
  - The demo data lived in a scratch PostgreSQL container of mine on port 5433, now removed. My API on 4100 and my web server on 5174 are stopped, and no headless browser of mine is left.

`docs/reports/0037-progress.md` was kept during the work. It is folded into this report and deleted.

## Choices

1. **"The same spacing as at the top of the page" is the page gutter.** At the top of a page, the content starts one gutter below the top bar. A sticky element now stops at the same distance:
   - 32 px below the bar from 1600 px wide (88 px from the top of the window);
   - 24 px below the bar under 1600 px (80 px).
2. **The shared value is in the style layer.**
   - `stickyTopsPx` in `style/tokens/scale.ts` computes, for each gutter, the top bar height plus the gutter. It gives the tokens `--sticky-top-narrow` (72 px), `--sticky-top-regular` (80 px) and `--sticky-top-wide` (88 px).
   - The shell picks the one that matches its width class, exactly as it already picked its padding. It gives its pages two properties, `--sticky-top` and `--page-gutter`, and its own paddings now use `--page-gutter` (the values are unchanged).
   - A page only writes `top: var(--sticky-top)`. It never needs to know about width classes.
3. **The style guide list on a phone stays where it was.** On a phone it is a block of 19 chips in seven rows (about 250 px) at the top of the page (`guide-top-390.png`). Making it stick would cover a third of the screen, so it scrolls away with the page as before (`guide-middle-390.png`). Every item is reachable by going back to the top. A sticky one-line version is under "Proposals".
4. **Files on a phone: the full-width approach, without degrading it.**
   - The list now runs from one edge of the screen to the other: no side border, no rounded corner.
   - Its check boxes and "…" buttons sit in the 16 px page gutter, lined up with the Up button, the search field and the menu button above.
   - Names gain 12 px on the left and 8 px on the right. The trash cards follow the same rule.
   - The page itself still scrolls on a phone, as every phone page does. The selection bar stays at the bottom (checked live).
5. **Month view: which plans are folded.**
   - On a desktop, a day with **two plans or more**, **timed plans included**, shows one line "Plans · N" with one mark per plan, in the order of their names.
   - The week view folds only the all-day plans, because a timed plan has its hour in the grid there. The month has no grid: a timed plan is just another line, so leaving it out would leave the day as crowded as before.
   - The line is the **first line of the day under the all-day bars**, the same order as in the week view, and it is one of the lines the day can show. When the day is full, what does not fit goes into "+ N more", as before.
   - Its name for assistive technology is the same as in the week view ("5 plans on Sun 29 Nov: Long run, Done on Sun 29 Nov; …"). It opens the day.
6. **A single plan keeps its name and its place.** An all-day plan stays a one-day bar and a timed plan stays a line at its hour, both opening their details, exactly as before. The phone month keeps one dot per item: the fold is a flag of the model (`foldPlans`) that the page sets on a desktop only.
7. **Spelling: visible text only.**
   - Addresses, identifiers, stored keys, test titles and documents keep their spelling. That includes the address `/style-guide/colours`, the unit `kilometres` of the contracts, the upload state `cancelled`, the achievement `run-on-labour-day` with its holiday key `labour-day`, the mission family `water-litres`, and function names such as `formatKilometres`.
   - "Canceled" is the usual American form.
   - The Belgian holiday of 1 May becomes "Labor Day". That is the spelling only: in the United States the name usually means the September holiday.
8. **The flaky test waits for the whole final state at once.** One `waitFor` now compares the error message, the theme shown, the theme applied to the document, the first-paint copy and the stored setting together. The behavior under test is unchanged. The second half of the test (a successful save after the failure) was left as it was: the error is cleared at the click itself, so it cannot race.

## Deviations

1. **The stylesheet guard accepts the two page properties of the shell.** `test/style-literals.test.ts` only accepted custom properties defined by the theme or by the same stylesheet. It now also accepts the properties the shell defines. A new test pins that list to exactly `--page-gutter` and `--sticky-top`, and checks that they are set from theme tokens. `test/style-literal-guard.ts` gained `definedCustomProperties`.
2. **The vocabulary pages use the shared offset too.** An episode scrolled into view on a vocabulary page used `scroll-margin-top: calc(var(--size-topbar) + var(--space-4))`, the same arithmetic written a second time. It now uses `var(--sticky-top)`. The episode therefore stops 24 or 32 px under the top bar instead of 16.
3. **Two small additions to the style guide.** The Layout group of "Spacing and radii" shows the three new tokens, because the "every token" test requires every token to appear in the guide. Its description gains one sentence about the sticky rule.
4. **A month line without a time no longer draws an empty time slot.** Only the folded line has no time.

## Part A — Files takes the whole page

| Measured live (Many files, 80 items) | Before | After |
| --- | --- | --- |
| 1920 × 1080: the explorer | 32 px padding; sheet 264–1888 × 88–1048 with a 1 px border and a 14 px radius | 232–1920 × 56–1080: from the sidebar to the right edge, from the top bar to the bottom; no padding, border or radius |
| The page | does not scroll | does not scroll |
| The file table | scrolls inside (3158 px in 820) | scrolls inside (3158 px in 886) |
| The status bar | 1015–1047, inside the frame | 1048–1080, the last line of the window |
| 1366 × 768 | — | same layout, the page does not scroll |
| 390 × 844 | list inset by 16 px, with a border and rounded corners; page scrolls | list edge to edge, rows in the gutter; page scrolls |

The inner structure did not change: the address bar, the toolbar, the navigation pane with Trash at its foot, the table, the preview pane, the status bar and their hairlines. Only the outer padding of `.explorer` and the border and radius of `.sheet` were removed. The lock screen and the other states of the page keep their padded frame. `docs/ideas.md`, "Files on desktop", says what was done and what remains.

## Part B — The style guide navigation

Measured live on `/style-guide/charts-and-insights`, a long section, scrolled to its middle:

| Window | Top bar ends | List starts | Items visible and clickable | Also checked |
| --- | --- | --- | --- | --- |
| 1920 × 1080 | 56 | 88 (32 px below) | 19 of 19 | a click on "Colors" opens it |
| 1366 × 768 | 56 | 80 (24 px below) | 19 of 19 | a click on "Colors" opens it |
| 1920 × 620 | 56 | 88 | 15 of 19, the rest inside the list | the list scrolls on its own: a wheel over it moved it by 126 px and the page did not move; "Formats" then opens |
| 390 × 844 | — | static at the top | 19 of 19 at the top of the page | unchanged (Choice 3) |

Before the change the list stuck at 16 px from the top of the window, so its first 40 px, the first item and part of the second, sat under the 56 px top bar.

The list scrolls on its own through these rules: `max-height: calc(100dvh - var(--sticky-top) - var(--page-gutter))`, `overflow-y: auto` and `overscroll-behavior: contain`. Because the list now clips what overflows, the focus ring of its links is drawn inside them.

**Every sticky element of the application**, found by `app/sticky-elements.test.ts`, which fails when a new one appears:

| Element | Sticks to | Offset problem? |
| --- | --- | --- |
| Style guide section list (`style-guide.module.css .menu`) | the window, at 16 px | **Yes, fixed:** `top: var(--sticky-top)` |
| Sidebar (`AppShell .rail`) | the top of the window, beside the top bar | No |
| Top bar (`AppShell .topBar`) | the top of the window | No, it is the top bar |
| Files table header (`thead .headCell, .checkCell, .fillerCell`) | the top of the table's own scroll area, under the toolbar | No |
| Files phone selection bar (`.phoneSelection`) | the bottom | No |
| Files drop hint (`.dropHint`) | the bottom | No |

Not sticky, but the same rule: the episode scroll margin of the vocabulary pages (Deviation 2).

## Part C — One spelling

Every visible text was searched: string literals and JSX text of the web app, messages of the API, the names and descriptions of the two catalogs. The search covered colour, grey, centre, metre, litre, labour, cancelled, labelled, -ise verbs, -our nouns, -re nouns and similar forms. `test/american-spelling.test.ts` now repeats that search on every run.

| Where | Before | After |
| --- | --- | --- |
| Calendar panel, section title | Colour | Color |
| Calendar panel, swatch group | Calendar colour | Calendar color |
| Calendar panel, name of the neutral color | Grey | Gray |
| Files, upload panel | Cancelled | Canceled |
| Profile panel, photo note | Cropped to a square from its centre. | … from its center. |
| Style guide menu | Colours | Colors |
| Style guide, Calendar section | sample color "Grey"; "a coloured edge"; "six area colour sets"; "colour swatches"; "Sample colour"; "the colour square of its source" | Gray; colored; color sets; color swatches; Sample color; color square |
| Style guide, Charts | "in the negative colour"; "only its number coloured" | color; colored |
| Style guide, Colors | "neutral colour set and current time"; "neutral colour of the home plans" | color (twice) |
| Style guide, Files | "labelled and icon buttons" | labeled |
| Style guide, Badges | "in the area colour"; "its frame in grey" | color; gray |
| Style guide, Pixel character | "its area colour"; "a grey outline" | color; gray |
| Style guide, Chest and coin | "the illustration greys" | grays |
| Style guide, Plans | "a colour alone"; "home colour"; "the colour of their area" | color (three times) |
| Style guide, Typography | "in the muted colour" | color |
| Style guide, Cards and sheets | "takes a colour"; "the number is coloured"; "in the negative colour" | color; colored; color |
| Style guide, Formats | "Volume under a litre", "Volume from a litre", "Distance from a kilometre", "Distance under a kilometre"; "centilitres under a litre and in litres …, metres under a kilometre and in kilometres …" | liter, kilometer; centiliters, liter, liters, meters, kilometer, kilometers |
| API, Belgian holidays (calendar) | Labour Day | Labor Day |
| API, calendar refusal | must be one of the calendar colours | … colors |
| Achievements | "Kilometres run in total."; "Kilometres in one week" and "The most kilometres run in one week."; "Kilometres in one month" and "The most kilometres run in one calendar month."; "Metres climbed"; "Labour Day run" and "A run on Labour Day."; "Days with 2 litres of water" and "Days with at least 2 litres of water." | Kilometers, kilometers, Meters, Labor, liters |
| Missions | "{n} litres of water"; "{n} days with 2 litres of water" | liters |

In all, 44 lines in 20 files: 6 in five interface files, 24 in eleven style guide files, 2 in the API and 12 in the catalogs.

Checked on the rebuilt API: the 1 May 2027 holiday reads "Labor Day", and the achievements answer has no "Kilometres", "litres" or "Labour" left.

Left as they are, because no one sees them:
- the names of the contrast pairs in `style/theme-contrast.ts`, which only test messages show;
- the internal error "The upload to … was cancelled", which is never displayed;
- test titles and documents.

One sample text of the demo data ("The rumour that runs through the whole pilot") is content, like something the user wrote, and was left as it is.

## Part D — Plans in the month view

`month-busy-1920.png` shows November 2026 with the demo data and a few more events:
- "Plans · 2" or "Plans · 3" with their marks on most Sundays and Mondays;
- on Sunday 29: four all-day bars, then "Plans · 5" with five marks (done, planned, postponed, done, done), then "+ 4 more".

A click on the line opens that day (`month-plans-line-opens-day-1920.png`), where every plan has its own line.

The week view is unchanged (`week-busy-1920.png`). The phone month shows one dot per item, "Sun 29 Nov, 13 events" (`month-busy-390.png`).

In the code:
- `features/calendar/calendar-grid-model.ts`: the week and the month share the folded description (`foldedPlans`). `monthGridModel` takes `foldPlans`, takes the folded plans out of the bars and the timed lines, and puts the folded line first among the lines of the day.
- `ui/calendar`: `MonthLine` gains `marks`, which `MonthGrid` draws hidden from assistive technology, as `TimeGrid` does for its bar.

## Part E — The flaky test

`apps/web/src/features/settings/ThemeChoiceProvider.test.tsx`, "puts the earlier theme back and says so when the save fails", now waits for one assertion that holds the whole final state (Choice 8).

The earlier version read the theme applied to the document and the first-paint copy in later steps. Both are written by effects that can run after the error message is shown.

Run alone 50 times in a row, each time a new `vitest run … -t "puts the earlier theme back…"`, from 14:30:04 to 14:33:12: **50 passed, 0 failed**. The full `npm run test` passed twice in this task with it.

## Tests

26 new tests and 4 new test files in the web app. 156 files and 3087 tests in Report 0039, 160 and 3113 now.

| File | New | What it covers |
| --- | --- | --- |
| `app/sticky-elements.test.ts` (new) | 4 | Every sticky rule of the app is known. Those that stick under the top bar use `top: var(--sticky-top)`. The shell and the table header stick at 0 and the bottom ones at the bottom. The shell sets the offset from the tokens for each width, and no rule computes it again. |
| `features/style-guide/style-guide-menu.test.ts` (new) | 4 | The list sticks at the offset, scrolls on its own, keeps its focus ring inside, and stays static on a phone. |
| `features/files/explorer-layout.test.ts` (new) | 4 | No outer padding, border or radius. The panes scroll, not the page. The inner dividers are kept. The phone list is edge to edge with its rows in the gutter. |
| `test/american-spelling.test.ts` (new) | 5 | No British spelling in interface text or catalog names; the search finds the texts and reports a British form. |
| `style/tokens.test.ts` | 1 | The three offsets are 72, 80 and 88 px. |
| `test/style-literals.test.ts` | 1 | The shell gives the pages only `--page-gutter` and `--sticky-top`, from theme tokens. |
| `features/calendar/calendar-models.test.ts` | 4 | The folded line: first, with its marks and name, opening the day. A single plan. Each day apart. No fold on a phone. |
| `ui/calendar/calendar.test.tsx` | 1 | The month line draws its marks, hidden from assistive technology, and counts as one of the lines. |
| `features/calendar/calendar-page.test.tsx` | 2 | The month on a desktop folds and opens the day. The phone month keeps its dots. |

Tests changed for the new words or rules:
- web: `ThemeChoiceProvider.test.tsx` (Part E), `app/routes.test.tsx` ("Colors", "Sample color"), `app/files.test.tsx` ("Canceled"), `features/calendar/calendars.test.tsx` (the refusal), `style/themes.test.ts` (the new token group `--sticky-top-`);
- API: `domain/calendars/belgian-holidays.spec.ts` ("Labor Day"), `domain/calendars/occurrences.spec.ts` (the refusal).

## Screenshots

| What the spec asks | Files |
| --- | --- |
| Files before and after, 1920 and 390 | `files-before-1920`, `files-after-1920`, `files-before-390`, `files-after-390` |
| A long section scrolled to its middle, 1920 and phone | `guide-middle-1920`, `guide-middle-390`; also `guide-top-390` (the list on a phone) and `guide-short-window-1920x620-before-menu-scroll`, `guide-short-window-1920x620-menu-scrolled` (the list scrolling on its own) |
| A busy month, 1920 | `month-busy-1920`; also `month-plans-line-opens-day-1920`, `week-busy-1920`, `month-busy-390` |

## Acceptance criteria

| # | Criterion | Met by |
| --- | --- | --- |
| 1 | Files fills the content area on desktop, no outer margin, border or radius, only inner panes scroll; before and after at 1920 and 390 | Part A, the four `files-*` images, `explorer-layout.test.ts` |
| 2 | Every navigation item visible and clickable after scrolling; screenshots at 1920 and phone; a test covers the offset | Part B, `guide-*` images, `style-guide-menu.test.ts`, `sticky-elements.test.ts`, `tokens.test.ts` |
| 3 | Every sticky element respects the top bar; shared value in the style layer | Part B table, `stickyTopsPx` and the `--sticky-top-*` tokens |
| 4 | No British spelling in visible text; changes listed | Part C, `american-spelling.test.ts` |
| 5 | Month view folds the plans of a day; tests; busy month at 1920 | Part D, four model, one component and two page tests, `month-busy-1920.png` |
| 6 | The flaky test passes 50 runs in a row | Part E: 50 of 50 |
| 7 | Build, lint, format:check, test and test:integration pass, with real counts | Checks |

## Checks

| Command | When | Result |
| --- | --- | --- |
| `npm run build` | 14:25:36 to 14:25:53 | passes (the usual chunk size warning of the web bundle) |
| `npm run lint`, `npm run format:check` | 14:25:57 to 14:26:50 | pass |
| `npm run test` | 14:26:54 to 14:27:48 | **one failure**: `style/themes.test.ts` keeps the list of token groups added since themes began, and `--sticky-top-` was not in it. Added. |
| `npm run test` | 14:27:59 to 14:28:54 | passes: contracts 26 files / 392 tests, api 248 / 3852 and 2 skipped, web 160 / 3113, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 14:29:00 to 14:29:57 | passes: 31 files / 361 tests |
| The flaky test, 50 runs | 14:30:04 to 14:33:12 | 50 passed |
| `npm run lint`, `npm run format:check`, web `tsc --noEmit` again, after the `themes.test.ts` line | 14:34:09 to 14:35:10 | pass |

Before the checks, `prettier --write` on the touched files reflowed four test files.

## Progress

| # | Phase | Done at |
| --- | --- | --- |
| 1 | Spec saved, live instance, Files "before" screenshots | 14:11 |
| 2 | Part E, the test (the 50 runs came with the checks) | 14:12 |
| 3 | Part B, tokens, shell and style guide list | 14:14 |
| 4 | Part A, Files | 14:14 |
| 5 | Part C, spelling | 14:18 |
| 6 | Part D, month view | 14:21 |
| 7 | Documents | 14:25 |
| 8 | Live run, screenshots, checks, the 50 runs | 14:35 |
| 9 | This report | 14:37 |

## Observations

1. **In a short window, the end of the list starts below the window at the very top of the page.** At the top of the style guide in a 768 px high window, the list starts at 228 px, under the title, the introduction and the theme bar. Its last three items ("Fresh start", "States", "Formats") are below the window until the page has scrolled 86 px. From then on the list sticks and all 19 items fit. In a 1080 px window everything is visible at every position.
2. **Choosing a section from the middle of a long section keeps the scroll position of the window.** At 1366 px, after the click on "Colors", the page stayed scrolled at 2661 px, inside the new section. This was already the case before the task; see "Proposals".

## Open questions

1. **Stored names keep their old spelling.** A coin history entry stores its label when it is earned, and the ledger is never edited (ADR-0029). The scratch data held 4 entries named after "Kilometres…" achievements and 3 after "litres" ones, and so will your data on the Pi. They show in the coin history of the Shop page. A mission already drawn also keeps the name it was drawn with. New entries use the new names. Correcting the old ones needs a migration that edits stored history, which goes against that rule, so I did not do it. Should I?
2. **The address of the first section is still `/style-guide/colours`.** The label says "Colors", but the address is visible in the browser. It could become `/style-guide/colors`, with the old address sent to the new one so that bookmarks keep working. Do you want that?

## Proposals for later specs

- Style guide: open a section at its top when it is chosen from the list (Observation 2).
- Style guide on a phone: the section list as one line that scrolls sideways and sticks under the top bar.
- The address `/style-guide/colors` with a redirect from the old one (Open question 2).
- Documents in American English too: `docs/architecture.md` and `docs/design/visual-reference.md` still write "colour", "centimetres" and the like. They are not interface text, so this task left them.

## Files

| Area | Files |
| --- | --- |
| Documents | Created `docs/specs/0037-layout-fixes.md`, this report and its 13 images. Edited `docs/architecture.md` (page layout, Files, Plans), `docs/ideas.md` ("Files on desktop"), `docs/design/visual-reference.md` (layout, Files sheet and phone list, month view). `docs/reports/0037-progress.md` created, folded in and deleted. |
| Web, style | `style/tokens/scale.ts` (`stickyTopsPx`), `style/custom-properties.ts`, `style/tokens.test.ts`, `style/themes.test.ts` |
| Web, ui | `ui/AppShell/AppShell.module.css` (`--page-gutter`, `--sticky-top`), `ui/calendar/{calendar-types.ts,MonthGrid.tsx,calendar.module.css,calendar.test.tsx}` |
| Web, features | `features/files/{files.module.css,UploadPanel.tsx,explorer-layout.test.ts}`; `features/style-guide/{style-guide.module.css,style-guide-menu.test.ts,guide-sections.tsx,ScaleSections.tsx,CalendarSection.tsx,ChartSection.tsx,ColorSection.tsx,FilesSection.tsx,PixelBadgeSection.tsx,PixelCharacterSection.tsx,PixelChestSection.tsx,PlansSection.tsx,SheetSection.tsx,SurfaceSections.tsx}`; `features/calendar/{calendar-grid-model.ts,CalendarPage.tsx,CalendarPanel.tsx,calendar-colors.ts,calendar-models.test.ts,calendar-page.test.tsx,calendars.test.tsx}`; `features/learning/place-vocabulary.module.css`; `features/profile/ProfilePanel.tsx`; `features/settings/ThemeChoiceProvider.test.tsx` |
| Web, app and test support | `app/sticky-elements.test.ts` (new), `app/routes.test.tsx`, `app/files.test.tsx`, `test/american-spelling.test.ts` (new), `test/style-literals.test.ts`, `test/style-literal-guard.ts` |
| API | `domain/calendars/{belgian-holidays.ts,belgian-holidays.spec.ts,user-calendar.ts,occurrences.spec.ts}` |
| Configuration | `config/achievements.json`, `config/missions.json` (names and descriptions only) |

## Follow-ups

Your message after the report is appended to `docs/specs/0037-layout-fixes.md`.

### 1. Stored names stay as they are

Nothing changed. Coin history entries and missions already drawn keep the names they were stored with. Everything earned or drawn from now on uses the American names of the catalogs.

### 2. `/style-guide/colors`, and the former address sent to it

- The first section is now at `/style-guide/colors`, and the menu links to that address.
- `/style-guide/colours` is sent to `/style-guide/colors`. The redirect keeps `?theme=` and `?compare=`, and it replaces the old address in the browser history, so Back does not return to it.
- The redirect is explicit: `movedGuideSection` in `features/style-guide/guide-sections.tsx` holds a table of sections that moved, and `app/StyleGuideRoutes.tsx` uses it before the existing rule that sends an unknown section to the first one. The old address therefore keeps pointing to the colors even if another section becomes the first one day.
- Checked live at 1920 px: `/style-guide/colours?theme=default-dark&compare=default` opened `/style-guide/colors?theme=default-dark&compare=default`, with "Colors" in both themes and a history of two entries (`followup-colours-address-1920.png`).

### 3. A section chosen from the list opens at its top

- After a plain click on a section of the list, the section is scrolled so that its top sits one gutter below the top bar, level with the list (`scroll-margin-top: var(--sticky-top)`, then `scrollIntoView`).
- This only happens when the top of the section has scrolled out of view. When it is already in view, near the top of the page, the page does not move.
- Choosing the section already shown also brings it back to its top.
- A click with a modifier (to open a new tab) and the browser's Back and Forward are left to the browser.
- The code: `features/style-guide/section-top.ts` (`bringSectionToTop`), called from `StyleGuidePage` once the chosen section is shown.

Measured live at 1920 × 1080:

| Before the choice | Choice | After |
| --- | --- | --- |
| "Charts and insights" scrolled to 2253 px, its top at −2037 | Colors | `/style-guide/colors`, scrolled to 128 px, the section top at 88, the list top at 88 (`followup-section-opens-at-its-top-1920.png`) |
| "Colors" scrolled to its middle | Colors again | scrolled to 128 px, section top at 88 |
| Page top, section top at 216 | Calendar | the page stays at 0 |
| Scrolled 60 px, section top at 156 | Plans | the page stays at 60 |
| "Plans" scrolled to 836 px | Back | Calendar, at the position the browser restored (60 px); the page did not move it |
| Phone, 390 × 844, page top | Calendar | the page stays at 0 (the section top at 524, under the list) |

### Choices

1. **"At its top" means the top of the section, not the top of the page.** The section's first line lands one gutter under the top bar, next to the list. The title and introduction of the guide stay above, as they would when scrolling to that section by hand.
2. **The page never moves down.** Choosing a section near the top of the page leaves the page where it is, instead of scrolling down to align the section.

### Deviations

1. **The test setup stubs `scrollIntoView`.** jsdom does not implement it, so `test/setup.ts` gives every element a no-op `scrollIntoView` before each test, as it already does for the canvas.

### Tests

10 new web tests and one new test file. 160 files and 3113 tests before the follow-ups, 161 and 3123 now.

| File | New | What it covers |
| --- | --- | --- |
| `features/style-guide/guide-sections.test.ts` (new) | 2 | The first section is at `colors`, `colours` is no longer a section, and only `colours` has moved (to `colors`). |
| `app/routes.test.tsx` | 2 | `/style-guide/colors` shows the colors. `/style-guide/colours` with both parameters lands on `/style-guide/colors` with the same parameters, by a replace. |
| `app/routes.test.tsx`, "a section chosen from the list" | 6 | It opens at its top when the page was scrolled past it. It leaves the page alone when its top is in view. The same section again is brought back to its top. Back does not move the page. A click with a modifier is left to the browser. The section stops at `var(--sticky-top)`. |

Changed for the new address: `app/routes.test.tsx`, `app/style-guide-themes.test.tsx` and `test/theme-pickup.test.tsx` now open `/style-guide/colors`.

### Checks

| Command | When | Result |
| --- | --- | --- |
| `npm run build` | 14:48:31 to 14:48:48 | passes (the usual chunk size warning of the web bundle) |
| `npm run lint`, `npm run format:check` | 14:48:48 to 14:49:40 | pass |
| `npm run test` | 14:49:45 to 14:50:40 | passes: contracts 26 files / 392 tests, api 248 / 3852 and 2 skipped, web 161 / 3123, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 14:50:40 to 14:51:41 | passes: 31 files / 361 tests |

The web run prints one jsdom notice, "Not implemented: navigation to another Document". The full run before these follow-ups printed it too: it comes from an older test.

### Your processes and data

- Nothing listened on port 4000 or 5173 during the follow-ups or at 14:51. Port 4000 was never queried. `.env` was never opened or printed.
- `lifeos` was not touched. `lifeos_test` on your development server was emptied by `npm run test:integration`, as always.
- For the live check I seeded a scratch PostgreSQL container on 5433 again, with my API on 4100 and my web server on 5174. All three are removed or stopped, and no headless browser of mine is left.

### Superseded in the report above

- Open questions 1 and 2 are answered.
- Observation 2 is fixed.
- The first and third proposals for later specs are done.

### Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0037-layout-fixes.md` (your message appended), this section, two images (`followup-colours-address-1920.png`, `followup-section-opens-at-its-top-1920.png`), `docs/architecture.md` (the style guide routes), `docs/design/visual-reference.md` (the list) |
| Web | `features/style-guide/{guide-sections.tsx,guide-sections.test.ts,section-top.ts,StyleGuidePage.tsx,style-guide.module.css}`, `app/{StyleGuideRoutes.tsx,routes.test.tsx,style-guide-themes.test.tsx}`, `test/{setup.ts,theme-pickup.test.tsx}` |
