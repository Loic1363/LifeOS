Task 0075 — Studio tabs: hover animation

Mode: direct implementation.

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
- Reports 0073 and 0074 accepted; 0.17.1 released. The project lead chose a hover animation for the closed tabs of Studio Drinks (Tabs layout), after comparing variants in a prototype.
- Read: report 0074, the Studio tab components (StudioTabs and its style), the mini matrix of a tab, the Studio tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Work
When the pointer enters a closed tab (not the open one), all at once:
1. Background: the tab's background takes the hover surface (dark #1c1c1c, light: one step darker than the closed tab, as a token) and grows 5 px upward only. Its bottom edge never moves and never leaves a gap with the panel; the tab's width never changes. Implement it on a background layer of the tab (for example a pseudo-element), not by moving or scaling the tab itself.
2. Text: the name and the value move up 3 px together. Nothing is scaled, so the value and its unit can never overlap the mini matrix, in English or French.
3. Colour: the tab's name takes the colour of the tab (coral for Alcohol, Energy and Weight; blue for Water; the Coffee colour of its mini matrix).
4. Wave: the squares of the tab's mini matrix play one wave from left to right: each square scales to 1.3 and brightens (about 1.4), then returns; duration 600 ms, delay 24 ms per column (plus row), easing cubic-bezier(.3,.7,.3,1). It plays once per entry, never loops.
5. Timing: background and text transitions 280 ms, cubic-bezier(.2,.8,.2,1). Leaving the tab reverses them.
6. The open tab never animates. Keyboard focus shows the existing focus ring and the same background, text lift and colour, but no wave.
7. prefers-reduced-motion: no movement and no wave; only the background and colour change, without transition.
8. Phone (touch): no hover effect.
9. All durations, distances, scales and colours are Studio tokens. Atlas, the Sidebar layout and other pages are unchanged.

Acceptance criteria
1. Hovering a closed tab shows the four effects above; the open tab does not change.
2. Measured at 1920 × 960 in the browser: the hovered tab's bottom edge and width are unchanged; the value never overlaps the mini matrix on any tab, English and French.
3. Reduced motion and touch behave as in points 7 and 8 (tests).
4. Screenshots at 1920 × 960 dark: the Alcohol tab hovered while Water is open, and the same in light; one frame mid-wave.
5. Build, lint, format:check, test and test:integration pass. No new dependency.

Out of scope
- Other pages; the Sidebar layout; any version change.

Save this spec verbatim in docs/specs/0075-studio-tab-hover.md, write the report in docs/reports/0075-studio-tab-hover.md, and print the full report at the end.

Correction 1 — Slate instead of blue in Studio Drinks tabs

The project lead replaces the blue of the Drinks tabs with a desaturated slate. Coral for drinks is unchanged.

1. Dark theme tokens:
   - Alcohol-free day: #2b3744 (replaces #1d4561). Keep the written contrast exception for this one mark, with the same reason.
   - Current stretch: #a8bccf (replaces the light blue), in the matrix, the counter's bar and the current week of "Alcohol-free days per week".
   - Water, coffee and soda amounts: four levels of slate from #3a4a5a to #a8bccf, evenly spaced, replacing the four blue levels; per-day and per-week charts use the same family.
2. Light theme: derive the same slate family; the current stretch and every amount level keep at least 3 : 1 with the panel; the alcohol-free day may keep its exception only if it falls below 3 : 1.
3. Neighbouring levels keep at least 1.5 : 1 between them, and the current stretch at least 1.5 : 1 with the alcohol-free day. The contrast tests are updated.
4. Unchanged: coral and its three levels, the grey of zero days, the outline of days not logged, the grey mini matrices of the Water and Coffee tabs, the green of good-news chips, the Drinks colour of the sidebar, Atlas and the Sidebar layout.
5. Screenshots: add the Alcohol and Water tabs at 1920 × 960, dark and light.
