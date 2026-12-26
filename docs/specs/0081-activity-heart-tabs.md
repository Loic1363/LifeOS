Task 0081 — Activity and Heart in tabs (Studio)

Mode: plan first. Read the context, then present your plan and stop. Do not write code before the plan is approved. Once approved, work through every phase without stopping between phases (stop only if architecture is affected), and keep docs/reports/0081-progress.md up to date (rule 12).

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
- Report 0080 accepted and released (0.21.0). Drinks, Sleep and Social use Studio tabs; each page builds its accent scale from its own area token (ADR-0050, studioTabsAreaAccents). Activity and Heart are the next pages.
- Visual reference: docs/private/explorations/2026-12-26/activity-heart-tabs.html (switch Activity / Heart at the top; "Style des graphiques" A and B). Data are fictional. It is a reference for layout, hierarchy and motion, not code to copy. Never copy it or any part of docs/private/ into the repository.
- Read: docs/architecture.md, ADR-0027, ADR-0048, ADR-0049, ADR-0050, reports 0077 to 0080, the Studio Sleep, Drinks and Social tab pages and their shared parts (StudioTabs, StudioScope with area, StudioBoard, StudioBlock, RevealHeading, InfoTip, DayMatrix, RoundedBars, BarList, MiniColumns, MiniBars, SquareBar, KeyFigure, CounterFigure, ComparedBars, PointsMeter, use-bar-growth, use-touchable-point), studio-tabs-tokens and studio-tabs-contrast, the current ActivityPage and HeartPage with activity-view, heart-view and garmin-view, the Garmin endpoints (days, running weeks, activities), the goals (weekly running goal), the score (Health running criterion), the area insights.
- The project has no user model: queries are scoped to the installation's database, as everywhere. New code must not make a later user scope harder.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Frame and colours
1. In Studio, Activity and Heart use the same frame as Social: header with the date, tabs joined to one panel, the shared hover animation, the three-column grid, the same mobile behaviour. Atlas keeps the current Activity and Heart pages unchanged.
2. Activity has two tabs: Steps and Running. Heart has three tabs: Resting, Stress and Body Battery. Each tab shows its name with an icon, one value with a short unit, and a mini chart that mirrors its main chart, whole columns only.
3. Colours follow ADR-0050: Activity builds its scale from the Activity area token, Heart from the Heart area token, added to studioTabsAreaAccents with contrast pairs. Every other mark uses shades of that scale or neutral greys. Better values use the accent text, worse values the neutral secondary text with their sign. No green, no coral.
4. No chips, no legends, no scale notes. Explanations go in an InfoTip on the heading. Every block of a row matches the height of the row's main chart. Nothing overlaps a value.
5. Garmin not connected or no data: the existing Garmin empty state, inside the Studio frame.

Part B — Activity: Steps tab
1. Tab value: today's steps. Mini chart: steps of the latest days.
2. Left: today's steps, large; five segments of 2 000 steps up to a fixed reference of 10 000 (no goal is stored or added); the difference from the 30-day average, better in accent, worse neutral.
3. Centre: a day matrix of steps, like Drinks, whole columns, today ringed. Levels: under 7 000, 7 000, 9 000, 11 000 and more. Hover shows the date and the steps.
4. Right: average a day over 30 days; best day over 30 days with its date; days at 10 000 or more out of 30.
5. Bottom, two columns: steps per day over 30 days as a line with its 7-day average as a dashed neutral line, the latest day marked, hover per day.
6. Bottom right: average steps per weekday over 12 weeks as bars, the two highest in the brightest step, values in thousands.

Part C — Activity: Running tab
1. Tab value: this week's kilometres "of" the weekly running goal. Mini chart: kilometres per week. Without a running goal, the value shows the kilometres only and goal elements are hidden.
2. Left: this week's kilometres, large, "of" the goal; five segments of the goal; kilometres left and weeks at goal over the last 11 completed weeks.
3. Centre: kilometres per week over as many whole weeks as fit (at least 12), bars with a dashed goal line, weeks at goal in the brightest step, the current week marked as in progress in the bar itself, value and week label under each bar.
4. Right: runs this month with their kilometres; average pace of the last 10 runs; longest run with its date.
5. Bottom, two columns: the 6 latest runs as rows: date, a distance bar, distance, pace, average heart rate; the latest in the brightest step.
6. Bottom right: the Health running criterion (points of its maximum) and the average running heart rate of the last 10 runs.

Part D — Heart: Resting tab
1. Tab value: the latest resting heart rate in bpm. Mini chart: the latest days.
2. Left: the latest value, large; the difference from the 30-day average, where lower is better (accent when lower, neutral when higher).
3. Centre: 90 days as a line with a light area under it and the 7-day average as a dashed neutral line, the latest day marked, hover per day.
4. Right: 30-day average; lowest over 90 days with its date; trend (30-day average now against the first 30 of the 90 days).
5. Bottom, two columns: a day matrix of the resting heart rate. Levels are the quartiles of the user's own values over the days shown; lower is brighter.
6. Bottom right: weekly average over 8 weeks as bars, the current week in the brightest step.

