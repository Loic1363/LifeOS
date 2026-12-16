Task 0063 — Insights: tabs, start date, All series

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the tab structure and routes, the start date setting and how every Insights computation uses it, the All series chart (selection, presets, line styles, highlight, hover, scaling, missing days, performance with up to 19 series over a year), the per-series rows under it, the pairs linked by construction, layouts at 1920, 1440 and 390 px, every state, tokens, tests and screenshots.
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
- Report 0062 accepted; 0.9.1 is in production. Seen with real data: the project lead started logging around late November, so manual series have only a few weeks of days. Only Garmin series pass the link rules, and the one link shown (resting heart rate with Body Battery) is linked by construction, since Garmin derives Body Battery partly from heart rate.
- The left sidebar is complete: nothing is added to it, ever. New views live inside pages, as tabs.
- Nothing already built is removed. The current Insights page stays as it is, as the "Overview" tab.
- Read: report 0062, ADR-0042, the statistics domain, use case, route and contracts, the Insights page, OverlayChart and overlay-model, the Settings page and its sections, the sidebar and routing, docs/design and the existing chart tokens, the preview demo data.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Tabs
1. The Insights page gets a tab bar under its title, in the existing LifeOS style: "Overview" (the current page, unchanged except Part D) and "All series". Each tab has its own address under /statistics/insights; the sidebar item stays "Insights" and opens Overview.
2. The tab bar is built to take more tabs later (Drivers, Best days, Aftermath, Progress come in Task 0064); none of them is added now.

Part B — Start date
1. A new setting in Settings, in a "Statistics" section styled like the other sections: "Count statistics from", a date chosen by the user. By default it is the first day with any manual entry in LifeOS. It is stored with the other user settings on the server.
2. Every Insights computation, in every tab, ignores days before this date: series, links, sentences, weekday averages, All series.
3. The period chooser keeps 30, 90 and 365 days and gains "Since <date>", the default, which runs from the start date to today. A quick period never reaches before the start date; when it would, the page says the period starts at the start date.

Part C — All series
1. One large chart that can show every series. Each series keeps its area colour; series of the same area are told apart by solid, dashed and dotted lines (and, past three, a plan-proposed fourth pattern). Each line runs on its own scale, as in Overview.
2. A legend grouped by area is also the picker: every series can be switched on or off. Presets switch groups in one click (the plan proposes them, for example Sleep, Habits, Body, All, None). The default selection is chosen by the plan for readability; the selection is kept in the page address.
3. Pointing at a series in the legend brings its line forward and dims the others. Pointing at a day shows a vertical line and the real value, with its unit, of every visible series that day; the same works with the keyboard.
4. Missing days are gaps, never invented values. Smoothing follows the Overview rule (daily values up to 30 days, 7-day averages beyond), stated in the legend.
5. Under the large chart: one small chart per series, grouped by area in the area order of the sidebar, full width, in real units, sharing the same time axis and the same hover line as the large chart.
6. States: enough data, too little data, no data, loading without layout jumps.

Part D — Pairs linked by construction
Add to the pairs never tested every pair where Garmin derives one value from the other, at least resting heart rate with Body Battery and stress with Body Battery, and any other the plan finds in Garmin's documentation, with sources. Sentences and the links list never use such a pair.

Acceptance criteria (final ones confirmed after the plan)
1. Overview behaves as before, except Part D.
2. The start date is respected by every computation (tested) and editable in Settings.
3. All series shows every series, presets, highlight, hover values, gaps and the per-series rows, at 1920 (default and dark), 1440 and 390.
4. No new dependency; every colour and size from tokens; no request leaves the machine.
5. Screenshots on the preview demo data: All series at 1920 (default and dark), 1440 and 390, with "All" and with a preset; the Settings section; Overview at 1920.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Drivers, Best days, Aftermath and Progress (Task 0064); the sidebar; road data; chart variants elsewhere; any version change.

Save this spec verbatim in docs/specs/0063-insights-all-series.md, write the report in docs/reports/0063-insights-all-series.md, and print the full report at the end.
