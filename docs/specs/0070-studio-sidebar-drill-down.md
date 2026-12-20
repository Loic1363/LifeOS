Task 0070 — Studio: the sidebar becomes the page's navigation

Mode: direct implementation. Take the most conservative option on any doubt, write it under "Deviations", and continue.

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
- Reports 0068 and 0069, with its Correction 1, accepted. In Studio, Drinks and Sleep show a source list of sub-pages as a column between the app sidebar and the content, with a toggle button and a reveal on hover. Correction 1 of 0069 set the backgrounds (dark: sidebar and source list #111111, content #191919, inner surfaces #222222; light: #f7f7f7, #ffffff, #f5f5f5) and fixed the night box; keep both.
- The project lead's decision: in Studio, on a page that has sub-pages, the app sidebar itself becomes the navigation of that page, as in the system settings of a Mac or an iPhone. The separate source list column goes away, and the content takes the whole width under the top bar. Atlas does not change at all. The phone layout, liked as it is, does not change.
- Read: ADR-0045, reports 0068 and 0069 (with Correction 1), the app sidebar and its routing, the Studio source list, its toggle and hover reveal, the phone bar and bottom sheet, the Drinks and Sleep Studio pages, their list-of-facts test, the Atlas and Studio tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The sidebar drills down
1. In Studio, opening Drinks or Sleep slides the app sidebar's content to the left and shows, in the same column, with the same width, background, fonts and item style as the app sidebar: a back control "‹" with the label of the main menu, then the page's title, then its sub-pages with their sections, tree lines and values, as the source list shows them today. The current sub-page uses the sidebar's existing selected style.
2. The back control returns to the main menu with the opposite slide and keeps the current page open. Leaving the page through the main menu works as today.
3. The page title at the top of the drilled-down sidebar ("Sleep ⌄") opens a small menu of the other areas, to jump to one directly without going back first.
4. The LifeOS logo and the top bar do not change. In Atlas, and on every page without Studio sub-pages, the sidebar is exactly as today.
5. Keyboard: the back control, the area menu and every sub-page are reachable in order; Escape in the area menu closes it; focus moves sensibly after a slide. With reduced motion, no slide.

Part B — The content
1. Remove the separate source list column, its toggle button, its reveal on hover and their tokens and tests; nothing built only for them stays in the code.
2. The content fills the whole width right of the sidebar, under the top bar, on the content background; keep its toolbar (back and forward between sub-pages, path, page actions).
3. Drinks Overview and Sleep Last night keep fitting a 1920 × 960 page with no scrollbar, using the gained width well (for example a wider right column or larger charts, not empty space).
4. The phone keeps its floating bar, bottom sheet, layout and greys exactly as now.

Part C — Colours
The page shows two backgrounds, the sidebar's and the content's, with inner surfaces one step above the content, using the values set by Correction 1 of 0069 in dark and light. The drilled-down sidebar uses the sidebar background. Contrast checks keep passing.

ADR to record verbatim

--- BEGIN ADR-0046 ---
# ADR-0046 — In Studio, the sidebar drills down into a page

## Status
Accepted. Amends ADR-0045 for the Studio style.

## Context
ADR-0045 kept the app sidebar identical in every style. In Studio, pages with many sub-pages showed them in a second column beside the sidebar, which cost width and needed a button to hide it. The project lead chose the drill-down navigation of system settings apps.

## Decision
In Studio, when a page has sub-pages, the app sidebar slides to show that page's navigation in the same column and style: a back control to the main menu, the page title with a menu to jump to another area, then the sub-pages. The content takes the full remaining width. The top bar, the logo, the phone layout and the sidebar of every other style and page do not change.

## Consequences
Studio pages gain width and show two backgrounds. Moving between two areas takes one more step, eased by the area menu. Every new Studio page with sub-pages uses this pattern instead of its own sub-page column.
--- END ADR-0046 ---

Acceptance criteria
1. In Studio, Drinks and Sleep show their sub-pages in the app sidebar, with back control and area menu; no source list column, toggle or hover reveal remains; Atlas is unchanged (compared by screenshot on Today, Drinks and Sleep).
2. The list-of-facts test passes.
3. Drinks Overview and Sleep Last night fit 1920 × 960 and 1440 × 800 with no scrollbar, in English and French (measured).
4. The phone screens of Drinks and Sleep are identical to those after Correction 1 of 0069 (compared).
5. Screenshots at 1920 × 960, dark and light, English: Drinks and Sleep drilled down; the main menu after "‹"; the area menu open; plus Drinks in French.
6. No new dependency; colours and sizes from tokens; no request leaves the machine.
7. Build, lint, format:check, test and test:integration pass.

Out of scope
- Routines and other pages in Studio; Atlas; Today, Insights and Settings; Matrix; any version change.

Save this spec verbatim in docs/specs/0070-studio-sidebar-drill-down.md, write the report in docs/reports/0070-studio-sidebar-drill-down.md, and print the full report at the end.

Addition to Task 0070 (append it verbatim to the spec): in the main menu, the item of the page that has a drilled-down navigation shows a "›" at its right while that page is open. Choosing that item, or its "›", slides back to the page's navigation, with the same animation in the other direction. With reduced motion, no slide. Cover it with tests and one more screenshot of the main menu showing the "›".

Second addition to Task 0070 (append it verbatim to the spec): in Studio, the top bar becomes one continuous band across the whole width, LifeOS logo included. Remove the vertical hairline that separates the logo area from the rest of the top bar; keep one horizontal hairline under the whole band. The sidebar starts under that band, and its vertical hairline starts there too, so that only the sidebar slides during the drill-down while the band stays still. Logo, search, sync, buttons and account keep their size, position and style. Atlas is unchanged. Compare Atlas and Studio again and report the difference, which is expected to be only these hairlines.
