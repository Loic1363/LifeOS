Task 0078 — Studio polish series

Mode: direct implementation. This task is a series of small parts sent one after another in this session. Each part is appended to this spec file verbatim, and to the report, as "Part N". After each part, stop and print the report of that part only. The project lead checks each part himself with the local preview (local.cmd) on his machine, then sends the next part.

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

Series rules
- Verification per part: build, lint, format:check, and the tests of the modules you touch; the screenshots the part asks for. The full suites (test and test:integration) run at the end of the series only, when the project lead says "final check".
- Keep docs/reports/0078-progress.md up to date after each part (parts done, files touched).
- Never stop or change the project lead's local preview; use your own ports for checks.

Context
- Report 0077 accepted; 0.18.0 released (Sleep in tabs, sleep goals).
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part 1 — "Show 30 nights" on Sleep: stretching lines and an animated list
Read: the Last night tab of Studio Sleep, its "Night by night" chart and its "Show 30 nights" / "Show 7 nights" toggle, the hover tokens of Task 0075.
1. Icon: three horizontal lines of different lengths (list icon). On hover and on keyboard focus, the lines stretch one after another from their left end: the first to 125 %, the second shrinks to 70 %, the third to 110 %, 40 ms apart; a fourth, shorter line fades in under them 120 ms after the hover starts. Leaving reverses it. 300 ms each, easing cubic-bezier(.2,.8,.2,1).
2. Button: on hover, the hover surface of the tabs (280 ms, same easing). The label changes between "Show 30 nights" and "Show 7 nights" with a crossfade: the old label leaves 6 px upward while the new one arrives from 6 px below, 220 ms. The button never changes width abruptly.
3. Opening: the list grows from 7 to 30 rows; each new row grows from 0 to its height and fades in (320 ms, same easing). Closing: the same in reverse. The seven first rows, the time scale and the bars never move; nothing overlaps the next row of the panel.
4. When closing, if the button would leave the viewport, the page scrolls smoothly just enough to keep it visible.
5. prefers-reduced-motion: no movement; the list and the label change at once.
6. All durations, distances, scales and easings are Studio tokens.
Checks: tests for the toggle state, the label and the reduced-motion rule; screenshots at 1920 × 960 dark: closed, button hovered, list open.

Part 1 — Correction 1
1. Hover in dark: the button lightens instead of darkening. Resting surface unchanged; hover surface one clear step lighter (about #2c2c2c) and its border one step lighter too, as tokens. Light theme unchanged.
2. Your question: the movement is fine when the chosen night is more than 7 nights back. Keep the list as it is.
Checks: the button hovered at 1920 × 960, dark and light.

Part 2 — Local preview data always reach today
In the project lead's local preview, the fictional data stop a few days before today: the latest nights, drinks and days are empty, so Studio pages show dashes and half-empty charts.
1. Find how the local preview (local.cmd and its scripts) creates its demo data and when, and explain it in the report.
2. Make the preview's demo data always cover the days up to today when the preview starts: either regenerate them on each start, or shift them so the last generated day is today. Choose the simplest safe way and say why.
3. Only the preview database (lifeos_preview) is touched, never lifeos. The preview keeps every outbound setting cleared.
4. Document the behaviour in docs/development.md, "Local preview".
Checks: tests for the date shift or regeneration; one screenshot of Sleep, Last night, at 1920 × 960 dark from a preview started today, with every tab filled.
