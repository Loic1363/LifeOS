Task 0072 — Studio: day matrices and dot columns from direction B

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
- Reports 0068 to 0071 accepted. Drinks and Sleep in Studio are validated by the project lead. He decided not to build a separate Matrix style: the charts he liked in direction B join Studio instead.
- References: direction B of docs/private/explorations/2026-12-19/ (README.md, b-drinks-1920.png, b-drinks-390.png and their pages), for the day matrix ("Every day since …") and the dot columns ("One dot is one drink"). The private folder is never copied into the repository. The project lead also likes GitHub's contribution graph as a model for the day matrix.
- The Studio lessons apply: no notes under charts, two backgrounds, one screen for main pages, both languages, nothing lost.
- Read: ADR-0045, ADR-0046, reports 0068 to 0071, the Studio Drinks sub-pages and charts, the daily summaries (drinks, alcoholic drinks, alcohol energy, water, coffee, soda), the Studio tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The day matrix
1. A new Studio chart component: one rounded square per day, seven rows (Monday to Sunday, labels on the left), month labels on top, the most recent week on the right, today outlined. It covers from the statistics start date (or the first logged day) to today, up to one year, and fits the width without horizontal scrolling on desktop; on a phone it shows the latest weeks that fit, as in direction B.
2. Each square has a level from its value, with a small legend ("Less … More", or the meaning of each level for counts), a tooltip with the date and the real value, a text summary and keyboard reading like the other Studio charts. Days without a log are visibly different from days at zero.
3. Colours from Studio tokens in dark and light, with contrast checked: alcohol in levels of coral (1, 2, 3 or more drinks, or the plan's thresholds), alcohol-free days in green, the current alcohol-free stretch distinguished; water, coffee, soda and energy each in one ramp of a single quiet hue chosen to sit well with the coral.
4. Place it in the Drinks sub-pages: Drinks (drinks per day), Alcohol-free days (alcohol-free days and the current stretch), Water, Coffee, Soda (amount per day), and Weight (alcohol and soda energy per day, which this sub-page currently lacks as a chart). Overview stays as it is.

Part B — Dot columns
On the Drinks sub-page, "Drinks per week" uses dot columns as in direction B: one dot per drink, a full column equals the weekly limit, drinks above the limit visible, weeks labelled. Overview keeps its current columns.

Part C — Sleep
Sleep keeps its bars; no matrix is added there.

ADR to record verbatim

--- BEGIN ADR-0047 ---
# ADR-0047 — Direction B joins Studio

## Status
Accepted. Amends ADR-0045.

## Context
ADR-0045 planned two new styles, Studio and Matrix. After using Studio, the project lead preferred to keep one new style and bring into it the charts he liked in the Matrix direction: day matrices like a contribution graph, and dot columns where one dot counts one unit.

## Decision
There is no Matrix style. Studio is the single new style. Day matrices and dot columns are Studio chart components, used where counting days or units reads better than bars. Atlas remains the default; Classic and Source stay frozen.

## Consequences
Each page is designed once, in Studio. Chart choices are made per sub-page; bars stay where a day holds several parts, as with the sleep stages.
--- END ADR-0047 ---

Acceptance criteria
1. The day matrix appears on the six Drinks sub-pages listed, the dot columns on the Drinks sub-page; Overview and Sleep are unchanged.
2. Every square has its tooltip and the matrices can be read with the keyboard; unlogged days differ from zero days (tested).
3. Colours from tokens; contrast checks pass in dark and light.
4. Main sub-pages still fit 1920 × 960 without scrolling where they did before (measured).
5. Screenshots at 1920 × 960, light and dark, English: Drinks, Alcohol-free days, Water, Weight; Drinks in French; the six matrices at 390.
6. No new dependency; Atlas unchanged; the list-of-facts test passes.
7. Build, lint, format:check, test and test:integration pass.

Out of scope
- Overview and Sleep; Routines and other pages; the phone tabs of direction B (noted for later); any version change.

Save this spec verbatim in docs/specs/0072-studio-day-matrices.md, write the report in docs/reports/0072-studio-day-matrices.md, and print the full report at the end.
