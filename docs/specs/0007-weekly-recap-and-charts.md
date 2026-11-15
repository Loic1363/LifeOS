# Task 0007 — Weekly recap, weight corridor and area pages

## Mode
Plan first. Read the files listed in Context and look at the inspiration images and video frames, then present and stop:
1. Your choices as a numbered list, one decision per item: API changes (schema, migration, routes, shapes), domain computations, chart components and their props, pages and layout, goals editing, phases, tests, screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

## Standing rules
1. Never run any git command, never create Git hooks.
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

## Context
Reports 0005 and 0006 are accepted. Read first: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/, docs/specs and reports 0004 and 0005, docs/ideas.md, the images in docs/design/inspiration/. Extract a few frames of inspiration/life-goals.mp4 to study its charts.

A weekly recap of the kind often kept in a spreadsheet shows progress towards the weight goal as a bar, alcohol and weight compared with the previous week, kilocalories from drinks converted into kilograms, and a weight chart drawn inside a corridor between two curves, so that weight is lost neither too fast nor too slowly. This task brings that recap and those charts into LifeOS, with the visual standard of the inspiration images. Beauty remains the first priority. During the live verification, use the test database, as in Task 0005.

## Allowed dependencies
d3-scale, d3-shape, d3-time and their @types packages, in apps/web only, for scales and path generation. Charts are rendered as React SVG components; no charting library. Current stable versions, pinned exactly. Nothing else.

## Part A — Goals and drinks energy (API)
- Goals gain a weight plan: planStartDate and planStartWeightKg (both optional, same bounds as other dates and weights). Together with the existing targetWeightKg and targetWeightDate they define the corridor. targetWeightDate must be after planStartDate. Add a weekly running distance goal in km (0 to 300, optional), stored now and used once Garmin data exists.
- Journey start: the earliest logged weight is the starting point of the weight journey. Overall weight progress = (journey start weight − latest weight) / (journey start weight − target weight), as a fraction, null when any input is missing.
- Drink energy: each drink type gets a default energy in kcal per 100 ml in the domain catalogue (water 0, coffee 0 per cup, soda 42.4, beer 43, wine 68, spirits 237.5), restated in contracts under the agreement test. Day totals and weekly progress gain kcal from drinks and the equivalent body weight in kg at 7700 kcal per kg. Energy is derived, not stored.
- Weekly progress gains the previous week's values and the changes: alcohol units (absolute and percent), drinks kcal, weight change, logged days.
- New route GET /api/weights?from=&to= returning every logged weight in the range (no 366-day limit; at most 10 years), lightweight: date and weight only.
- New route GET /api/weight-plan returning the corridor as weekly points from planStartDate to targetWeightDate: date, fast curve, slow curve, and the plan's middle line (average of both). Empty when the plan is incomplete.
- Corridor curves, with S the plan start weight, T the target weight, x the elapsed fraction of the plan in [0, 1], and k = 3:
  fast(x) = T + (S − T) × (e^(−kx) − e^(−k)) / (1 − e^(−k))
  slow(x) = S − (S − T) × (e^(kx) − 1) / (e^k − 1)
  Both start at S and end at T; the fast curve loses weight early, the slow one late. k is a domain constant.
- New route GET /api/weeks?from=&to= returning weekly progress for a range of ISO weeks (at most 104).
- One migration for the new goal columns, with check constraints.

## Part B — Chart components (apps/web/src/ui/charts)
Built with d3-scale and d3-shape, rendered as SVG, styled only through tokens. They follow the video: thin neutral lines, neutral bars with the most recent one dark, a dashed vertical marker on the current point, light gridlines, small mono or caption labels, no chart borders, no gradients except the hatched corridor.
- LineChart: one or more series, time axis, optional band between two series (the corridor, drawn with a light hatched or tinted fill), optional horizontal reference line (target), highlighted last point with a dashed marker, hover or focus tooltip showing the date and value.
- BarChart: one value per period, optional limit line, last bar emphasized, tooltip.
- ProgressBar: thin bar with a label and value, as in kpi-board.jpg.
- Accessible: each chart has a title, a text summary for screen readers, and keyboard-reachable points.
- Empty and sparse states: fewer than two points shows the hatched surface with a short message.

## Part C — Weekly recap on Today
Below the KPI row, a "This week" section in the spirit of kpi-board.jpg:
- Progress bars: weight journey progress (percent, with "111.5 → 101 → 80 kg" style detail) and alcohol units against the weekly limit.
- Figures with delta badges against last week: alcohol units, drinks kcal with the kg equivalent ("1,760 kcal · 0.23 kg"), weight change, logged days.
- An "Edit goals" link opening the goals panel.

