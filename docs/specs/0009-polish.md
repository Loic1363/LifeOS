# Task 0009 — Polish: layout, charts, projection, typeface and error pages

## Mode
Plan first. Read the files listed in Context, run the app with the demo data, then present and stop:
1. Your choices as a numbered list, one decision per item: layout system and breakpoints, chart changes, projection model and API shape, status card, drinks statistics and API shape, Today fixes, typography change, error pages, number hygiene, phases, tests, screenshots.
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
Report 0008 is accepted. The development database holds the demo data; never modify it during this task (use the test database for live checks, seeded with the demo generator if needed). Read first: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/, specs and reports 0005, 0007 and 0008, docs/ideas.md, and the inspiration images.

The project lead reviewed the app on a 1920×1080 screen with the demo data. This task fixes what he found and what the architect found. Beauty remains the first priority.

## Allowed dependencies
@fontsource/onest in apps/web, current stable, pinned exactly. Remove @fontsource/plus-jakarta-sans. Nothing else.

## Part A — Layout uses the available width
- Today, area pages and the style guide currently stop at a fixed content width and leave a large empty area on wide screens. Content now fills the width between the sidebar and the right edge, with consistent gutters, up to a maximum of 1760 px (centered beyond).
- Grids adapt their column count to the width instead of stretching a fixed count: KPI cards, recap figures and day cards gain columns on wide screens and keep a minimum readable card width.
- The page header aligns with the content edges: "Log day" sits at the right edge of the content.
- Body page: the weight chart takes about two thirds of the width and the status card one third, side by side from 1280 px, stacked below.
- Drinks page: charts in a main column of about two thirds, a statistics column of one third (Part D), side by side from 1280 px, stacked below.
- Sizes, breakpoints and gutters are tokens.

## Part B — Chart readability
- On 30D and 90D, the cursor (pointer and keyboard) moves day by day over every calendar day in the range, not only over measured points. Days with a measurement show a small point marker on the line; the tooltip of a day without one reads "No weigh-in". 1Y and All keep moving between measured points.
- The corridor's middle line is no longer drawn; the projection of Part C replaces it.
- Bar charts keep moving per bar.

## Part C — Dynamic projection (API and Body page)
- Domain: the weight trend is a least-squares linear regression on the logged weights of the last 28 days ending at the latest weight. It requires at least 4 weights spanning at least 14 days; otherwise it is absent.
- From the trend: slope in kg per week, the projected date when the target weight is reached (absent when the slope does not go towards the target), and weekly projection points from the latest weight date until the projected date or 52 weeks, whichever comes first.
- Plan position from the projection: "ahead" when the projected date is more than 14 days before the target date, "on track" within 14 days, "behind" when later or absent while a plan exists, and "no trend" when the trend is absent.
- GET /api/weight-plan gains a trend object with these values. Contracts restate the window, minimum points, minimum span and tolerance under the agreement test.
- Body chart: the projection is drawn from the latest point as a dashed dark line, distinct from the target line and the corridor band; visible in 1Y and All.
- Status card redesign: the position as a short headline ("Ahead of plan", "On track", "Behind plan", "Not enough data"), then four short rows: current pace (kg/week over the last 4 weeks), needed pace, projected arrival at the target with the difference from the target date ("Jun 2027 · 5 months early"), and kilograms remaining. One extra row "Corridor today 96.8–106.3 kg" only when the plan started before today. No sentence longer than one line at 1440 px.

## Part D — Drinks page centred on alcohol
- The alcohol units chart comes first and is the tallest; the drinks energy chart shows the kg equivalent in its tooltip.
- A statistics column with cards: days since the last alcoholic drink; alcohol-free days this month (logged days with no alcohol; unlogged days do not count); alcohol units this month with the change from the previous month; kilocalories from alcoholic drinks this month with their kg equivalent; kilocalories from beer since 1 January with their kg equivalent, phrased as what water instead of beer would have saved.
- A new route returns these statistics for a given day (propose its path and shape in the plan); computed in the API domain.

## Part E — Today fixes
- The weight change figure of the recap shows the week's change itself, coloured by the goal direction, with "−1.4 kg last week" as comparison text. No badge that subtracts two changes.
- A day without mood and energy shows "Not logged" in the Mood · Energy KPI instead of two dashes.
- Review every recap and KPI badge for the same kind of confusion and report what you changed.

## Part F — Typography
- Onest replaces Plus Jakarta Sans for all text, with the same weights; IBM Plex Mono stays for section labels.
- Report whether Onest supports tabular figures; if not, propose how numbers stay aligned.
- Secondary and muted text colours are made slightly darker for contrast; report old and new values and the contrast ratios. The contrast tests still pass.
- Update the style guide and the type scale.

## Part G — Error pages
- A not-found page for unknown routes, an error page for unexpected errors (with "Reload"; technical details folded and shown only in development), and an "API unreachable" state ("LifeOS can't reach its server" with "Retry") when the API does not answer.
- Sober, inside the app shell with the sidebar, centered in the content area, with a small two-tone ghost glyph in the style of the area glyphs (Solar if it has one; list the icon chosen), neutral with a subtle accent.
- Wired to the router as its error boundary; shown in the style guide.

## Part H — Number hygiene and demo data
- Weight-derived values in API responses (changes, differences, corridor values, trend, pace) are rounded to 3 decimals; alcohol units, grams and kilocalories are rounded to 6 decimals to remove floating-point noise. Tested.
- The demo generator no longer holds the weight flat over the last days: the final days approach 101 kg with natural noise and the last day stays exactly 101 kg. Tests updated.

## Part I — Ideas backlog
Append to docs/ideas.md, under "Confirmed modules (planned)", these sections verbatim:

