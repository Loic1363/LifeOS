Task 0076 — Charts: whole columns only, never cut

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
- 0.17.2 in production. The small matrices of the Studio Drinks tabs show their oldest column cut in half when the tab is too narrow (Alcohol, Weight; Water in French).
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Rule
Every chart made of squares, dots, cells or columns, in every style and on every page, shows whole columns only. When the width is too small, it drops the oldest columns; the newest (today) always stays. Nothing is ever partly visible, also during the tab hover wave. A title naming the first day ("Every day since …") names the first day actually shown. A tab's value never overlaps its small matrix: the matrix gives way.

Work
1. List every such chart (file, page, style) in docs/reports/0076-progress.md.
2. Implement the rule once in the shared chart layer (width → number of whole columns) and use it in every chart of the list. Classic and Source are frozen: touch them only through that helper.
3. In the report, give the list with "already whole", "fixed" or "not concerned" for each chart.

Acceptance criteria
1. Measured in the browser at 1920 × 960, 1440 × 800 and 390 px, English and French, dark: no partly visible column in any chart of the list, at rest and mid-wave; today always shown.
2. Unit tests for the helper and for the first-day title.
3. Apart from the dropped columns, every page is identical to the build before this task.
4. Screenshots: the five Drinks tabs at 1920 × 960 dark, English and French; one before/after pair for any other page that changed.
5. No new dependency. Build, lint, format:check, test and test:integration pass.

Out of scope
- Colours, hover, layout; any version change.

Save this spec verbatim in docs/specs/0076-whole-columns.md, write the report in docs/reports/0076-whole-columns.md, and print the full report at the end.
