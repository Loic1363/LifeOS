# Task 0004 — Daily log data model and API

## Mode
Plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list, one decision per item: Prisma schema (tables, columns, types, constraints, indexes), domain types and rules, application use cases, repository interfaces, API routes with request and response shapes, validation, error format, test database strategy, tests.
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

## Context
Report 0003 is accepted. Read first: docs/architecture.md, docs/decisions/, the last spec and report.

This task builds the data model and the API for the daily manual log. There is no screen in this task; the entry screen is the next task. Garmin data is out of scope: it gets its own model in a later task.

## Allowed dependencies
zod, in packages/contracts, for request and response schemas shared by the API and, later, the web app. Current stable version, pinned exactly. Nothing else.

## Part A — What a day holds
A day is identified by its calendar date (Europe/Brussels). Every field is optional: a day may be partly filled, and any past day can be created or corrected.
- Weight: kilograms with two decimals, between 20 and 300.
- Drinks: a list of servings. Each serving has a drink type, a size and a quantity (integer, 1 to 50).
  | Type | Measured as | Allowed sizes | Default size | Alcoholic | Default ABV |
  |---|---|---|---|---|---|
  | water | volume | 250 ml | 250 ml | no | — |
  | coffee | cups | — | — | no | — |
  | soda | volume | 330 ml, 250 ml | 330 ml | no | — |
  | beer | volume | 500 ml, 330 ml, 250 ml | 500 ml | yes | 5.0 % |
  | wine | volume | 125 ml | 125 ml | yes | 12.0 % |
  | spirits | volume | 40 ml | 40 ml | yes | 40.0 % |
  Alcoholic servings store their own ABV (0.5 to 70.0 %), taken from the default when not given, so changing a default never changes past days.
- Evening out: yes or no. When yes: a description (1 to 120 characters, required) and optional start and end times. An evening belongs to the day it starts. The end may fall on the next day; it must be after the start and at most 24 hours later.
- Mood and energy: two separate scores, integers 1 to 5.
- Memo: free text, at most 2000 characters.

## Part B — Computed values (domain, pure functions)
- Volume totals per drink type in millilitres, and cups for coffee.
- Alcohol units: one unit is 10 g of pure alcohol (Belgian standard drink). Grams = volume ml × ABV / 100 × 0.789. Units rounded to one decimal for display only; computations keep full precision.
- A day is "logged" when at least one field is set. The streak is the number of consecutive logged days ending today, or ending yesterday if today is not logged yet. Also return the longest streak.
- The default day for a new entry: before 05:00 local time it is the previous date, otherwise today.
- Weeks are ISO weeks (Monday to Sunday).

## Part C — Goals
- Weekly alcohol limit in units (optional).
- Final weight target in kg with an optional target date, and a weekly weight change target in kg per week (both optional).
- Weekly progress: alcohol units used versus the limit, and the weight change of the week (last weight of the week minus last weight before it) versus the weekly target.

## Part D — API
- GET /api/days/:date returns the day with its computed values; an empty day returns all fields empty, not 404.
- PUT /api/days/:date replaces the day entirely and returns it; idempotent.
- DELETE /api/days/:date clears the day.
- GET /api/days?from=&to= returns day summaries for a range of at most 366 days.
- GET /api/streak returns the current and the longest streak.
- GET /api/goals, PUT /api/goals.
- GET /api/weeks/:isoWeek returns the weekly progress (format 2026-W46).
- Invalid input returns 400 with a readable message per field. Dates in the future are refused.
- Request and response schemas live in packages/contracts and are the only definition of these shapes.

## Part E — Layers and persistence
- Domain holds the types, invariants and computations of Parts A to C, in plain TypeScript, with exhaustive unit tests.
- Application holds the use cases and the repository interfaces. Infrastructure implements them with Prisma. Interface holds the controllers and maps contracts to and from the domain.
- The schema changes through a first versioned Prisma migration.
- Integration tests run the repositories against a separate test database, never against development data. Propose how in the plan.

## ADR to record verbatim
docs/decisions/ADR-0009-daily-log-model.md:
--- BEGIN ADR-0009 ---
# ADR-0009 — Daily log model

Status: Accepted

## Context
The core of LifeOS is a quick daily manual log: weight, drinks, evening out, mood, energy and a memo, with goals and streaks. Days are often filled late or corrected afterwards, and alcohol must be counted consistently over time.

## Decision
A day is identified by its calendar date in Europe/Brussels and every field is optional. Drinks are stored as servings with a type, a size and a quantity; volumes are stored in millilitres. Alcoholic servings store their own ABV, so changing a default never rewrites history. Alcohol is counted in Belgian standard units of 10 g of pure alcohol. An evening out belongs to the day it starts and may end on the next day. Mood and energy are separate scores from 1 to 5. Weeks are ISO weeks. A new entry defaults to the previous day before 05:00. Request and response shapes are defined once with zod in packages/contracts.

## Consequences
Any day can be filled or corrected at any time. Computed values (totals, units, streaks, weekly progress) are derived, never stored. The display rule for volumes (centilitres under one litre, litres above) belongs to the web app. Garmin data is modeled separately.
--- END ADR-0009 ---

## Acceptance criteria
- [ ] Plan approved before implementation.
- [ ] The first migration applies cleanly on an empty database; the tables are visible in Adminer (reported).
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] Unit tests cover every rule of Parts A to C, including boundaries: 04:59 and 05:00, an evening ending after midnight, ABV defaults, unit rounding, streak with today logged and not logged, ISO week 53, week boundaries.
- [ ] Each route is exercised once against the running API with the database up; real requests and responses reported.
- [ ] Integration tests never touch the development database.
- [ ] ADR-0009 matches its text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Any screen or web change, Garmin data, authentication, deployment.

## Final instruction
Save this specification verbatim as docs/specs/0004-daily-log-model.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0004-daily-log-model.md (Report 0004 — Daily log data model and API: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Keep the guarded duplication: the domain stays dependency-free and is the authority; contracts restate the numbers; the agreement test fails on any drift.
2. Agreed: the discriminated union for the evening out.
3. DELETE /api/days/:date returns 204 No Content.
4. Responses carry alcohol units and grams at full precision. Rounding is a display concern and belongs to the web app (ADR-0009). Remove roundUnitsForDisplay from the API.
5. Agreed: a derived <dev database>_test on the same container, created and migrated automatically, with the guard you describe.
6. Bounds confirmed: weekly alcohol limit 0 to 200.0 units, target weight 20.00 to 300.00 kg, weekly weight change -5.00 to +5.00 kg per week. Cap the servings of one day at 100, as a defensive bound.
7. Both bounds required, from <= to. No defaults.
8. Confirmed: future day dates and range bounds refused; a week is refused only when it starts after today; the goals target date may be in the future.
9. Yes. In docs/architecture.md, replace "packages/contracts depends on nothing." with exactly "packages/contracts depends only on zod." Change nothing else in that file.
10. DaySummary also carries the evening details needed by a calendar: eveningDescription, eveningStart, eveningEnd (HH:MM) and eveningEndsNextDay, all null when there is no evening out. WeekProgressResponse also carries loggedDays (the number of logged days in the week). Everything else as planned.
11. Add GET /api/days/default now, returning { "date": "YYYY-MM-DD" } from defaultEntryDate and the clock. The entry screen needs it next.

Proceed with the implementation, then verify, write the report, and print it in full.
