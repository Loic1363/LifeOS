# Task 0006 — Ideas backlog: life modules

## Mode
Direct implementation. Documentation only.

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
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number), updated at the end of each phase: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

## Context
Read docs/ideas.md. LifeOS is meant to track every area of the project lead's progress, not only health. These ideas are confirmed for later implementation; nothing here is built now. Keep the existing entries and their wording unchanged.

## Part A — Update docs/ideas.md
Add the existing proposals from Report 0004 that were not taken into Task 0005, each as one line under a section "Technical":
- One runtime home for the drink catalogue and bounds shared by the API domain and the web app (requires an ADR).
- Expose createdAt and updatedAt in day responses.
- Optimistic concurrency on PUT /api/days/:date.
- A range route for weekly progress (year view).
- Measure GET /api/days payload size on the Raspberry Pi.
- An index on day_log(weight_kg) if timings require it.

Then append exactly the following sections, verbatim:

## Confirmed modules (planned)

### English learning
- Track English level over time: a reference level reached in the past as the high point, and the current level, to be assessed.
- Weekly and monthly goals, such as "watch N episodes in English".
- Series progress: series, season and episode watched, with the date.
- Vocabulary: words and expressions with their translation, linked to the series and episode where they were found, with a total count and growth over time.
- Import an existing plain-text vocabulary list.
- Purpose: make watching series in English more motivating by making progress visible.

### Daily balance
- Relate sleep, alcohol, water, running and other daily values.
- First step: correlations measured on real data (for example sleep score after evenings above a given number of alcohol units).
- Later: an optional daily score whose weights are chosen by the user, never a hidden formula.

### Drinks and energy
- A usual drink with its volume, ABV and kilocalories per serving, used as the default for servings of that kind.
- Kilocalories from alcoholic drinks per day, week and month, and the equivalent body weight (about 7700 kcal per kilogram), shown as what replacing them with water would have saved.

### Routines
- Recurring habits to define and track. Details to be specified.

## Acceptance criteria
- [ ] docs/ideas.md keeps every existing entry unchanged, gains the "Technical" section and the "Confirmed modules (planned)" section verbatim.
- [ ] No other file changed except the spec and report of this task.
- [ ] No Git command, no file mentioning the tools used to produce the code.

## Out of scope
Any code change.

## Final instruction
Save this specification verbatim as docs/specs/0006-ideas-life-modules.md and your report as docs/reports/0006-ideas-life-modules.md (Report 0006 — Ideas backlog: life modules: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.
