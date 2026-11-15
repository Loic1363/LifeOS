# Task 0013 — Today page after the target layout

## Mode
Plan first. Read the files listed in Context and look at docs/design/target/today-layout.png closely, then present and stop:
1. Your choices as a numbered list, one decision per item: grid and breakpoints, each block and its data source, new or changed components, API additions if any, the partial-day rule, phases, tests, screenshots.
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
Report 0012 is accepted. Its open questions are answered: steps are compared with the daily average of the previous 7 days; the KPI row is reorganised by this task; "Your Garmin key expired on …" is the right wording.

The development database now holds the project lead's real data (real Garmin data, real goals, weights). Never modify it. Use the test database, seeded with the demo data, for live checks and screenshots.

Read first: docs/architecture.md, docs/design/visual-reference.md, docs/design/target/today-layout.png, docs/decisions/ (ADR-0011, ADR-0013, ADR-0014, ADR-0015), specs and reports 0007, 0009, 0011 and 0012.

The target image was approved as the layout of the Today page. Reproduce its structure, proportions, density and visual language as faithfully as possible. Some of its content does not exist yet (evolution score, milestones, English, nicotine): never show invented figures or "coming soon" placeholders; use the real substitutes below, placed exactly where the target puts the missing content.

## Part A — Layout, top to bottom, as in the target
1. Page header: unchanged.
2. Hero row: a wide card (about three quarters) and a narrow card (about one quarter).
   - Wide card, "Weight journey" (stands where the evolution score stands): left, the latest weight as the large figure with its change since the previous weigh-in; middle, three labelled progress bars in the style of the target's pillars: Weight journey (percent, "111.5 → 101.7 → 80 kg"), Running this week (km against the weekly goal), Alcohol this week (units against the weekly limit); right, a compact line chart of the weight since the journey start, with the target style (thin line, dashed marker on the latest point, a few month ticks).
   - Narrow card, "Next milestone" (as in the target): the next weight threshold below the latest weight, among 100 kg then every 5 kg (95, 90, 85, 80), with a progress bar, the kilograms left and the estimated date at the current trend pace ("about 3 weeks at your pace"), or no estimate without a trend. Under it, a "Records" list: longest run (distance and date), best sleep score of the last 30 nights (score and date), longest logging streak (days). Omit any record without data.
3. KPI row of six cards, in this order: Weight, Sleep score, Steps, Resting heart rate, Alcohol this week, Streak. Mood and energy leave the KPI row; they stay in the day cards.
4. "This week" label row with the compared span and "Edit goals", as now.
5. Week row, as in the target: a recap card (about two thirds) with four progress bars in two columns: Weight journey, Running this week, Alcohol this week, Drinks energy (kcal this week with the kg equivalent); and a chart card (about one third): running distance per ISO week over the last 12 weeks with the weekly goal as limit line, the current week dark.
6. "Day" label and the day cards, in one row on wide screens: Weight, Sleep, Activity or Run, Heart, Drinks, Social, Mood and energy.
The four-cell strip below the recap (Alcohol, Drinks energy, Weight change, Logged days) is removed; its information lives in the bars and KPIs.

## Part B — Partial-day comparisons
For the current day, values that accumulate during the day (steps, and any other cumulative Garmin value shown) are not compared with complete days: the badge is neutral and reads "so far today". Past days keep the normal comparison. Tested.

## Part C — Responsiveness
Follow the existing breakpoint tokens. Wide (1600 and up): as in the target. Between 1280 and 1600: the hero keeps two cards, the KPI row wraps into two rows of three. Below 1280: cards stack in a single column in the same order. At 390 px nothing overflows.

## Part D — Data
Prefer existing routes. If a value needs a new API computation (records, next threshold estimate), propose it in the plan, computed in the API domain, with tests.

## Part E — Style guide
Add the new hero card, the milestone card and the records list.

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] No invented value and no "coming soon" placeholder on the page.
- [ ] Partial-day rule tested.
- [ ] Screenshots stored next to the report, with demo data: Today at 1920×1080, 1440×900 and 390×844; plus today-vs-target.png placing docs/design/target/today-layout.png and the built page at 1920×1080 side by side, with the remaining differences listed in the report.
- [ ] The development database was not modified (row counts before and after reported).
- [ ] Style guide updated; the style-literal guard passes.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Evolution score, milestones engine, alcohol display rework, English, nicotine, other pages, dark theme.

## Final instruction
Save this specification verbatim as docs/specs/0013-today-layout.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0013-today-layout.md (Report 0013 — Today page after the target layout: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Yes: the hero and milestone cards always show the current state, whatever day is selected.
2. Yes: below 1280 only the two-card rows stack; KPI cards and day cards keep wrapping as you describe.
3. Yes: the Drinks energy bar is filled against the same days of last week, empty when last week had none, and its label says so ("vs same days last week").
4. Yes to both footers: Weight "−0.8 kg this week" and Streak "5 days logged this week".
5. Thresholds follow the goals: every 5 kg below 100 down to the target weight, then the target weight itself (for a target of 78 kg: 100, 95, 90, 85, 80, 78). Without a target, the fixed list 100 to 80. The milestone block is omitted once the target is reached. Test both cases.

Proceed phase by phase, updating docs/reports/0013-progress.md as the last action of each phase, then verify, write the report, and print it in full.
