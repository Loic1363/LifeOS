Task 0071 — Studio polish: the sentence, chart notes, the sidebar scrollbar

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
- Reports 0068 to 0070 accepted; 0.15.0 is in production. The project lead validated Drinks and Sleep in Studio ("these pages stay as they are"), in dark and light, with three last remarks.
- Read: reports 0069 and 0070, ADR-0046, the Studio Drinks and Sleep pages, the sentence with pills, the chart notes, the drilled-down and main sidebar and their scrolling, the Studio style thumbnail.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The sentence with pills
Today the sentence sits in its own full-width box under the strip of days, and its text does not line up with the page title. It is important information but poorly integrated.
1. Remove its box. Place the sentence in the page header, directly under the title line ("Drinks Sunday 20 December 2026"), starting at the same left edge as the title, without background, with its pills unchanged, at a size between the title and body text. The strip of days follows it.
2. Same on every Studio page that shows such a sentence (Drinks Overview, Sleep Last night, and any sub-page that has one).
3. Pages keep fitting 1920 × 960 and 1440 × 800 without scrolling (measured); use the space gained for the content.

Part B — No notes under charts
1. Remove every explanatory note placed under a chart in Studio, starting with "Each bar runs from bedtime to wake-up…" on Last night and All nights. Search all Studio sub-pages for other such notes and remove them too.
2. If a note carried something the user needs, move it into the chart's tooltip or its legend, never back under the chart. The list-of-facts test keeps passing.

Part C — No scrollbar in the sidebar when nothing scrolls
1. In Studio, pointing at the sidebar (main menu or drilled down) shows a scrollbar although its content fits; it scrolls by about one pixel. Remove the overflow so that it does not scroll when its content fits, at 1920 × 960, 1440 × 800 and 1300 × 800, in both menus and both languages.
2. When the content really is taller than the sidebar, it scrolls, with a thin scrollbar that follows the theme.

Part D — Thumbnail
Redraw the Studio thumbnail in Settings and the account menu: no second column, the sidebar then the full-width content, in the same simplified language as the other thumbnails.

Acceptance criteria
1. No box around the sentence; it is aligned with the title; no note under any Studio chart (tested by searching the rendered pages).
2. Drinks Overview and Sleep Last night fit 1920 × 960 and 1440 × 800 without scrolling, in English and French (measured).
3. The sidebar has no scrollable overflow when its content fits (measured: scrollHeight equal to clientHeight) at the three sizes, in both menus.
4. Screenshots at 1920 × 960, light and dark, English: Drinks Overview, Sleep Last night, All nights; the sidebar while pointed at; the new thumbnail. Plus Drinks Overview in French, and both pages at 390.
5. Atlas unchanged; no new dependency; colours and sizes from tokens.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Routines and other pages; Matrix; Atlas, Today, Insights and Settings beyond the thumbnail; any version change.

Save this spec verbatim in docs/specs/0071-studio-polish.md, write the report in docs/reports/0071-studio-polish.md, and print the full report at the end.

Addition to Task 0071 (append it verbatim to the spec): the sidebar, main menu and drilled-down alike, never shows a scrollbar, in Studio, in dark and light. When its content is taller than the window, it still scrolls with the wheel, the trackpad, touch and the keyboard, but no scrollbar is drawn. This replaces point 2 of Part C.
