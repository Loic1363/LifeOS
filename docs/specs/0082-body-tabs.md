Task 0082 — Body in tabs (Studio)

Mode: plan first. Read the context, then present your plan and stop. Do not write code before the plan is approved. Once approved, work through every phase without stopping between phases (stop only if architecture is affected), and keep docs/reports/0082-progress.md up to date (rule 12).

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
- Report 0081 accepted and released (0.22.0). Drinks, Sleep, Social, Activity and Heart use Studio tabs coloured from their own area (ADR-0050, ADR-0051). Body is next.
- Visual reference: docs/private/explorations/2026-12-26/body-tabs.html. Data are fictional. It is a reference for layout, hierarchy and motion, not code to copy. Never copy it or any part of docs/private/ into the repository.
- The current Body page already draws the weight plan corridor (band), the target, the projection, the fresh start marker and estimated days, and already marks weights above the corridor. Reuse these rules and their tests (body-view, the weight plan endpoint and its trend and status); do not write a second version of any of them.
- Read: docs/architecture.md, ADR-0027, ADR-0050, ADR-0051, reports 0080 and 0081, the current BodyPage with body-view, the weight and weight plan contracts and endpoints, the drinks impact on weight (drinks-view, ImpactOnWeightCard), the goals, the Studio tab pages and their shared parts (StudioTabs, StudioScope with area, StudioBoard, BoardRow, StudioBlock, RevealHeading, InfoTip, StudioSegments, DayMatrix, RoundedBars, ComparedBars, PointsMeter, KeyFigure, CounterFigure, DayLine, garmin-tab-days helpers), studio-tabs-tokens and studio-tabs-contrast.
- The project has no user model: queries are scoped to the installation's database, as everywhere. New code must not make a later user scope harder.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Frame and colours
1. In Studio, Body uses the same frame as the other tab pages: header with the date, three tabs joined to one panel (Weight, Plan, Patterns), the shared hover animation, the three-column grid, the same mobile behaviour. Atlas keeps the current Body page unchanged.
2. Each tab shows its name with an icon, one value with a short unit, and a mini chart that mirrors its main chart, whole columns only.
3. Colours follow ADR-0050: the Body area token gives the scale, added to studioTabsAreaAccents with contrast pairs; other marks use shades of it or neutral greys; better values in the accent text, worse in the neutral secondary text with their sign. One exception with its own meaning: the part of the weight line above the plan corridor uses an "over plan" warning token from the style layer (red family), at 3 : 1 on the panel in dark and light. No other colour.
4. No chips, no legends, no scale notes; explanations in an InfoTip on the heading. Nothing overlaps a value.
5. No weight logged yet, or no weight plan: short empty states inside the frame; without a plan, the Plan tab shows the existing "set your goals" path (needsGoals).

Part B — Weight tab
1. Tab value: the latest weight in kg. Mini chart: the recent trend.
2. Top: one strip of four figures across the panel: latest weight with its change over 30 days; lost since the start with the start weight; kilograms to go with the target; the plan headline (the existing PlanHeadlineCode text) with the weeks left.
3. Below: one large chart across the whole panel width, as tall as the panel allows without scrolling at 1920 × 960. Nothing else on this tab.
4. Period selector in the chart heading with StudioSegments: 30 d, 90 d, 1 y, All (the existing BODY_PERIODS, default All).
5. The chart draws, using the existing rules:
   - the plan corridor as a light hatched neutral band, its upper edge dotted;
   - the target as a dotted neutral line with its label, and the start point with its label;
   - today as a vertical dotted line;
   - the projection as a dashed neutral line to the projected arrival, with a ring and its label, on the periods where the current page shows it;
   - the weight trend line in the Body accent, with no fill under it; segments above the corridor in the "over plan" token;
   - the fresh start marker and estimated days as today.
6. New: milestone badges. A small ring with the number on the trend line, the first day the trend goes under each whole kilogram below the start weight (94, 93, 92…). Only badges inside the period shown are drawn; hover shows the date and "under N kg for the first time". The rule is a pure tested function.
7. Hover anywhere on the chart: a thin vertical cursor and a box with the date, the weight of that day or "Not weighed", the trend and the corridor range.
8. Motion: the line draws from the left, badges scale in one after another, the band and projection fade in.

Part C — Plan tab
1. Tab value: kilograms to go, with the plan headline as the unit line. Mini chart: change per month.
2. Left: a ring of the share of the journey done (lost ÷ start minus target), the percentage in the centre and "lost of total kg" under it.
3. Centre: current pace and needed pace in kg per week as two bars (current in the accent, needed neutral), from the existing plan trend and status; one line saying faster or slower than needed, and by how much.
4. Right: kilograms to go with the target; target date with weeks left; projected arrival at this pace.
5. Bottom, two columns: trend change per week over the last 14 weeks as bars around zero, weeks at or faster than the needed pace in the accent, others neutral, value and week label under each bar.
6. Bottom right: a timeline of four rows: start (date, weight), today, projected arrival, target.

