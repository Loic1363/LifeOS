Task 0080 — Social in tabs (Studio)

Mode: plan first. Read the context, then present your plan and stop. Do not write code before the plan is approved. Once approved, work in phases and keep docs/reports/0080-progress.md up to date (rule 12).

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
- Report 0079 accepted and released (0.20.0). Drinks (ADR-0048) and Sleep (ADR-0049) already use Studio tabs. Social is the next page to move to the same pattern.
- The current Social page only lists people seen and outings. It is replaced, in Studio, by four tabs: Outings, People, Evenings, Score.
- Visual reference: docs/private/explorations/2026-12-25/social-tabs.html (open it in a browser, click the tabs, hover the charts). Its data and names are fictional. It is a reference for layout, hierarchy and motion, not code to copy. Never copy it or any part of docs/private/ into the repository.
- Read: docs/architecture.md, ADR-0026, ADR-0048, ADR-0049, reports 0073 to 0079, the Studio Drinks and Sleep tab pages and their shared parts (tab strip and hover animation, whole-column helper, RevealHeading, InfoTip, ListToggle, ComparisonDumbbells, StudioSegments, RoundedBars, BarList, NightStrip, RecordFigures, StageRows), the outing, person and outing_person model, GET /api/people and GET /api/people/seen, the Social score pillar and the weekly outing goal, the sleep score per night, the drinks per day.
- Never assume a single user: every new query and endpoint is scoped to the current user, like the existing ones.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Page frame
1. In Studio, Social uses the same frame as Sleep: header "Social" with the date, four tabs joined to one panel, the same tab hover animation, the same three-column panel grid, the same mobile behaviour. Atlas keeps the current Social page unchanged, exactly as Sleep did under ADR-0049.
2. Each tab shows its name with an icon, one value with a short unit, and a mini chart that mirrors the main chart of that tab. Mini charts show whole columns only.
3. Social colour: the existing Social token (the sidebar colour) with a 4-step scale from dark to bright, defined in the style layer. Zero stays the neutral zero of the matrices.
4. People get a stable colour derived from their id, picked from a palette of 10 tokens. Nothing is stored. An avatar is a coloured circle with the initial; its name appears on hover.
5. No chips, no legends, no scale notes. Extra explanation goes in an InfoTip on the heading, as on Sleep.
6. If Drinks or Sleep already have a header action that opens the entry panel on the right section, add "Log an outing" the same way. Otherwise leave it out and propose it.

Part B — Outings tab
1. Tab value: outings this week (Monday to Sunday log days) "of" the weekly goal, from the user's goal, default 2. Mini chart: outings per week.
2. Left: this week's count, large, with a segmented bar of one segment per goal outing. Below it, the run of consecutive weeks at goal; the current week counts only once it reaches the goal.
3. Centre: a matrix of every log day, like Drinks. Level 0, 1, 2 or more; the count is printed in cells with 2 or more; today is ringed; hover shows the date and the outing descriptions. Whole columns only.
4. Right: three figures: outings this month vs the same number of days of last month; average outings per week over the last 12 whole weeks; busiest weekday with its share of outings.
5. Bottom, two columns: outings per week over as many whole weeks as fit (at least 12), bars with a dashed goal line, bars at or above goal in the brightest step, empty weeks drawn as an outline, count and week label under each bar.
6. Bottom right: the 5 latest outings: date, description, avatars of the people.

Part C — People tab
1. Tab value: distinct people seen in the last 30 days. Mini chart: their counts, highest first.
2. Left: the count, large, the row of avatars, and the number of people seen for the first time ever in the last 30 days.
3. Centre: a bubble cloud of the top 10 people over 30 days. Bubble area, not radius, is proportional to the number of outings. Placement is deterministic (same data, same picture) and bubbles never overlap. Hover dims the others and shows name, outings and last seen.
4. Right: the 6 most seen people as horizontal bars in their own colour, with the count.
5. Bottom, two columns: "Not seen for a while": up to 5 people seen at least twice overall but not in the last 14 days, the most seen overall first, with the days since last seen and a thin bar; beyond 30 days the bar uses the warning token.
6. Bottom right: most seen person, and the average group size (people per outing over 30 days).

