Task 0087 — Insights corrections in Studio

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
- Report 0086 accepted and released as 0.26.0. The project lead used Studio Insights on his own data and asks for the corrections below. Atlas, Classic and Source stay unchanged.
- Read: report 0086, ADR-0048, ADR-0050, ADR-0055, ui/studio/tabs (StudioTabs and its stylesheet), features/statistics/studio (all files), ui/studio/insights (all files), the studioInsights messages in English and French.
- No API change in this task. The backend redo of Insights is a later task.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The Studio frame reaches the lines
1. Today the Studio tab pages sit in a dark rectangle inset inside the main area, with square corners and a visible gap to the sidebar line and to the top bar line. Make the Studio ground fill the whole main area: it starts exactly at the sidebar's border line and at the top bar's border line, with no gap and no inner rectangle. The content keeps its current maximum width and page padding inside it.
2. This is shared by every Studio tab page (Today, the area pages, Insights): fix it once where the frame is drawn, so all of them change together. Atlas, Classic and Source are untouched.

Part B — Overview
1. Remove from the Studio Overview everything below the matrix and the pair detail: the Today and This week sentences and the "All series together" board with its legend, rows and weekday averages. In Studio, Overview ends with the matrix and the pair detail. The Classic pages keep them.
2. /statistics/insights/all-series in Studio now opens Overview at the top.
3. Remove the code that only served the removed Studio parts (check each module has no other user).
4. Trend line in the scatter: draw the least-squares line of the points shown, over the range of their first values, in the text colour at the quiet opacity. Draw it only when its slope has the same sign as the link's direction (together: rising, opposite: falling); otherwise draw nothing. One pure, tested function gives the line or nothing. It is drawn with pathLength="1" like the other lines.

Part C — "What helps" (former Drivers)
1. Rename the tab "Drivers" to "What helps" in English and "Ce qui aide" in French, everywhere it is shown (tab, accessible names, page title parts). The address /statistics/insights/drivers and the mode control "Habits / Best days" stay as they are.

Part D — Notes behind an information button
1. The explanatory paragraphs at the bottom of What helps (both modes), Aftermath and Progress are no longer shown on the page.
2. Their text moves, unchanged, into a small information button (an "i" icon button, accessible name "How this is measured") placed right after the headline sentence of each tab. Activating it opens a popover with the same lines, in the quiet text style; Escape, a click outside or the button closes it. It works with mouse, touch and keyboard, and focus returns to the button when it closes.
3. One shared component in ui/studio/insights for this popover.

Part E — Progress
1. Series whose verdict is "too few days" get no tile. Under the tiles, one quiet line lists them: "Not enough days yet: Sleep score, Sleep duration, …" (French: "Pas encore assez de jours : …"), in the order of the tiles.
2. Each remaining tile draws the series itself instead of the same S-curve: its 7-day average over the whole period as a thin line in the series colour, the first 14 days and the last 14 days shaded as two light bands, and each band's average as a short horizontal segment with its value (the two values shown today). Keep the verdict word (Better, Worse, Uncertain) and the colour rule: series colour when better, grey otherwise. The series values come from data the web already receives; if the Progress answer does not carry them, take them from the daily series of the Overview endpoint for the same period. If neither is possible without an API change, stop and ask.
3. Fix the "Too few days" label that is drawn as an unreadable grey block on some tiles (seen on Time awake).

Part F — Aftermath
1. A difference that rounds to zero reads "0", never "−0" or "+0".

Acceptance criteria
- The Studio ground reaches the sidebar and top bar lines on every Studio tab page; no inner rectangle remains; content width unchanged (screenshots of Today, Body and Insights).
- Studio Overview ends with the matrix and the pair detail; the trend line appears only when it agrees with the link's direction (tested).
- The tab reads "What helps" / "Ce qui aide"; the old addresses still work.
- No explanatory paragraph remains at the bottom of What helps, Best days, Aftermath or Progress; the same text is reachable through the information button, with keyboard and touch (tested).
- Progress shows tiles only for series with a verdict, each with its own curve and two shaded windows, and one line listing the others.
- No "−0" in Aftermath; no unreadable label on Progress.
- Atlas, Classic and Source pages are pixel-identical to before (Insights, Today, Body).
- Contrast and look tests pass; full web and API suites, lint, format check and build pass.
- Screenshots in Studio at 1920 and 390 px, dark and light: Overview, What helps (both modes, one with the popover open), Aftermath, Progress; plus Today and Body at 1920 dark to show the frame.

Out of scope
- Any API change, including the Progress rule that compares the first 14 days of the whole period (later backend redo).
- My charts.
- The base image mirror on GHCR (next task).

Save this spec verbatim to docs/specs/0087-insights-corrections.md and your report to docs/reports/0087-insights-corrections.md, then print the full report at the end.
