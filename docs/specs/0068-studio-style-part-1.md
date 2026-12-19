Task 0068 — Studio style, part 1: the window frame, Drinks and Sleep

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: how Studio enters the style registry and how pages fall back to Atlas, the Studio tokens (dark and light), the window frame (panel, toolbar, the three window dots, title and date, source list, phone bar), the sub-pages of Drinks and Sleep and what each shows from data LifeOS already has, the charts, translations, layouts at 1920, 1440, 1100 and 390 px, every state, tests and screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command or the gh command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
13. Verification budget: while working, run only the tests of the modules you touch; run the full suites once at the end. Screenshots at 1920 and 390 px in the default theme, plus one in dark, unless the spec asks for more. No other browser and no parallel agents unless the spec asks for them.
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- 0.13.0 is in production, with French and English (ADR-0044). Atlas is the default style; Classic and Source stay frozen.
- A visual exploration produced three directions; the project lead chose to turn all three into styles, built one at a time: Studio (direction A, Mac-like windows), then Matrix (B), then Dial (C). This task starts Studio.
- The reference for Studio is direction A of docs/private/explorations/2026-12-19/: README.md, a-overview.png, a-drinks-1920.png, a-sleep-1920.png, a-drinks-390.png and their source pages in pages/. Use them as the visual target. That folder is private: never copy its images into the repository; reusing your own values and structure from its pages is allowed.
- Never changed, in any style: the left sidebar and the top bar. In Studio, Today, Insights and Settings show exactly their Atlas look. Every page that Studio does not yet redesign shows its Atlas look.
- Read: ADR-0036, ADR-0039, ADR-0044, docs/architecture.md, the style registry and thumbnails, the Atlas frame, the Drinks and Sleep area pages and their data and charts, the theme tokens, the language layer and EnglishScope, docs/design.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Studio in the registry
1. Studio is a new style in the registry, selectable in Settings and in the account menu, with a thumbnail in the same simplified language as the other style thumbnails. Atlas stays the default.
2. A style can now provide, per page, its own layout, tokens and charts; any page it does not provide falls back to Atlas. Today, Insights and Settings always use Atlas in Studio.