Part D — Evenings tab
1. Tab value: average time home over the last 30 days, computed as a circular mean around midnight (an end above 1439 is on the next day). Mini chart: duration of the latest outings.
2. Left: average time home, large; below it, the average duration and the latest return with its date.
3. Centre: one row per outing over the last 3 weeks (latest first, at most 9), a horizontal range from start to end on a 17:00 to 06:00 axis, times clamped to the axis. Ranges ending after 01:00 use the brightest step. Hover shows the date, description and times.
4. Right: sleep after an outing: the average sleep score of nights after an outing day vs other nights, over the last 90 days, and the difference. Reuse ComparisonDumbbells if it fits; otherwise two bars. Wording is descriptive only ("after an outing", "other nights"), never causal. Below 5 nights in either group, show "Not enough nights yet". The plan must state which night counts as "after" an outing day, using the existing log-day rules.
5. Bottom, two columns: outings per weekday over the last 12 weeks, the two highest in the brightest step.
6. Bottom right: longest evening with its date; average drinks on outing days vs other days over 90 days, in the unit used by the Drinks page.
7. Outings without an end time are left out of time-based figures; if any are left out, the InfoTip says how many.

Part E — Score tab
1. Tab value: the current Social pillar points "of 300". Mini chart: weekly points.
2. Left: the points, large, with a progress bar and the change over 30 days.
3. Centre: points per week over the last 10 to 14 whole weeks, same bar style as Part B.
4. Right: weeks at goal over the last 12 weeks; the share of the Social pillar in the total score.
5. If weekly pillar history does not exist, the plan must say how it is computed (from stored data, never stored as a new table without approval).

Part F — Data and API
1. All figures are computed in the domain layer from existing tables, with unit tests on edge cases: no outing, no people, outings across midnight, outings before 05:00 (ADR-0026), weeks with no outing, missing end times, a user with data and another without.
2. Expose them through as few endpoints as reasonable, with zod contracts in packages/contracts. The plan lists each endpoint, its query parameters and its response shape.
3. No new table and no migration unless the plan justifies it and it is approved.
4. Demo data (local preview, profile "Alex") includes enough outings and people to fill every tab, with fictional names.

Part G — Motion and states
1. Motion as on Sleep: bars grow, ranges draw from the left, bubbles scale in one after another, figures fade up, hover dims the other marks. All of it respects prefers-reduced-motion.
2. Every block has an empty state in one short line. Nothing overlaps a value. Every block of a row matches the height of the row's main chart.

Plan to present
1. Endpoints and response shapes; domain functions and their tests.
2. Components reused vs new, with names.
3. The "night after an outing" rule and the weekly pillar computation.
4. Phases, in order, with what is checked at the end of each.
5. Any doubt, as numbered questions (at most 5).

ADR to record verbatim
If ADR-0050 already exists, use the next free number in the file name and title, and report it.
--- BEGIN ADR-0050 ---
ADR-0050 — Social page in tabs

Status
Accepted

Context
The Social page only listed people seen and outings, with no reading over time. Drinks (ADR-0048) and Sleep (ADR-0049) moved to Studio tabs joined to a panel, and the same pattern makes pages consistent.

Decision
In Studio, Social uses four tabs joined to one panel: Outings, People, Evenings and Score, with the shared tab strip, hover animation and three-column grid. Atlas keeps the previous page. All figures are computed in the domain layer from the existing outing, person, sleep, drinks and score data, scoped to the current user. People get a colour derived from their id from a palette of design tokens; no colour is stored. The comparison of sleep after an outing is a descriptive average with a minimum sample, never worded as a cause.

Consequences
Social reads like Drinks and Sleep and reuses their components. No new table is needed. Person colours can repeat when there are more than ten people. The sleep comparison depends on both sleep and outing data being logged.
--- END ADR-0050 ---

Acceptance criteria
1. In Studio, Social shows four tabs with values and mini charts; switching tabs works with mouse and keyboard; the hover animation matches Drinks and Sleep.
2. Every block of Parts B to E is present, fed by real computed data, with whole columns only and no overlap, on 1920 and 390 px.
3. Atlas Social is unchanged. The entry panel outing section is unchanged.
4. Domain tests cover the edge cases of Part F; new endpoints have contract tests; another user's data never appears.
5. Bubble placement is deterministic and bubbles never overlap (tested).
6. Reduced motion disables every animation.
7. Full suites pass; build passes; screenshots of each tab at 1920 and 390 px, plus one in dark.

Out of scope
- Editing outings or people from the Social page.
- Merging or renaming people.
- Any change to the Social score rules or the weekly goal.
- Other Studio pages.

Save this spec verbatim as docs/specs/0080-social-tabs.md and your report as docs/reports/0080-social-tabs.md. At the end, print the full report.

Plan approved, with these answers and changes.