Part D — Patterns tab
1. Tab value: the average next-morning change after a drinking day. Mini chart: weekday differences.
2. Left: that change, large, and the same figure for other mornings. Only pairs of weigh-ins on two consecutive days count; at least 5 pairs in each group, otherwise "Not enough mornings yet". Descriptive wording only. If the drinks impact on weight already computes this, reuse it; otherwise say so in the plan.
3. Centre: each weekday against the 7-day trend over 12 weeks (weight minus trend, averaged per weekday), bars around zero, lighter than trend in the accent, heavier neutral.
4. Right: lightest weekday and heaviest weekday with their difference; longest run of consecutive weigh-in days with its month.
5. Bottom, two columns: a day matrix of weigh-ins over the days that fit, whole columns, today ringed, weighed days in the Body accent and the darker step after a drinking day, not weighed neutral; hover shows the date and the weight.
6. Bottom right: days weighed this month; number of morning pairs used for the figure on the left.

Part E — Data
1. Reuse the existing endpoints (weights, weight plan, day logs or drinks, goals). Add an endpoint only if a figure cannot be computed reliably from them, and justify it in the plan.
2. Every new figure is a pure tested function (view functions in the web, as on the other tab pages). Tests cover: no weight, one weight, no plan, a plan with its date passed, gaps in weigh-ins, the milestone rule at period edges, fewer than 5 morning pairs, a fresh start inside the period, weekday differences with missing days.
3. Demo data (profile "Alex") fill every block, including at least one stretch above the corridor and several milestones.

Part F — States and checks
1. Every block has an empty state in one short line. Reduced motion disables every animation.
2. Atlas Body unchanged (compared with the build from before the task); Drinks, Sleep, Social, Activity and Heart unchanged after any change to shared parts.

Plan to present
1. Which existing body-view and plan rules are reused, and how the new tabs read them.
2. Data sources per block, and any new endpoint.
3. Components reused, extended and new, with names.
4. Phases, in order, with what is checked at the end of each.
5. Any doubt, as numbered questions (at most 5).

ADR to record verbatim
If ADR-0052 already exists, use the next free number in the file name and title, and report it. Use the same markdown heading markers as ADR-0050.
--- BEGIN ADR-0052 ---
ADR-0052 — Body page in tabs

Status
Accepted

Context
The other Studio area pages moved to tabs joined to a panel and coloured from their own area (ADR-0050, ADR-0051). Body still used its earlier page, built around one weight chart with the plan corridor.

Decision
In Studio, Body uses three tabs: Weight, Plan and Patterns. Weight keeps one large chart with its period selector, the plan corridor, the target, the projection and milestone badges, under a strip of four figures. Body builds its colours from its own area token; the part of the weight line above the plan corridor uses a red "over plan" token, a colour with its own meaning as ADR-0050 allows. All figures come from the existing weight, weight plan and drinks data, and the corridor and projection rules of the current page are reused. Atlas keeps the previous page.

Consequences
Body reads like the other Studio pages while keeping its main chart. The red token is limited to the over-plan segments of the Body chart. The Patterns figures are descriptive and need regular weigh-ins to appear.
--- END ADR-0052 ---

Acceptance criteria
1. In Studio, Body shows three tabs with values and mini charts; tabs work with mouse and keyboard; the hover animation matches the other pages.
2. The Weight tab shows only the strip and the large chart, with the corridor, the over-plan segments in red, the target, today's line, the projection, the milestone badges and the period selector; no fill under the line.
3. Every block of Parts C and D is present, fed by real data, no overlap, whole columns only, at 1920 and 390 px.
4. Colours: only shades of the Body scale, neutral greys and the over-plan token; contrast tests pass in dark and light.
5. Atlas Body and the other Studio pages are unchanged.
6. Pure functions are tested for the cases of Part E2. Reduced motion disables every animation.
7. Full suites, build, lint and format pass; screenshots of each tab at 1920 and 390 px, the Weight tab at 30 d and All, plus one in dark.

Out of scope
- Changes to the weight plan rules, the corridor or the projection.
- Editing weights or the plan from the page.
- Other Studio pages.

Save this spec verbatim as docs/specs/0082-body-tabs.md and your report as docs/reports/0082-body-tabs.md. At the end, print the full report.

Plan approved, with these answers.

1. Trend line: yes, a 7-day trailing mean of real weigh-ins only. Estimated days keep their soft mark and say "Estimated" in the box. Every trend figure and the over-plan red use this line.
2. Morning pairs: agreed as proposed (latest 12 months from the statistics start or a later fresh start; a drinking day has at least one alcoholic drink; a pair whose first day is not logged is left out).
3. Over-plan red: a crimson at least 30° of hue from every Body step, drawn slightly thicker than the trend, 3 : 1 on the panel in both themes.
4. Header action: keep "Edit goals" in the Studio Body header, the same way Social has "Log an outing".
5. Change over 30 days in the strip: the trend now minus the trend 30 days earlier (no line if either is missing). The InfoTip of the strip says it is measured on the trend.

Go ahead with phases 1 to 6 without stopping between phases. Stop only if architecture is affected. Keep the progress file up to date at the end of each phase, then deliver the final report.
