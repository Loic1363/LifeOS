Task 0086 — Insights in the Studio style

Mode: plan first. Present your plan and stop. Do not write code before the plan is approved.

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
- Report 0085 accepted and released as 0.25.0. This task gives Insights (Statistics → Insights) a Studio page in tabs, after ADR-0048 and ADR-0050. Atlas, Classic and Source keep their current Insights pages unchanged.
- Visual reference: docs/private/explorations/2026-12-30/insights-tabs.html (open it in a browser; never copy it into the repository). The reference is the Overview "B · Matrice des liens" and the Drivers, Aftermath, Progress and My charts tabs. Ignore the "A" and "C" overviews: they were rejected. The numbers in the reference are fictional; real values come from the API.
- Read: docs/architecture.md (The Studio window, Charts, Statistics), docs/features.md ("Statistics: Insights" and "Chart insights"), ADR-0042, ADR-0043, ADR-0048, ADR-0050, the Studio pages of Social, Body and Today (features/areas/studio, ui/studio/tabs, style/studio), and the current Insights feature in the web app (all its tabs and their API calls).
- Backend: this task uses the existing Insights endpoints only. A new endpoint or a change to an answer is out of scope: if the page cannot be built without one, stop and ask. The full backend redo of Insights is a later task.
- The project has no user model: queries are scoped to the installation's database, as everywhere. New code must not make a later user scope harder.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The page and its tabs
1. In the Studio style, Insights becomes one page in tabs with the Studio tab pattern of ADR-0048 (tabs joined to the panel, hover motion, value and mini chart per tab): Overview, Drivers, Aftermath, Progress, My charts.
2. No area colour for the page itself: tabs, panel and text use the neutral Studio tokens. Every series keeps the colour of its area (the area tokens of the sidebar) wherever it is drawn: dots, lines, bars, points. A series with no area uses a neutral token. One shared, tested mapping from series to colour token.
3. Each tab shows a value and a mini chart taken from its own data:
   - Overview: the number of links found; mini = the strength of each link, strongest last.
   - Drivers: the largest clear difference for the default outcome, with its habit, such as "−9 after 3+ drinks"; mini = the differences sorted by size.
   - Aftermath: until which day the default habit's outcomes stay clear, such as "2 days to recover"; mini = the day-by-day difference of the first outcome.
   - Progress: "N of M better"; mini = the changes sorted.
   - My charts: the number of charts; mini = neutral bars.
   A tab whose data is missing or not enough shows a dash and the number of days still needed, as the current page does.
4. The period selector (Since start, 30 d, 90 d, 365 d) sits at the top right of the page, as in the reference, and applies to every tab.
5. Every current feature of Insights is kept. Two current tabs move into the new tabs:
   - "All series" becomes the lower part of Overview (Part B, 3).
   - "Best days" becomes a second mode of Drivers, switched by a two-choice control "Habits / Best days" (Part C).
   The current addresses keep working: /statistics/insights/all-series opens Overview scrolled to the series chart, /statistics/insights/best-days opens Drivers in the Best days mode.
6. Texts in English and French, as the current Insights page.

