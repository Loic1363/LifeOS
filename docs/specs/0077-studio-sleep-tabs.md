Task 0077 — Studio Sleep in tabs

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the four tabs and what each shows, where every fact of the current Studio Sleep goes, the data each chart needs and whether it exists, the small chart of each tab, the grid and the 1920 × 960 fit, the phone layout, the addresses, tests and screenshots.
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
- Reports 0073 to 0076 accepted. The project lead considers Studio Drinks in tabs finished and wants Studio Sleep built on the same model: tabs at the top of a panel, the app sidebar staying the main menu, no drilled-down sidebar on Sleep.
- Reference mockup (private, fictional data): docs/private/explorations/2026-12-23/sleep-tabs.html. Open it in the browser, click the tabs, resize the window. Never copy it into the repository.
- Read: ADR-0046, ADR-0048, reports 0073 to 0076, the Studio Drinks tab components (StudioTabs, MiniColumns, the panel grid, the hover of 0075, the whole-columns helper of 0076), the current Studio Sleep pages and their list-of-facts test, the sleep data the API provides, the Studio tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

What the mockup shows (to reproduce with real data)
- Four tabs: Last night, Duration, Stages, Schedule. Each shows its name, its value and a small chart. The open tab joins the panel; closed tabs use the hover of Task 0075.
- Each tab's small chart is a miniature of a chart of its own panel, built from the same data, so it changes when that chart changes: Last night, the hypnogram of the night (stages on four levels over time); Duration, the "hours every night" day matrix; Stages, the stacked stage columns night after night; Schedule, the bed-to-wake ranges of the last 7 nights. It uses the width left beside the value, whole columns or rows only (Task 0076), never under the text.
- Last night: "You slept" in large figures with chips (bed → wake, best in N nights); "Night by night", the stage bars of the last 7 nights on a 22:00 → 10:00 scale (keep the current Studio chart, which the project lead likes); the four stages of the night with chips; then "Score every night" (day matrix with the score in each square, chips for the average and the best), "Hours per night" (square columns with a target line) and "Score per week". The current Score views fold into this tab.
- Duration: average of 7 nights in large figures, "Hours every night" day matrix, figures (30-night average, longest, shortest), "Hours per night" columns with the target line, "Missed this week".
- Stages: deep sleep last night in large figures, stacked stages over 14 nights, REM / light / awake figures, "Deep sleep every night" day matrix, deep sleep and REM per night in dot columns.
- Schedule: asleep time in large figures, bed-to-wake ranges over 14 nights (after 01:00 in coral), average asleep / up and regularity, "Bedtime every night" day matrix, "Asleep per night" columns with a goal line, late nights per week.
- "All nights" (the 30-night list of today's sidebar) becomes a "Show 30 nights" toggle under "Night by night".
- Colours: the existing Sleep tokens (corals for deep, REM and levels; greys for light and awake). No slate on Sleep.

Rules (Studio lessons, all apply)
- No scale or explanation chips beside chart titles ("1 square = …", "Target … met …", "since …"): the project lead removed them from Sleep. Chips stay only on figures and for a period or a record.
- One grid of three columns shared by all rows (as in 0074), titles of a row on one baseline, 24 px between rows, no stretched empty space.
- Whole columns only (0076), in the panel and in the tabs: day matrices drop their oldest weeks when their column is narrow.
- Tab values: when a tab is narrow, the words beside the value ("avg 7 nights", "deep last night", and the same in Drinks: "from alcohol", "this month") are hidden first, so the small chart keeps room. Apply to the shared tab component, Drinks included.
- The main view fits 1920 × 960 without scrolling, both languages, nothing lost (list-of-facts test, updated with every fact placed), phone layout with the tabs as on Drinks.

Questions the plan must answer
- Does the API store the stage timeline of a night (for the hypnogram), or only totals? If only totals, propose the closest honest miniature and ask.
- Is there a sleep target (for the 8 h line and "Missed this week") and a bedtime goal? If not, propose where they come from and ask.

ADR to record verbatim

--- BEGIN ADR-0049 ---
# ADR-0049 — Sleep in tabs

## Status
Accepted. Amends ADR-0048.

## Context
ADR-0048 let a Studio page use tabs instead of the drilled-down sidebar and kept the drill-down for Sleep. After using Drinks in tabs, the project lead wants Sleep on the same model.

## Decision
Studio Sleep uses four tabs at the top of a panel: Last night, Duration, Stages and Schedule. The app sidebar stays the main menu on Sleep. Each tab's small chart is a miniature of a chart of its own panel, built from the same data. Charts made of columns show whole columns only, and a tab's words beside its value give way before its small chart.

## Consequences
Drinks and Sleep share one tab model, one grid and one hover. The drilled-down sidebar remains only in the Sidebar layout of Drinks, until that layout is removed.
--- END ADR-0049 ---

Acceptance criteria (final ones confirmed after the plan)
1. Studio Sleep shows the four tabs and their panels as in the mockup, with real data, at 1920 × 960 without scrolling, in English and French; the sidebar stays the main menu.
2. Each small chart matches its panel chart; no column cut and no text overlap at 1920 × 960, 1440 × 800 and 390 px.
3. No scale chips beside chart titles on Sleep; one grid; whole columns.
4. The list-of-facts test passes with every fact of the current Sleep placed.
5. Screenshots at 1920 × 960 dark and light: the four tabs; Last night in French; the four tabs at 1440 × 800 dark; the phone in dark.
6. Drinks unchanged except the hidden words of narrow tabs; Atlas and other pages unchanged; no new dependency.
7. Build, lint, format:check, test and test:integration pass.

Out of scope
- The sleep dial; Atlas Sleep; other pages; any version change.

Save this spec verbatim in docs/specs/0077-studio-sleep-tabs.md, write the report in docs/reports/0077-studio-sleep-tabs.md, and print the full report at the end.

Plan approved, with these answers.

1. Last night's small chart: option (A), last night's stages grouped on four levels. Storing Garmin's real stage timeline goes under "Proposals for later specs".
2. Sleep target and bedtime goal: option (a). Two new goals in the Goals panel, nightly sleep (duration) and bedtime (clock time), following the existing goals model exactly (storage, contracts, API, both languages, keyed like the other goals; no single-user assumption). One migration. Until a goal is set: the chip says "No target" / "No goal", the target or goal line is hidden, "Missed this week" shows "No target". Tests for the API, the contracts and the panel. Report the migration name.
3. A late night is a night asleep after the bedtime goal. With no bedtime goal, nothing is coloured as late and "Late nights per week" shows "No goal".
4. The day strip goes; "Go to a night" stays in the header.
5. Per-stage facts: as in your choice 3, except the "Longest … · shortest …" line under each figure. No text line there: longest and shortest with their dates go to the box of the figure (tooltip, keyboard reachable). Two chips at most per figure.
6. "Hours per night" stays on both Last night and Duration.
7. Regularity: your definition is accepted.
8. "Sync Garmin" is already in the app's top bar: nothing to add.
9. Everything else as in your plan. Keep docs/reports/0077-progress.md per standing rule 12. Add to the screenshots: the Goals panel with the two new goals, dark, 1920 × 960.