1. Single user: yes, read "scoped to the current user" as the installation's own database, as every existing query does. Do not add a user column or migration. New code must not make a later user scope harder: no module-level state, repository methods and the use case receive everything they need as parameters. Test "another user's data never appears" with one filled and one empty data set, as you propose. Add under "Proposals for later specs": a user model before 1.0.0, needing its own ADR.
2. Score chart: no dashed line. Weekly points bars use the brightest step for weeks whose outings reached the weekly goal, the same rule as the Outings tab.
3. Days not logged: left out of both groups, as you propose. The InfoTip of the sleep and drinks blocks states the number of nights or days in each group.
4. Current week: the week bars end with the current week, marked as in progress. The difference must be visible in the bar itself (outline or softer step from the style layer), not only in the label. Averages and weeks at goal use completed weeks only.
5. "Log an outing": yes, the same way as "Edit last drink".
6. Person colour: if person ids are integers, id mod 10; otherwise a stable hash of the id mod 10. Test that the same id always gives the same colour.
7. docs/reports/0078-progress.md: delete it and mention it under Changes.

Proceed with phase 1.

Good work, accepted.

1. ADR-0050: add the same markdown heading markers as ADR-0049 (title and the four section names). The words stay exactly as given; nothing else changes.
2. The type error in statistics-readings.controller.spec.ts:59 is known and out of scope. Mention it under Open questions only.
3. Leave the running preview on 4000 and 5173 alone, as you did. Use your own instances on 4100 and 5174.
4. Continue with phases 2 to 6 without stopping between phases. Stop only if architecture is affected. Keep the progress file up to date at the end of each phase, then deliver the final report.

Part 2 — Area colours for Drinks and Sleep

The project lead validated Social on the preview. Before the pull request, apply the same colour rule to the Studio Drinks and Sleep tab pages.

1. Rule: the accent scale of each Studio tab page is built from its own area token (the sidebar colour), the same way as the Social scale: 4 steps for dark and for light, in studio-tabs-tokens, with contrast pairs in studio-tabs-contrast (3:1 for marks, 4.5:1 for text on marks). Social stays as it is.
2. Sleep: the Sleep area token replaces the current Sleep accent everywhere the accent is used: tab name on hover, mini charts, the night matrix levels, bars, dial, strip, rings and highlighted figures. Sleep stage colours (Deep, Light, REM, Awake) keep their current meaning and colours unless one becomes hard to tell from the new accent; if so, report it and do not change it.
3. Drinks: the Drinks area token replaces the current Drinks accent the same way. The slate of alcohol-free days stays slate. If slate and the new scale are hard to tell apart (check the contrast between adjacent matrix marks), report it with a screenshot and do not change it.
4. Nothing else changes: no layout, size, motion or text change. Atlas is unchanged.
5. ADR-0050 is not merged yet: add this sentence at the end of its Decision section, words exactly as given: "Every Studio tab page builds its accent scale from its own area token, so a page matches its colour in the sidebar; colours with their own meaning, such as sleep stages or alcohol-free days, keep it."
6. Checks: the tests of the touched modules, the stylesheet guard, the contrast tests. Screenshots of every Drinks and Sleep tab at 1920 px in dark and light, before and after, and one of each page at 390 px. Then the full web suite once.
7. Append a "Part 2" section to docs/reports/0080-social-tabs.md (Results, Changes, Deviations) and print only that section.

Part 3 — Sleep: no colour outside its area

Drinks after Part 2 is accepted as it is, slate included. Sleep still shows colours from outside its area: the coral of Deep and REM, and green for good values. On Sleep, every colour must come from the Sleep scale or the neutral greys.

1. Sleep stages: Deep and REM take two shades from the Sleep scale, Deep the stronger. Light and Awake keep their greys. The four stages stay easy to tell apart: at least ΔE 20 between any two stages, and marks at 3 : 1 on the panel, in dark and light. This applies everywhere a stage is drawn: the Last night and Stages tab mini charts, Night by night bars and legend, 30-night list, Stages tab (ring, rows, mini bars), the stage labels and dumbbells of the right column, and any tooltip.
2. Good and bad values: on Sleep, a better value (score above average, record, a change in the good direction) uses the Sleep accent text instead of green. A worse value uses the neutral secondary text with its sign. Unchanged stays neutral. Text stays at 4.5 : 1.
3. Review every Sleep tab in dark and light and list in the report any colour still outside the Sleep scale and the greys, with where it is. Change it unless it is a system state (an error or warning message); list those you kept.
4. Drinks, Social and Atlas do not change. Shared components keep their current colours for other pages: Sleep gets its colours through its area, as in Part 2.
5. ADR-0050: replace the sentence added in Part 2 with this one, words exactly as given: "Every Studio tab page builds its accent scale from its own area token, so a page matches its colour in the sidebar. Its other marks use shades of that scale or neutral greys; only a colour with its own meaning on that page, such as alcohol-free days on Drinks, keeps it."
6. Checks: tests of the touched modules, the stylesheet guard, the contrast tests. Screenshots of every Sleep tab at 1920 px in dark and light, after, and the Sleep page at 390 px. Then the full web suite once.
7. Append a "Part 3" section to docs/reports/0080-social-tabs.md (Results, Changes, Deviations) and print only that section.