Part B — Overview
1. Top, two columns with no card background, separated by a thin vertical rule (no box inside the panel):
   - Left, "What goes together": a lower-triangle matrix of the series. Each pair appears once; the line "Each pair appears once: read a row against a column." sits under the title. Rows and columns show the series that have at least one link in the period, in a fixed order by area; their labels carry the area colour dot. A pair with a link shows a round dot whose size grows with the strength, filled with the "together" token or the "opposite" token; a pair without a link shows its empty cell only. Legend under the matrix: together, opposite, "larger = stronger". The dots appear with a short staggered pop, diagonal by diagonal.
   - Right, the detail of the selected pair: the two series with their colour dots, the strength chip (light, clear, strong), one sentence that only says the direction and the timing ("When one goes up, the other goes down, next day." / "They rise and fall together, same day."), a scatter plot of the paired daily values (for a next-day link, each value of the first series is paired with the next day's value of the second), points in the colour of the second series, a straight guide line, then three figures: Strength, Timing, Based on (days). Last line: "A link says two series move together. It is never a cause."
   - Clicking or pressing Enter on a dot selects its pair; the strongest link is selected first. Keyboard: the dots are focusable buttons with an accessible name ("Alcoholic drinks and Sleep score, opposite, next day, strong, 212 days").
   - With no link in the period, the matrix area says how many paired days are still needed, as the current page does.
2. The scatter points come from the daily series the Insights endpoint already returns. No statistic is computed in the browser beyond pairing the values and placing the guide line from the strength the API gives.
3. Below, the former Overview and All series, restyled: the day and week sentences, the series chart on one time axis with the series picker and presets, the rows in real units, the shared day reading on hover, touch and keyboard, and the weekday averages with their number of days. Behaviour unchanged; only the look follows Studio (no card background, area colours, Studio type and spacing).

Part C — Drivers, Aftermath, Progress, My charts
1. Drivers, mode Habits: one row per habit with a dumbbell on a shared axis (average without, average with, joined by a bar in the outcome's colour), the difference, its interval and its number of days. An uncertain line is drawn grey with an "Uncertain" chip. The outcome selector sits at the top. Mode Best days: the current Best days content, restyled the same way.
2. Aftermath: the habit picker as pill buttons, the sentence that says until which day each outcome stays clear, then one column per outcome with four bars (the day, +1, +2, +3), interval whiskers, the value above or below each bar; a bar that is not clear is grey.
3. Progress: the headline "N of M series are better than in your first 14 days", then one tile per series with a curve from the first value to the last, drawn upward or downward with the real direction of the value, in the series colour when better and grey otherwise.
4. My charts: the user's charts as Studio tiles in two columns with their existing controls (move up, move down, edit, delete), and the "New chart" tile with a dashed border. The editor keeps its current behaviour.

Part D — Motion and quality
1. Entrance motion: tiles and rows fade up with a short stagger, bars grow, lines draw. Any line-draw animation uses pathLength="1" so it never depends on a measured length (the cause of the bug fixed in 0085). Nothing moves with reduced motion.
2. Tokens: add only what is missing to the Studio style layer (the "together" and "opposite" link colours for dark and light, the matrix cell, the rule), with contrast tests for text and marks like the other Studio pages.
3. Mobile at 390 px: the tabs follow the Studio phone pattern; the matrix stays readable (horizontal scroll inside its own block if needed, never the page), the pair detail goes under it.

ADR to record verbatim
--- BEGIN ADR-0055 ---
# ADR-0055 — Insights in the Studio style

## Status
Accepted

## Context
Insights crosses every area of LifeOS. In the Studio style each area page is drawn in tabs and coloured from its area token (ADR-0048, ADR-0050). Insights belongs to no area, and its seven tabs do not fit one Studio tab bar.

## Decision
In the Studio style, Insights is one page with five tabs: Overview, Drivers, Aftermath, Progress and My charts. Overview opens on a matrix of the links between series with the detail of one pair, and holds the former All series chart below it. Best days becomes a mode of Drivers. The page uses neutral tokens only; every series is drawn in the colour of its area. The current addresses keep working. The other styles are unchanged.

## Consequences
The links become the first thing Insights shows, and a series looks the same on Insights as on its area page. Two tabs disappear from the tab bar while their content stays reachable. The backend is unchanged by this decision; its redo is a later task.
--- END ADR-0055 ---

Acceptance criteria
- Studio Insights shows the five tabs with values and minis from real data; the matrix, the pair detail and the four other tabs match the reference in layout, colours and motion.
- Every current Insights feature is reachable; /statistics/insights/all-series and /statistics/insights/best-days land as described.
- Series colours come from one tested mapping; no hardcoded colour in components.
- The pair selection works with mouse, touch and keyboard, with accessible names.
- No line animation depends on a measured length; reduced motion shows the final state.
- Atlas, Classic and Source Insights pages are pixel-identical to before (screenshots).
- No new endpoint and no change to an API answer.
- Contrast and look tests pass; full web and API suites, lint, format check and build pass.
- Screenshots in Studio, at 1920 and 390 px, dark and light: Overview (top and series chart), Drivers in both modes, Aftermath, Progress, My charts; one hover on a closed tab.

Out of scope
- Any change to the Insights backend, its statistics or its sentences.
- Insights in Atlas, Classic and Source.
- Other pages, Learning, Gym, Routines.

Save this spec verbatim to docs/specs/0086-studio-insights.md and your report to docs/reports/0086-studio-insights.md, then print the full report at the end.

Plan approved, with these answers. Go through all six phases without stopping, keeping docs/reports/0086-progress.md up to date after each one.

1. Period: option (b). The selector is shown on Overview only, as today. On Drivers, Aftermath and Progress the subtitle reads their real period ("Since 20 Oct 2025 · 436 days"); My charts keeps the period of each chart. No disabled control.
2. Strength: show the word (Light, Clear, Strong) and use three dot sizes. Draw no guide line in the scatter: a line with an invented slope would look like a measurement. Report the missing coefficient under "Proposals for later specs" for the backend redo.
3. One series chart: yes. Fold the old overlay chart into the All series board (presets, legend, rows, shared day cursor). The weekday averages follow the board's selection; when more than four series are selected, they show the first four in board order with a quiet line saying so. "Show in the chart" in the pair detail replaces the old link click and sets the board to that pair. The board's format becomes the one written; the old format of the "series" parameter is still read, so old links keep working (tested).
4. Aftermath value: when nothing is clear, show "No clear effect" (no number). When the effect is still clear at +3, show "4+ days". The tab values of Aftermath and Drivers always use the default habit and the default measure, whatever is picked inside the tab.
5. Progress mini: accepted, sorted by relative change, "better" bars lit.