### Milestones and records
- Running milestones from Garmin activities: first 5 km, 10 km, half marathon (21.1 km) and marathon (42.2 km), each with its date.
- Personal records: fastest 5 km and 10 km, longest run, biggest week.
- Weight milestones: first time under 100 kg, then every 5 kg.
- Streak milestones: 30 days logged in a row, first alcohol-free week, weekly alcohol limit kept four weeks in a row.
- A milestones page and a congratulation card on Today when one is unlocked.

### Nicotine
- Track a gradual nicotine reduction: the strength used over time, following a step-down plan; the model is to be specified.

### Evolution score
- A score of current habits over a rolling 30 days, comparable over time, split into pillars (health, learning, social) and combined into a global score.
- Transparent rules chosen by the user, each criterion capped.
- Learning blocks planned in a calendar and checked as done feed the score.

### Files
- A file browser built into LifeOS for the SSD shared by the Raspberry Pi on the local network. Requires authentication first (to be decided in an ADR).

### Panels
- Review the density of the daily entry panel and the goals panel.

## ADRs to record verbatim
In docs/decisions/ADR-0007-design-system.md, replace the status line with exactly: "Status: Accepted. The icon family is superseded by ADR-0008; the text typeface is superseded by ADR-0012." Change nothing else.

docs/decisions/ADR-0012-typeface.md:
--- BEGIN ADR-0012 ---
# ADR-0012 — Text typeface

Status: Accepted

## Context
After using the app, the project lead found Plus Jakarta Sans, at small sizes in grey, too close to the look of many generated interfaces. A comparison of ten typefaces rendered in a browser at the real sizes of LifeOS was reviewed.

## Decision
Onest replaces Plus Jakarta Sans for all text, self-hosted with the same weights. IBM Plex Mono remains the typeface of small section labels. Secondary and muted text colours are slightly darker, and still meet WCAG AA contrast.

## Consequences
Only the style layer changes. Every screenshot and the style guide reflect the new typeface.
--- END ADR-0012 ---

docs/decisions/ADR-0013-weight-trend.md:
--- BEGIN ADR-0013 ---
# ADR-0013 — Weight trend and projection

Status: Accepted

## Context
The weight corridor of ADR-0011 is a fixed plan. The project lead also wants a forecast that follows his real progress and reacts when his pace changes.

## Decision
The weight trend is a least-squares linear regression over the logged weights of the last 28 days, requiring at least 4 weights spanning at least 14 days. It gives the current pace, the projected date at which the target is reached and weekly projection points for at most 52 weeks. The plan position is ahead, on track or behind, with a tolerance of 14 days around the target date. The trend is computed in the API domain and drawn as a dashed line next to the corridor.

## Consequences
The forecast changes with every new weight and is only as reliable as the last four weeks. The corridor remains the plan; the projection shows where the current pace leads.
--- END ADR-0013 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] At 1920×1080 no page leaves an unused area beside its content; checked by measurement and screenshots.
- [ ] On 30D and 90D the cursor reaches every calendar day; tested.
- [ ] Trend tested: regression values on known inputs, minimum points and span, slope away from the target, the four positions and the 14-day tolerance.
- [ ] Drinks statistics tested, including unlogged days not counted as alcohol-free.
- [ ] No response of the API contains floating-point noise such as -0.4000000000000057; tested.
- [ ] Every new or changed route exercised live against the test database; requests and responses reported briefly.
- [ ] Screenshots stored next to the report, at 1920×1080: Today, Body (90D and All), Drinks, the not-found page, the API unreachable state; at 1440×900: Today and Body; at 390×844: Today, Body and Drinks; plus a close-up of the status card at device scale factor 2.
- [ ] Style guide updated; the style-literal guard passes.
- [ ] ADR-0007 status line, ADR-0012 and ADR-0013 match their text exactly; ideas.md gains the sections of Part I verbatim.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Garmin data, the entry and goals panel redesign, dark theme, milestones, nicotine, the evolution score, deployment.

## Final instruction
Save this specification verbatim as docs/specs/0009-polish.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0009-polish.md (Report 0009 — Polish: layout, charts, projection, typeface and error pages: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers and one addition.

1. Yes: in the Body chart, 1Y extends forward to the projected date, capped at 13 weeks after today. Without a projection it ends today.
2. Anchor the projection on the regression, not on the latest weight: draw the fitted trend line across its 28-day window (from the window start to the latest weight date), then continue it forward as the projection, as one dashed line. The projected date and the position use the fitted line. Record it under Deviations.
3. Yes: months are compared like for like (1–13 Oct against 1–13 Nov), clamped to the shorter month.
4. Yes: a light neutral grey body with near-black eyes.
5. Yes: /areas/<unknown> shows the not-found page.

Addition — the weight line turns red outside the corridor:
- Within the plan period (from planStartDate to targetWeightDate), the parts of the actual weight line above the slow curve or below the fast curve are drawn with the negative feedback colour (the existing negative delta text token, through a chart token); the parts inside the corridor keep the normal line colour. Before the plan start and without a plan, the line keeps the normal colour.
- The segments are split at the crossing points, interpolated, so the colour changes exactly where the line leaves or re-enters the band.
- The tooltip of a measured day outside the corridor adds "Above corridor" or "Below corridor".
- Tested: the segment split at crossings, a line entirely inside, entirely above, and crossing twice; days before the plan start.
- Shown in the style guide's Charts section and visible in the Body All screenshot. If the demo data never leaves the corridor, use a test-database dataset that does for one extra screenshot.

Proceed phase by phase, updating docs/reports/0009-progress.md as the last action of each phase, then verify, write the report, and print it in full.
