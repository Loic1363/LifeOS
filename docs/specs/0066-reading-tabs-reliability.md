Task 0066 — Insights: reliable Drivers, Best days and Aftermath

Mode: direct implementation. The project lead is away; do not stop to ask. Take the most conservative option on any doubt, write it under "Deviations", and continue.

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
- Report 0065 accepted and released. It named two limits of Drivers, Best days and Aftermath:
  - On random data, about 11 % of the lines read as clear, and two tabs in three showed at least one such line.
  - Slow changes are not removed: a weight that falls for months makes every recent habit look good.
- The links of Overview already handle both: they remove the slow trend and the weekday habit, and protect against chance over all pairs (ADR-0042, Task 0062).
- Progress measures change over time on purpose and stays as it is.
- Read: reports 0062 and 0065, ADR-0042, the statistics domain (series-links and its detrending, habits, group-comparison, difference-wording, drivers, best-days, aftermath), the reading pages and their notes, the cautious-words tests.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Remove slow change and weekday habit
1. Before comparing groups of days, Drivers, Best days and Aftermath remove from each series its slow trend and its weekday habit, with the same method as the links of Overview (reuse it; do not write a second one).
2. Differences stay in real units: they are differences of the adjusted values, which keep the unit of the series.
3. Averages shown beside a difference (for example the averages on best and worst days) stay plain averages, so they remain readable; only the difference and its interval use adjusted values. The page says so in one short line.
4. The notes that warned about slow changes are removed or reworded.

Part B — Protection against chance
1. Intervals become 95 %, still from a bootstrap with a fixed seed.
2. Within one tab and one choice (one measure in Drivers, one definition of a good day in Best days, one trigger in Aftermath), the lines called clear are also protected over all the lines shown together, with a false discovery control at 10 % based on the bootstrap. A line that fails it reads "Uncertain".
3. Target, measured on random series without any real link, with the same series and day counts as the demo data, at 21, 60 and 120 days: at most 2 % of lines read as clear, and at most 10 % of tab views show at least one clear line. Report the measured values before and after, as in Report 0065.
4. Measure the cost on power: on the demo data, list which clear lines stay clear and which become uncertain, before and after.

Part C — Aftermath sentence
A sentence on top of Aftermath says, for the chosen trigger, until which day the effect stays clear for each outcome, or that nothing is clear. It follows the cautious wording rules.

Acceptance criteria
1. Tests: a series with only a slow trend gives no clear line in any of the three tabs; a series with only a weekday habit gives none; a planted real effect of the demo size is still found; intervals are repeatable; the false discovery control is applied per tab and choice.
2. The random-data targets of Part B are met and reported with their numbers.
3. The demo data still shows at least one clear line in Drivers and in Aftermath ("Any alcoholic drink").
4. Screenshots: Drivers, Best days and Aftermath at 1920 (default and dark) and 390 on the demo data.
5. No new dependency; colours and sizes from tokens; no request leaves the machine.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Progress, Overview, All series, My charts; new habits or series; the sidebar; any version change.

Save this spec verbatim in docs/specs/0066-reading-tabs-reliability.md, write the report in docs/reports/0066-reading-tabs-reliability.md, and print the full report at the end.
