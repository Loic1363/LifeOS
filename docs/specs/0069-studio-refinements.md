Task 0069 — Studio refinements: no frame, one screen, fewer extras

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
- Report 0068 accepted; 0.14.0 is in production. The project lead tried Studio on Drinks and Sleep with real data. He keeps direction A and its sub-menus ("excellent, do not change"), with three problems:
  1. A frame inside a frame: the margins around the Studio window (above it under the top bar, between it and the sidebar, on the right and at the bottom) are wasted space.
  2. Drinks Overview and Sleep Last night need scrolling on his screen. They must fit in one screen. Long lists such as All nights may scroll; that is expected.
  3. Some extras add nothing: the three window dots, the note at the bottom of the Sleep source list ("The number beside each night…") and the goals note at the bottom of the Drinks source list.
- His screen: a 1920 × 1080 display with the browser's tab bar and bookmarks bar, which leaves a page of about 1920 × 960 px.
- Read: report 0068 and its correction, ADR-0045, the Studio window, source list, tokens, the Drinks and Sleep Studio pages and charts, their list-of-facts test.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — No frame around the window
1. The Studio window fills the whole area under the top bar and right of the sidebar, edge to edge: no outer margin, no outer rounded corners, no darker ground visible around it. The sidebar and the top bar do not change.
2. The source list stays a column of the window, separated from the content by a hairline, at its current width rules.
3. Remove the three window dots everywhere, in the window and in the Studio thumbnail.

Part B — One screen
1. At a page of 1920 × 960 px, Drinks Overview and Sleep Last night show all their content without scrolling, in English and in French, with real-size data (the demo data, and a week with 30 or more drinks). Check also 1920 × 1080 and 1440 × 800; at 1440 × 800 they may scroll only if they cannot fit legibly, and the report says by how much.
2. Make the pages compact while keeping direction A: smaller page title and date, a more compact strip of days, tighter vertical spacing, a shorter weekly chart, 7 nights instead of 12 in "Night by night" on Last night (All nights keeps all of them), and a right column that does not run below the main one. Blocks that do not fit on Drinks Overview ("This week, day by day", "Last 30 days") move to the sub-page they belong to, or shrink to a compact form; the plan of what moved goes in the report.
3. Nothing is lost: the list-of-facts test of Task 0068 still passes, with each fact found in some Studio sub-page.
4. Other sub-pages follow the same compact spacing; lists may scroll.

Part C — Fewer extras
1. Remove the note at the bottom of the Sleep source list and the goals note at the bottom of the Drinks source list. If a fact they carried is not shown elsewhere, place it where it belongs (for example the weekly limit on the weekly chart, the alcohol-free target in its sub-page, the meaning of the number as a column heading).
2. Phone layout keeps its floating bar; check it still fits and reads well at 390 px.

Acceptance criteria
1. No visible margin or ground around the Studio window; no window dots.
2. Drinks Overview and Sleep Last night fit a 1920 × 960 page with no scrollbar, in English and French, measured in the browser (scrollHeight equal to clientHeight for the window content).
3. The list-of-facts test passes; the source-list notes are gone.
4. Screenshots: Drinks Overview and Sleep Last night at 1920 × 960 (dark and light, English, plus French in dark), 1920 × 1080, 1440 × 800 and 390; Drinks with a week of 30 or more drinks at 1920 × 960.
5. No new dependency; colours and sizes from tokens; sidebar and top bar unchanged (compared as in Task 0068).
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- The sub-menus' design; Routines and Calendar; Matrix; Atlas, Today, Insights and Settings; any version change.

Save this spec verbatim in docs/specs/0069-studio-refinements.md, write the report in docs/reports/0069-studio-refinements.md, and print the full report at the end.

Correction 1 — Task 0069

Read docs/specs/0069-studio-refinements.md and docs/reports/0069-studio-refinements.md first; the standing rules of the spec apply. The project lead tried 0069 and keeps it, with these changes on Drinks and Sleep in Studio. The phone layout is liked as it is: do not change it.

1. Toggle button: the button that shows or hides the source list moves onto the row of the first entry of the list ("Overview" / "Aperçu", "Last night" / "Dernière nuit"), at its right, so the separate row above the list disappears. When the list is hidden, the button stays reachable at the same place in the toolbar of the content.
2. Background harmony: today three different greys sit side by side (sidebar, source list, content). The sidebar does not change. Give the source list the same background as the sidebar, so it reads as its continuation, separated from the content by a hairline; the content keeps one background, slightly lighter, and inner surfaces (sentence, cards, chart tracks) use at most one more step. Same principle in the light theme. Keep the contrast checks of 0068 passing.
3. Reveal on hover: when the source list is hidden, bringing the pointer to the left edge of the window (a strip of about 12 px) for about 150 ms slides the list in over the content; it slides away about 300 ms after the pointer leaves it, unless the pointer returns or focus is inside it. Choosing an entry closes it. Keyboard and touch keep using the button. Respect reduced motion.
4. The box shown when pointing at a night is wide enough for its text and never runs over the chart edge.
5. Leave the shading of the coral bar as it is.

Checks: tests of the touched modules (including hover timing and focus), then lint and format:check; the list-of-facts test still passes; Drinks Overview and Sleep Last night still fit 1920 × 960 with no scrollbar. Screenshots at 1920 × 960 in dark and light, English: Drinks and Sleep with the list open, with it hidden, and revealed by hover. Append a "Correction 1" section to docs/reports/0069-studio-refinements.md and print that section.
