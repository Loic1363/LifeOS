Task 0074 — Studio Drinks tabs: less text, one grid, no empty space

Mode: plan first, kept short. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: for each of the five tabs, the final text of every title and line, the chips, the grid, the second chart added where required, and the facts moved to tooltips or removed.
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
- Report 0073 accepted and released. The project lead uses the Tabs layout of Studio Drinks with real data and likes the idea, but finds it far too wordy, misaligned in places and with large empty areas. This task fixes the five tabs only.
- Read: report 0073, ADR-0048, the Studio Drinks tab components, their wording files, the list-of-facts test, the day matrix, dot columns and square columns, the Studio tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Text: concrete, not sentences
1. Every chart and key figure has a title and at most one short line (about 50 characters at most). No paragraph anywhere in the panel. Today's offenders: the sentence under the alcohol-free counter, the three lines under "Drinks per week", under "Alcohol-free days per week", under "Water per day", under "Alcohol energy per week", and "This is the body weight that the energy of alcohol stands for".
2. Numbers that matter become chips beside or under their title, in the style of the existing chips ("0 this week"): for example "Limit 14", "Avg 6.5", "Longest 5 d 4 h", "Target 2 · met 6 of 12". Keep at most three chips per chart.
3. The legend of a chart is one row.
4. Facts that are neither in a title, a line nor a chip move to the box (tooltip) of the chart they belong to, or are removed when another element of the same tab already shows them. The plan lists each fact and its fate. The list-of-facts test is updated accordingly; every removal is listed in the report.
5. Both languages; French lines obey the same length.

Part B — One grid per panel
1. The panel uses one grid of columns shared by all its rows: the left edge of the right column of the top row is the left edge of the right block of the bottom row ("Weight this month" on Alcohol), and the same for the other columns.
2. The titles of the blocks of a row sit on one baseline.
3. The right column of key figures holds three figures at most, compact, and never runs taller than the row it belongs to (today Energy's runs far below its row).
4. A test measures these edges and baselines at 1920 × 960 on the five tabs.

Part C — No empty space
1. The bottom row follows the top row with the same gap on every tab; it is never pushed to the bottom of the panel. The panel may end higher than the page when the content is shorter; nothing is stretched to fill it.
2. Water and Coffee: the bottom row holds two charts side by side: the existing per-day chart of the last 30 days, and a new per-week chart over 12 weeks in square columns, as on Alcohol, with its average as a chip.
3. Weight: the bottom row holds "Weight this month" and a new chart "Alcohol as body weight per week" over 12 weeks in square columns.
4. Energy: the bottom row starts right under the top row; no empty band between them.
5. The squares of "Weight this month" (today very large on the Weight tab) use the same fixed size token as on Alcohol on every tab; they never stretch to the available width.

Part D — Day matrices start with the data
1. On Water, Coffee, Energy and Weight, the day matrix starts at the first day that measure was logged (or the tracking start date, whichever is later), with at least 12 weeks shown and 365 days at most. The title names the first day. Squares grow accordingly, within the existing size tokens.
2. Alcohol keeps its 34 latest weeks with numbers.

Acceptance criteria
1. No paragraph in any tab; every line under a title fits one line at 1920 px in both languages; at most three chips per chart.
2. Shared column edges and title baselines, measured by test, on the five tabs.
3. No empty band larger than the standard row gap between rows, on the five tabs, with the demo data and with data logged only over the last 6 weeks.
4. The new per-week charts of Water, Coffee and Weight; the fixed size of the weight squares.
5. Day matrices start at the first logged day as in Part D.
6. Nothing scrolls at 1920 × 960, in English and French.
7. The list-of-facts test passes, updated as in Part A; the report lists every fact moved or removed.
8. Screenshots at 1920 × 960, dark, English: the five tabs; plus a demo where data starts 6 weeks ago (Water and Weight); Alcohol in French; Alcohol and Water at 390 px dark.
9. The Sidebar layout, Sleep, Atlas and other pages unchanged; no new dependency.
10. Build, lint, format:check, test and test:integration pass.

Out of scope
- The Sidebar layout and its removal; the phone bar; other pages; any version change.

Save this spec verbatim in docs/specs/0074-studio-drinks-lighter.md, write the report in docs/reports/0074-studio-drinks-lighter.md, and print the full report at the end.

Plan approved, with these answers and adjustments.

Answers
1. Alcohol bottom row: "Alcohol-free days per week" on the left under the counter, "Drinks per week" in the middle under the matrix, "Weight this month" on the right, as you propose.
2. Keep the measuring script outside the repository and put its results in the report, as in earlier tasks.
3. Yes: first day with an amount above zero, or the tracking start if later; below 12 weeks, earlier days drawn as not logged.

Adjustments
4. Two chips per chart at most, not three. The goal is less text, not text moved into chips. Each average keeps its period inside its chip ("Avg 4 · 17 wk").
   - Counter: [Longest 18 d 4 h] only; the dates of the longest stretch go to the bar's box. [Fresh start] or [Longest yet] replaces it when it applies.
   - Drinks per week: [Limit 7 · 7 left] (or at limit / over, in coral) and [Avg 4 · 17 wk]. "Over 1 of 12 wk" goes to the chart's box; the stronger colour already shows those weeks.
   - Alcohol-free days per week: [Target 5 · met 6 of 12] and [Avg 4.8 · 17 wk].
   - Every other chart: two chips at most, as in your plan.
5. The insight line under a chart is kept only if it says something no chip says, and fits one line at 1920 px in both languages; otherwise it is dropped and its text goes to the chart's box. List each case in the report.
6. Everything else as in your plan. Keep docs/reports/0074-progress.md per standing rule 12.