Part B — The Studio window
1. The page content sits in a window: a lighter panel with rounded corners on a darker ground, a toolbar with round buttons, the three window dots at the top left (decorative in this part, with an accessible name that says so, or hidden from screen readers), a large title with the date under it.
2. A source list inside the window shows every sub-page of the page at once, in folding sections with tree lines and a count or value beside each name; the current one is filled with the coral accent; the toolbar repeats the path ("Drinks › Overview"). On a phone the source list becomes a floating bar of named icons at the bottom.
3. Between about 1000 and 1400 px, where sidebar, source list, content and side column cannot all fit, the source list folds away cleanly behind a toolbar button. The plan states the exact widths.
4. Palette from direction A (ground #0A0A0C, source list #151518, window #1D1D21, raised #26262B, text #F5F5F7, secondary #A6A6AE, coral #E2674F for fills with dark text, #FF8A73 for rings, highlighted bars and small text, green #5AD097 for done or alcohol-free), as Studio tokens for the dark theme. The plan proposes the light-theme counterpart. Contrast meets the existing accessibility checks.

Part C — Drinks and Sleep in Studio
1. Drinks and Sleep take the layout, sub-pages and charts of direction A, built only from data LifeOS already stores. Nothing the Atlas pages show is lost: every piece of information keeps a place in some sub-page. The plan lists, page by page, each sub-page and what it shows.
2. Charts of direction A: columns on tracks that go from darker to lighter with the highlighted column in coral, nights as bars on a clock scale (no claim about the order of sleep stages, which LifeOS does not store), rings for streaks and scores, thin columns for 30 days with today in coral. New chart components live in the ui layer and read Studio tokens.
3. The strip of days and the sentence with coloured pills appear where direction A shows them; the sentence has its own wording for every situation, in English and in French.
4. Both pages are fully translated in Studio (they leave EnglishScope when Studio is active); in Atlas they stay as they are.

ADR to record verbatim

--- BEGIN ADR-0045 ---
# ADR-0045 — Styles that bring their own look

## Status
Accepted. Amends ADR-0036 and ADR-0039.

## Context
ADR-0036 made styles change layout only, and ADR-0039 made Atlas the default style. A visual exploration produced three strong directions for a more premium, Mac-like LifeOS, and the project lead chose to keep all three as styles: Studio, Matrix and Dial.

## Decision
A style may provide, page by page, its own layout, design tokens and chart components, on top of the shared themes. A page a style does not provide falls back to Atlas. The left sidebar and the top bar are shared by every style and never change with it. Today, Insights and Settings keep their Atlas look in the new styles until a later decision. Atlas remains the default. Classic and Source stay frozen. New styles are built one at a time, page by page, each page in English and French.

## Consequences
A new style can ship before it covers every page. Each page redesigned in a style is one more page to maintain, so styles grow only where they add real value. Tests and screenshots cover every style a page provides.
--- END ADR-0045 ---

Acceptance criteria (final ones confirmed after the plan)
1. Choosing Studio shows the Studio window on Drinks and Sleep; Today, Insights, Settings and every other page look exactly as in Atlas; switching back to Atlas restores everything.
2. No information of the Atlas Drinks and Sleep pages is lost in Studio (tested by a list of facts shown in both).
3. Studio Drinks and Sleep are complete in English and French.
4. Screenshots of Studio: Drinks and Sleep at 1920 (dark and light), 1440, 1100 and 390, in English, plus Drinks at 1920 in French; the style picker with the Studio thumbnail.
5. No new dependency; colours and sizes from tokens; no request leaves the machine; the sidebar and the top bar are identical in Atlas and Studio (compared by screenshot).
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Routines and Calendar in Studio (part 2); Matrix and Dial; any change to Today, Insights, Settings, the sidebar or the top bar; any version change.

Save this spec verbatim in docs/specs/0068-studio-style-part-1.md, write the report in docs/reports/0068-studio-style-part-1.md, and print the full report at the end.

Plan approved, with the three recommended answers and one change of scope.

Change of scope: the project lead drops the third style. There will be two new styles, Studio and Matrix; the Dial direction is not a style. Its one kept idea, the sleep clock face, may later join Studio or Matrix. Append this approval verbatim at the end of docs/specs/0068-studio-style-part-1.md, after the spec as received, and record ADR-0045 with the text below instead of the one in the spec.

1. Add the two read-only fields to the daily summaries: the number of alcoholic drinks and the soda volume, in the contract and the API, with tests. No database change.
2. Current entry of the source list: the dark coral of the reference (#4A2620 with white text in dark, #F9D9D2 in light), so solid coral marks only the chosen day.
3. "Drinks per week": the last complete week in coral; the current partial week stays visible beside it and is labelled as in progress.
4. Everything else as planned: studio.ts with basedOn "atlas" and the Studio → Atlas → Classic lookup, rename the three test examples that used "studio" as an unknown style, the thumbnail, the dark and light token sets with your adjusted values and their contrast tests, the window frame and its toolbar (no "•••" button), the source list and its folding, the ?view= addresses, the width rules, the folded list and the phone bar with its bottom sheet, the Drinks and Sleep sub-pages and their contents, the insight sentences in the active language for Studio only, the strip of days, every sentence case, the four new chart components with text summaries and keyboard reading, the nights on the clock scale with the note on stage order, translations, states, shared data hooks for the Atlas pages without visible change, the list-of-facts test, the 12 screenshots and the pixel comparison of the sidebar and top bar, the documents, the phases and the progress file.

--- BEGIN ADR-0045 ---
# ADR-0045 — Styles that bring their own look

## Status
Accepted. Amends ADR-0036 and ADR-0039.

## Context
ADR-0036 made styles change layout only, and ADR-0039 made Atlas the default style. A visual exploration produced strong directions for a more premium, Mac-like LifeOS, and the project lead chose to keep two of them as styles: Studio and Matrix. One idea of a third direction, the sleep clock face, may join them later.

## Decision
A style may provide, page by page, its own layout, design tokens and chart components, on top of the shared themes. A page a style does not provide falls back to Atlas. The left sidebar and the top bar are shared by every style and never change with it. Today, Insights and Settings keep their Atlas look in the new styles until a later decision. Atlas remains the default. Classic and Source stay frozen. New styles are built one at a time, page by page, each page in English and French.

## Consequences
A new style can ship before it covers every page. Each page redesigned in a style is one more page to maintain, so styles grow only where they add real value. Tests and screenshots cover every style a page provides.
--- END ADR-0045 ---

Proceed. Keep docs/reports/0068-progress.md up to date between phases.

Correction 1 — Task 0068

In Studio, "Drinks per week" shows 3.2 drinks a week (the 12 weeks drawn) while the sentence from the API says 3.6 (all recorded weeks). Two different averages for the same thing read as a contradiction.

1. In the Studio Drinks and Sleep pages, every average and total states its period where it is shown ("over 12 weeks", "since 20 Aug", "over 30 nights"), in English and French.
2. Where a sentence and a chart beside it speak of the same average, they use the same period. Prefer adapting the Studio wording; change an API sentence only if needed, in both languages, keeping the cautious-words tests.
3. Atlas pages are unchanged.

Checks: the tests of the touched modules, then lint and format:check; one screenshot of Drinks Overview at 1920 in dark, in English and in French. Append a "Correction 1" section to docs/reports/0068-studio-style-part-1.md and print that section.