## Part D — Area pages
- Sidebar area rows become links to /areas/:area, active on their page.
- Body page: header with the latest weight and its change; the weight chart with period switch (30D, 90D, 1Y, All), the corridor band, the target line and the journey start point; beside or below it, a short status: inside the corridor, ahead of it (losing faster than the fast curve) or behind it (slower than the slow curve), and the weekly pace needed to reach the target on time.
- Drinks page: weekly alcohol units as bars for the last 12 weeks with the weekly limit line; weekly drinks kcal as bars with the kg equivalent; daily water and coffee for the last 30 days.
- Sleep, Activity and Heart pages: the page header and the hatched surface with "Garmin data comes later".
- Social page: the list of evenings out of the last 90 days (date, description, times), newest first.

## Part E — Goals panel
A SidePanel reusing the entry panel's patterns (autosave, field errors, keyboard): weekly alcohol limit, weekly running distance, weight plan (start date, start weight, target weight, target date), weekly weight change target. Reachable from the recap, the Body page and the sidebar entry "Settings" (which opens it until a settings page exists).

## Part F — Formatting
Kilocalories with a thousands separator ("1,760 kcal"); percentages without trailing zeros ("27 %", "26.9 %" when below 100 and not whole, one decimal at most); kilograms per week ("−0.41 kg/week"). In the style layer, with tests.

## ADR to record verbatim
docs/decisions/ADR-0011-charts-and-weight-plan.md:
--- BEGIN ADR-0011 ---
# ADR-0011 — Charts and weight plan

Status: Accepted

## Context
LifeOS must show progress over time with the visual standard of its inspiration images. The project lead follows his weight inside a corridor between a fast and a slow trajectory, and wants energy from drinks expressed in body weight.

## Decision
Charts are React SVG components in the web ui layer, using d3-scale, d3-shape and d3-time for computation only, and styled exclusively through design tokens. No charting library is used. The weight plan is defined by a start date and weight and a target date and weight; the corridor is bounded by two normalized exponential curves with k = 3, computed in the API domain. The weight journey starts at the earliest logged weight. Drink energy uses default kilocalories per 100 ml per drink type and 7700 kcal per kilogram; it is derived, not stored.

## Consequences
Charts match the design system exactly and cost more to build than a library. Changing a default energy value changes past energy totals, until per-serving energy is stored with a usual drink. The corridor is a visual guide, not a medical recommendation.
--- END ADR-0011 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] Corridor curves tested: both start at S and end at T, the fast curve is below the slow one strictly inside the plan, values at x = 0.25, 0.5 and 0.75 reported.
- [ ] Journey progress tested, including 111.5 → 103 → 80 giving 26.98 %.
- [ ] Drinks energy tested, including 1760 kcal giving 0.2286 kg.
- [ ] Every new route exercised live against the test database; requests and responses reported.
- [ ] Screenshots stored next to the report: Today with the recap (1440×900, sample data over at least 8 weeks), Body page with the corridor (1440×900, 1Y), Drinks page (1440×900), Social page, goals panel, and Today and Body at 390×844; plus one close-up of the weight chart at device scale factor 2.
- [ ] Style guide updated with every chart component and state; the style-literal guard passes.
- [ ] ADR-0011 matches its text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Garmin data, nicotine, the evolution score, English learning, drink brands, calendar view, dark theme, deployment.

## Final instruction
Save this specification verbatim as docs/specs/0007-weekly-recap-and-charts.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0007-weekly-recap-and-charts.md (Report 0007 — Weekly recap, weight corridor and area pages: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

---

## Plan approval, received verbatim

Plan approved with the following answers and changes.

Change — corridor steepness. Use k = 1.5 instead of k = 3: with k = 3 the corridor is about 20 kg wide at mid-plan, too wide to guide. Apply it everywhere: CORRIDOR_STEEPNESS = 1.5, the corridor tests (report the new values at x = 0.25, 0.5 and 0.75 for 111.5 → 80 and for 101 → 80), and ADR-0011, recorded with exactly one substitution: "k = 3" becomes "k = 1.5". The spec is saved verbatim as received, with this approval appended.

1. Accepted: journey and status are carried in GET /api/weight-plan.
2. Add a "Today" row at the top of the sidebar, above "Areas", with a neutral Linear home icon, active on "/". The brand also links to "/".
3. Answered by the change above.
4. Week comparisons are like for like: while a week is in progress, compare Monday to the selected day with Monday to the same weekday of the previous week. A complete week is compared with the complete previous week. Show the compared span in the recap ("Mon–Thu vs last week"). Record it under Deviations.
5. Yes, use the true minus sign everywhere, including the existing weight change format.
6. No extension: 30D, 90D and 1Y end at today; "All" shows the whole plan up to the target date.
7. Yes, one decimal, 0.0 to 300.0 km.
8. Yes, from today to the target date, using the latest weight.

Proceed phase by phase, updating docs/reports/0007-progress.md as the last action of each phase, then verify, write the report, and print it in full.
