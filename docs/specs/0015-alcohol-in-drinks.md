# Task 0015 — Alcohol in drinks, clear periods and combined goals

## Mode
Plan first. Read the files listed in Context, then present and stop: your choices as a numbered list (goals model and migration, domain rules, API changes, score criterion, Today, Drinks page, entry and goals panels, wording, phases, tests, screenshots), then your questions as a separate numbered list. Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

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
Report 0014 is accepted. Its open questions are answered in Part F.

Read first: docs/architecture.md, docs/decisions/ (ADR-0009, ADR-0011, ADR-0016), specs and reports 0007, 0009, 0013 and 0014.

People think in drinks (a can, a bottle), not in standard units. On Today the alcohol figures are hard to read: units are abstract; "14 units left" in green reads like an allowance to spend, while the goal is to drink less; an alcohol-free week shows a neutral "0 units"; "Drinks energy" mixes soda with alcohol; and several cards do not say whether they cover the day or the week.

The development database holds his real data: the migration must preserve it. Never modify it otherwise; use the test database with demo data for live checks.

## Part A — Alcohol counted in drinks
- A drink is one alcoholic serving, whatever its size (a 50 cl beer, a 33 cl can, a glass of wine, a shot). Alcohol units stay computed in the domain, exactly as today, and remain the basis of energy and of the API's unit fields, but they are no longer the main figure anywhere in the interface.
- Main alcohol figures become drinks ("3 drinks", "1 drink") with the beer volume as detail where useful ("3 drinks · 1.5 L of beer"). Units appear only as a secondary detail on the Drinks page ("≈ 8.6 standard units").

## Part B — Combined goals
Goals replace the weekly alcohol limit in units by:
- a weekly drink limit (integer, 0 to 50, default 7);
- a weekly alcohol-free days target (integer, 0 to 7, default 5).
"Fewer drinks than the same days of last week" is an automatic indicator, not a setting.
The migration converts an existing units limit to drinks (units divided by 2, rounded) and sets the alcohol-free target to 5 when a limit existed; propose the exact SQL in the plan. The goals panel shows the two new fields.

## Part C — Framing
- Nothing alcohol-related reads as an allowance: no "X left" in a positive tone. Below the limit is shown neutrally ("3 of 7 max"); above it is negative ("2 over your max").
- Good news is explicit and positive: "Alcohol-free so far this week", "Alcohol-free week" (complete week), "2nd alcohol-free week in a row", "Fewer drinks than last week", alcohol-free days target reached ("5 alcohol-free days ✓" style, without emoji: use the existing positive badge).
- Every alcohol and drinks figure on Today names its period: day cards are the selected day; KPIs and the recap say "this week" or "in Week 45"; the Drinks page charts say their range.

## Part D — Energy split
- Day totals and weekly progress keep alcoholicKcal and add sugaryKcal (soda) explicitly; water and coffee stay 0.
- Today: the recap bar becomes "Alcohol energy" (alcoholic kcal of the week, with the kg equivalent); soda appears as its own line on the Drinks page ("Sugary drinks").
- "Water instead of beer this year" stays, beer only.

## Part E — Screens
- Today: the "Alcohol this week" KPI shows drinks, compared with the same days of last week (fewer is positive), with a footer for alcohol-free days ("4 of 5 alcohol-free days"); the recap bars follow Part C; the Drinks day card shows the day's drinks first ("2 beers · 66 cl"), then water, coffee and soda.
- Drinks page: drinks per week (12 weeks) with the max as limit line; alcohol-free days per week (12 weeks) with the target as limit line; alcohol energy per week; a "Sugary drinks" figure; the statistics column keeps its cards in drinks.
- Entry panel: the alcohol line reads "Today 3 drinks · 645 kcal" and "This week 3 of 7 max".
- Goals panel: the two new fields replace the units limit.

## Part F — Score and small fixes
- Score, alcohol criterion (100): 50 × min(1, alcohol-free days per week averaged over the window's weeks / target), plus 30 × weeks within the drink limit / weeks, plus 20 × weeks with fewer or equal drinks than the previous week / weeks. Weeks without a logged day are left out, as now. Constants in the score rules module and contracts.
- A logged day without any alcoholic drink counts as alcohol-free (unchanged).
- At exactly a threshold, the milestone reads "At 100 kg" instead of "0 kg to go".
- The Learning row of the score hero has the same height as the others: "Not tracked yet" takes the place of the value.
- The start-up Garmin sync is skipped when the last successful sync finished less than 30 minutes ago (scheduled syncs keep their interval). Tested.

## ADR to record verbatim
docs/decisions/ADR-0017-alcohol-goals.md:
--- BEGIN ADR-0017 ---
# ADR-0017 — Alcohol counted in drinks with combined goals

Status: Accepted

## Context
Standard alcohol units are precise but abstract for people, who think in drinks, and a remaining allowance reads as encouragement to drink. Several goals are wanted at once: a weekly maximum, alcohol-free days, and drinking less than the week before.

## Decision
The interface counts alcohol in drinks, one per alcoholic serving, with the beer volume as detail; standard units remain computed in the domain for energy and as a secondary detail. Goals hold a weekly drink limit and a weekly alcohol-free days target; drinking less than the same days of the previous week is an automatic indicator. Below the limit is shown neutrally and good news is stated explicitly. Energy from alcohol and from sugary drinks is reported separately. The evolution score's alcohol criterion combines alcohol-free days, weeks within the limit and weeks with fewer drinks.

## Consequences
The existing units limit is converted to drinks by the migration. Past scores change with the new criterion, as ADR-0016 allows.
--- END ADR-0017 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] The migration applies to a copy of the development database's goals without loss (tested on the test database with the same goals row), and to the development database itself through npm run db:migrate only after the report, by the project lead.
- [ ] No positive "left" wording for alcohol anywhere (search reported); every alcohol figure on Today names its period.
- [ ] Score alcohol criterion tested with its caps and boundaries; total still equals the sum of the pillars.
- [ ] Screenshots with demo data: Today at 1920×1080 (a week with drinks and an alcohol-free week), the Drinks page, the entry panel and the goals panel; Today at 390×844.
- [ ] The development database was not modified (row counts before and after); stop if the project lead's API in watch mode would apply anything.
- [ ] ADR-0017 matches its text exactly; style guide updated; the style-literal guard passes.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Milestones engine, visual redesign, nicotine, drink brands and per-brand calories.

## Final instruction
Save this specification verbatim as docs/specs/0015-alcohol-in-drinks.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0015-alcohol-in-drinks.md (Report 0015 — Alcohol in drinks, clear periods and combined goals: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. The project lead has stopped npm run dev:api; it stays stopped until after the report. The row-count criterion applies.
2. Yes: both goals stay nullable, with 7 and 5 as suggested values and as the values the score uses when unset.
3. Yes: alcohol-free days × 7 / days elapsed, pooled over the counted weeks.
4. Yes: the week in progress is compared with the same days of the previous week; a week whose previous week has no logged day is left out of the 20-point ratio, 0 points when none is comparable.
5. Yes: on a past day of the current week, every Today and entry-panel alcohol figure covers Monday to that day.
6. Name the week everywhere on a past week, for consistency: "Running in Week 45" and the section label "Week 45" as well. Record it under Deviations.
7. Yes: complete weeks only; the week in progress reads "Alcohol-free so far this week".

Proceed phase by phase, updating docs/reports/0015-progress.md as the last action of each phase, then verify, write the report, and print it in full.