Part E — Heart: Stress tab
1. Tab value: yesterday's average stress (today is left out, as in the insights). Mini chart: the latest days.
2. Left: yesterday's stress "of 100", large; four segments for Garmin's levels (Rest 0–25, Low 26–50, Medium 51–75, High 76–100) with yesterday's level lit; the level name and whether it is below or above the 30-day average.
3. Centre: days per level, week by week, over 12 weeks: one stacked column per week, Rest brightest to High darkest, all shades of the Heart scale. Hover shows the counts.
4. Right: 30-day average; calm days (Rest level) out of 30; highest day with its date.
5. Bottom, two columns: a day matrix of stress, calmer is brighter (thresholds 25, 35, 48).
6. Bottom right: average on weekdays against weekends over 12 weeks, as two bars.

Part F — Heart: Body Battery tab
1. Tab value: today's highest Body Battery, with yesterday's low as the unit line. Mini chart: the daily range.
2. Left: this morning's charge, large, with a progress bar; yesterday's high and low in one line.
3. Centre: low and high per day over 30 days as floating bars from low to high on a 0–100 scale; days with a high of 90 or more in the brightest step. Hover shows both values.
4. Right: average high and average low over 30 days; fully charged days (high of 90 or more).
5. Bottom, two columns: a day matrix of the daily high (thresholds 72, 82, 92).
6. Bottom right: average high on the morning after a run against other mornings over 90 days, descriptive wording only, with at least 5 mornings in each group, otherwise "Not enough mornings yet".

Part G — Data
1. Reuse the existing endpoints (Garmin days, running weeks, activities, goals, score). Add an endpoint only if a figure cannot be computed reliably from them, and justify it in the plan.
2. Every figure is computed in a pure, tested function (domain layer if it is on the API, a view function if it stays in the web, as Sleep does). Tests cover: no data, missing days, a week without runs, no running goal, fewer than 5 mornings, quartiles with few values, today left out of stress.
3. Demo data (profile "Alex") fill every block.

Part H — Motion and states
1. Motion as on Social: bars grow, lines draw from the left, dots scale in, figures fade up, hover dims the other marks. All of it respects prefers-reduced-motion.
2. Every block has an empty state in one short line.

Plan to present
1. Data sources per block, and any new endpoint.
2. Components reused, extended and new, with names.
3. Phases, in order, with what is checked at the end of each.
4. Any doubt, as numbered questions (at most 5).

ADR to record verbatim
If ADR-0051 already exists, use the next free number in the file name and title, and report it. Use the same markdown heading markers as ADR-0050.
--- BEGIN ADR-0051 ---
ADR-0051 — Activity and Heart pages in tabs

Status
Accepted

Context
Drinks, Sleep and Social moved to Studio tabs joined to a panel, coloured from their own area (ADR-0048, ADR-0049, ADR-0050). Activity and Heart still used the earlier chart pages.

Decision
In Studio, Activity uses two tabs, Steps and Running, and Heart three tabs, Resting, Stress and Body Battery, with the shared tab strip, hover animation and three-column grid. Each page builds its colours from its own area token, as ADR-0050 states. Atlas keeps the previous pages. All figures come from the existing Garmin, goal and score data. A fixed reference of 10 000 steps is shown on the Steps tab; no step goal is stored.

Consequences
Every Garmin area reads alike in Studio and reuses the same components. The step reference is fixed until a step goal exists. Stress levels follow Garmin's published ranges.
--- END ADR-0051 ---

Acceptance criteria
1. In Studio, Activity shows two tabs and Heart three, with values and mini charts; tabs work with mouse and keyboard; the hover animation matches the other pages.
2. Every block of Parts B to F is present, fed by real data, whole columns only, no overlap, at 1920 and 390 px.
3. Activity and Heart use only shades of their area scale and neutral greys; contrast tests pass in dark and light.
4. Atlas Activity and Heart are unchanged (compared with the build from before the task).
5. Pure functions are tested for the cases of Part G2.
6. Reduced motion disables every animation.
7. Full suites, build, lint and format pass; screenshots of each tab at 1920 and 390 px, plus one in dark.

Out of scope
- A step goal.
- Changes to the score, goals or Garmin sync.
- Other Studio pages.

Save this spec verbatim as docs/specs/0081-activity-heart-tabs.md and your report as docs/reports/0081-activity-heart-tabs.md. At the end, print the full report.

Plan approved, with these answers.

1. Matrix numbers: none in any of the five matrices; values on hover.
2. Longest run: the last 12 months. The label says so ("Longest run, 12 months").
3. Body Battery: do not call it "this morning". The large figure is labelled "Today's high"; the bar and the tab value stay the same. Update the wording of Part F accordingly.
4. Stress stacks: 12 weeks ending with the current week, counted through yesterday, the current week marked as in progress in the column itself.
5. Resting quartiles: computed from the latest 90 days (the same window as the line), so the levels are the same on every screen.

Go ahead with phases 1 to 6 without stopping between phases. Stop only if architecture is affected. Keep the progress file up to date at the end of each phase, then deliver the final report.
