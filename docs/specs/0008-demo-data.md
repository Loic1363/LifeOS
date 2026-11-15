# Task 0008 — Demo data

## Mode
Direct implementation. Take the most conservative option on anything unspecified and report it.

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
Report 0007 is accepted. Its open questions are answered: the migration of the development database is handled by this task; database containers are left running at the end of a verification.

The project lead wants to see every screen filled with realistic data before using LifeOS for real, so he can spot visual bugs. The demo data is built around realistic weight milestones (a start weight about a year back, the current weight, a target one year ahead) and fills the rest with plausible fictional values. It must be removable in one command at no cost. Read docs/architecture.md, the ADRs, and specs and reports 0004, 0005 and 0007.

## Allowed dependencies
None.

## Part A — Scripts
- Root script db:migrate: applies pending migrations to the development database (prisma migrate deploy).
- Root script db:seed: applies pending migrations, then writes the demo data into the development database.
  - It refuses to run under NODE_ENV=production, and against a database whose name ends with _test.
  - If the database already holds any logged day or any goal, it asks the project lead to type the database name to confirm that everything will be replaced, as db:reset does; with no confirmation it changes nothing.
  - It writes through the application use cases (replace day, replace goals) so every value passes the domain rules. It never writes SQL directly.
  - It prints a short summary: days written, date range, first and last weight, goals.
- db:reset (existing) remains the way to remove everything.
- The scripts live with the existing db:reset script and follow its structure.

## Part B — Demo data generator
A pure, deterministic generator (seeded pseudo-random, fixed seed, no dependency) taking "today" as input, so each run produces the same data for the same day. Placed and tested like the rest of the API code; the script only passes it the clock's default entry date.
- Range: 2025-10-20 to today.
- Weight: 111.5 kg on 2025-10-20, exactly 101 kg today. A slow decline over most of the year, then a faster loss over the last five weeks (about 3.5 kg), reflecting the recent running. Daily noise of about ±0.4 kg. Weighed on about 5 days out of 7; always weighed on the first and last day.
- Drinks: water every logged day (4 to 10 glasses of 250 ml); coffee most days (1 to 4 cups); soda occasionally (330 ml or 250 ml); beer mostly on Friday and Saturday (2 to 5 servings of 500 ml, sometimes 330 ml), occasionally 1 or 2 on weekdays; wine and spirits occasionally. Alcohol trends down over the year, and is lowest over the last five weeks.
- Evenings out: about once a week, mostly Friday or Saturday, with a description from a list of at least 15 fictional ones (invented first names and places), a start between 19:00 and 22:00, and an end that falls after midnight about half the time.
- Mood and energy: on about 90 % of logged days. Energy is lower the day after an evening with more than 4 alcohol units; mood is slightly higher on days with an evening out.
- Memo: on about 10 % of days, from a list of at least 15 short fictional sentences.
- Gaps: about 5 % of days are not logged, never in the last 12 days, so the current streak is at least 12.
- Goals: weekly alcohol limit 14 units; weekly running distance 20.0 km; weight plan from 101 kg today to 80 kg one year later; weekly weight change target −0.4 kg.
- Every generated value respects the bounds of ADR-0009 and Task 0007.

## Part C — Documentation
README: a "Demo data" section with db:seed, what it writes, and that db:reset removes everything, after which the real starting weight and goals are entered in the app.

## Acceptance criteria
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] Generator tests: deterministic for the same "today"; first weight 111.5 kg on 2025-10-20; last weight 101 kg on today; no date after today; the last 12 days logged; every generated day and the goals accepted by the domain rules; the faster loss over the last five weeks; weekend beer above weekday beer on average.
- [ ] db:seed run against the development database: the migration of Task 0007 applied, the summary printed and reported, and GET /api/goals, /api/weight-plan, /api/streak and /api/weeks/<current week> answering 200 (reported briefly).
- [ ] db:seed refuses a _test database and production (tests or live checks reported).
- [ ] No screenshots required: this task has no UI change.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Any UI change, Garmin data, new routes.

## Final instruction
Save this specification verbatim as docs/specs/0008-demo-data.md and your report as docs/reports/0008-demo-data.md (Report 0008 — Demo data: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.
