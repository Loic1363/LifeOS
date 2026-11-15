# Task 0014 — Evolution score v1

## Mode
Plan first, short. Read the files listed in Context, then present and stop: your choices as a numbered list (domain model, rules, API shape, history computation, hero card, phases, tests), then your questions as a separate numbered list. Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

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
Report 0013 is accepted. The hero card of Today was meant to show the evolution score of docs/design/target/today-layout.png; it was temporarily filled with the weight journey, which now repeats the weight shown below. This task builds the evolution score and puts it where the target puts it.

Read first: docs/architecture.md, docs/decisions/ (ADR-0011, ADR-0013, ADR-0015), docs/design/target/today-layout.png, specs and reports 0012 and 0013. Never modify the development database; use the test database with the demo data.

## Part A — Score rules (API domain)
The score measures current habits over the 30 days ending on a given date. Total out of 1000, as the sum of three pillars; every criterion is capped, never negative.
- Health, out of 400:
  - Sleep (100): average Garmin sleep score of the nights in the window, scaled 0–100 → 0–100 points.
  - Alcohol (100): 60 × (alcohol-free days / logged days) + 40 × (ISO weeks overlapping the window whose units stayed within the weekly limit / those weeks); without a limit, the 40 points follow the alcohol-free ratio too. No logged day: 0.
  - Running (100): 100 × min(1, running km in the window / (weekly running goal × 30 / 7)). Without a goal: 100 × min(1, km / 40).
  - Weight (100): from the plan headline of the latest weight in the window: On track 100, Faster than planned 80, Catching up 70, Slowing down 50, Behind plan 30, Not enough data or no plan 0.
- Learning, out of 300: no data source exists yet; its value is 0 and its state is "not tracked".
- Social, out of 300: 300 × min(1, evenings out in the window / 6).
All constants (weights, caps, window, 40 km, 6 evenings) live in one domain module, restated in contracts under the agreement test. Every criterion's points are returned, not only the totals.

## Part B — API
- GET /api/score?date= (default: the API default day): total, change over 30 days (score today minus score 30 days earlier), the three pillars with their points, maximum and state ("tracked" or "not tracked"), and each criterion with its points, maximum and the input values used.
- GET /api/score/history?from=&to=: one score per ISO week (computed at each week's Sunday, or at the end date for the current week), at most 104 weeks, computed on the fly from stored data. No new table.
Rounded to whole points in responses; full precision inside.

## Part C — Today hero card
Replace the weight journey content of the hero card by the evolution score, as in docs/design/target/today-layout.png:
- left: "Evolution score", the total as the large figure with "/ 1000", the 30-day change as a badge, and "last 30 days of habits";
- middle: the three pillars as labelled progress bars with their description and "points / maximum" (Health "Sleep, alcohol, running, weight"; Learning "English, reading, instrument practice"; Social "People seen, evenings"); the Learning bar shows "Not tracked yet" instead of a fill;
- right: the score history as the compact trend line over the last 26 weeks, with month ticks.
The hero shows the current state, whatever day is selected. The weight journey, running and alcohol bars remain in the week recap only. Hovering or focusing a pillar shows its criteria and their points.

## Part D — Small fixes from Report 0013
- "Under N kg" milestones are reached only strictly below N kg.
- When a past week is selected, the Weight and Streak footers name the week ("Week 45") instead of "this week".
- The Drinks energy bar uses the "over" tone when this week passes the same days of last week.

## ADR to record verbatim
docs/decisions/ADR-0016-evolution-score.md:
--- BEGIN ADR-0016 ---
# ADR-0016 — Evolution score

Status: Accepted

## Context
LifeOS tracks many areas of life. The project lead wants one number that rises as his habits improve and as he takes up new activities, comparable over time, with a visible breakdown.

## Decision
The evolution score measures habits over the 30 days ending on a date, out of 1000, as the sum of three pillars: Health (400: sleep, alcohol, running, weight plan), Learning (300) and Social (300). Every criterion is capped and never negative, and its points are shown. A pillar without a data source scores 0 and is shown as not tracked, so the total grows as new modules are added. The rules live in one domain module and are computed on demand from stored data; the history is computed per ISO week.

## Consequences
The score is transparent and reproducible from the data. Changing a rule changes past scores too. Learning and new criteria will be added by later specs.
--- END ADR-0016 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] Every criterion tested with its caps, empty data and boundaries; the total equals the sum of the pillars in every response.
- [ ] Live check against the test database with demo data: GET /api/score and /api/score/history reported briefly.
- [ ] Screenshots: Today at 1920×1080 and 390×844, and the hero card at device scale factor 2, next to docs/design/target/today-layout.png.
- [ ] The development database was not modified (row counts before and after).
- [ ] ADR-0016 matches its text exactly; style guide updated; the style-literal guard passes.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
A score page, editing the rules from the app, Learning data, milestones engine, alcohol display rework, visual redesign.

## Final instruction
Save this specification verbatim as docs/specs/0014-evolution-score.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0014-evolution-score.md (Report 0014 — Evolution score v1: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Yes to choice 6: whole ISO week units, cut at the score date; weeks without a logged day are left out of both counts.
2. Yes to choice 10: criteria rounded, pillars and total as sums of the rounded criteria.
3. One source now: the plan headline is computed only in the API domain (domain/weight/plan-headline.ts). GET /api/weight-plan returns it (code and tone), and the Body page reads it instead of computing it. Remove planHeadline and its table from the web app, move its tests to the API domain, and keep the Body page tests passing with the headline coming from the API. Add this to Phase 1 and Phase 4; record it under Deviations.
4. Yes: calendar dates for from and to.
5. Yes: "Target N kg" is reached at exactly N kg; only "Under N kg" is strict.
6. Yes: "−0.8 kg in Week 45" and "5 days logged in Week 45".

Proceed phase by phase, updating docs/reports/0014-progress.md as the last action of each phase, then verify, write the report, and print it in full.
