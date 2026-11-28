Task 0034 — Fresh start: reset chosen statistics, complete the weight history, update screen fixes

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (the data inventory and the category of every table, the tracking start date and its effect on every score and milestone rule, the reset operation, the weight completion, the undo, the interface, the screen fixes, the release numbering text, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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

Context
- Report 0033 and its follow-ups are accepted. Version 0.2.0 runs on the Raspberry Pi with its updater: System status is all fine, both tokens are set. This task becomes version 0.2.1 and will be the first version installed from the interface.
- LifeOS now runs every day on the Pi with the project lead's real data. Before, he only used it while developing, so the recent days are incomplete. He wants a clean fresh start: reset the statistics he chooses, keep his library, his Garmin data and his weight history, and complete the missing weight days so the curve reaches today's weight.
- What is kept, always: every Garmin record (steps, sleep, heart rate, runs and everything synced); the learning library (series, episodes and viewings, books and pages, vocabulary words, senses and sightings); calendars and calendar events; gym routines and exercises; people named in outings; the weight plan and goals; the weight history; settings, profile, themes, Files password and Quick access.
- What can be reset, as categories chosen with checkboxes, all checked by default: drinks and alcohol (with drink times and alcohol-free periods); outings; gym sessions; the other daily entries (mood and any other manual daily field that is not weight); milestones (experience, levels, traits, achievements and badges, coins, missions, chest and rewards history). The plan must list every table of the schema with its category (kept, reset in category X, derived), so that nothing is forgotten; anything not listed here goes to the questions.
- Read: README.md, docs/architecture.md, every ADR (ADR-0014/0023/0025 on the score, ADR-0028/0029 on milestones and coins, ADR-0019 and ADR-0026 on drinks, ADR-0032/0033), the Prisma schema and migrations, the score and milestones domain, the weight plan and weight chart code, the demo data generator of Task 0008 (its realistic weight fluctuation), docs/reports/0033-in-app-updates.md with its follow-ups, the Settings pages, the updater's fixed actions and its restore rule, docs/operations/releases.md, docs/design/ and the style guide.
- Processes and data: same rules as Tasks 0032 and 0033. The PC's lifeos database is a read-only archive: never modify it; you may read it, read-only, to build a realistic test copy. Work on lifeos_test and on scratch databases. Never query port 4000, never open or print .env.

Part A — Tracking start date (ADR-0034)
1. A single date, stored once, from which LifeOS counts the statistics it computes: score, experience, levels, traits, achievements, coins, missions and streaks only consider days on or after it. Before any reset it is the date of the first data, so nothing changes for an installation that never reset.
2. Weekly-capped and 30-day rules treat the days before the start date like days before the first data today (the existing prorating of edge weeks applies).
3. Charts of reset categories start at the start date; Garmin and weight charts keep their whole history. Where a chart shows both, the start date is marked discreetly.

Part B — Reset operation
1. One use case, given the chosen categories and today's weight: take a backup of a new kind "pre-reset" (kept apart, the 5 most recent), then in one database transaction delete the data of the chosen categories, set the tracking start date to today, complete the weight history (Part C), and record the reset (time, categories, backup). Any failure leaves the data unchanged.
2. Milestones restart cleanly: level 1, the first stage of the character, no achievement, zero coins, new missions drawn from today, no reward pending. Nothing is granted retroactively for the kept Garmin history.
3. Only one reset or undo at a time; refused during an update.

Part C — Weight completion
1. The user enters today's weight (decimal, kilograms). Every missing day from the last recorded weight to today gets an estimated weight: a smooth path from the last recorded value to today's, with a small realistic day-to-day fluctuation reusing the approach of the demo generator of Task 0008, deterministic for the same input, and today's value exactly as entered.
2. Estimated weights are stored as estimated, never replace a real entry, and are shown as estimated: a lighter point on the charts and a short label in day details. A real entry typed later for that day replaces the estimate.
3. If no weight was ever recorded, nothing is completed and today's weight is the first entry.

Part D — Undo
1. For 7 days after a reset, Settings offers "Undo the reset", which restores the pre-reset backup through the updater, the only component allowed to restore, using its fixed restore action extended to the most recent pre-reset backup, chosen by the updater itself, never by a name sent in a request. Everything entered since the reset is lost by the undo, which the warning states with the date of the backup.
2. An undo also takes the usual backup of the current data first, as every restore does.
3. Describe in the plan exactly what this changes in the updater's allow-list and tests; this extends ADR-0033's fixed actions and must keep its guarantees.

Part E — Interface (follow the design system; no generic template look)
1. Settings gets a section "Fresh start" (in General, or a tab if the plan argues for it), clearly separated as a danger zone: what it does, the categories with checkboxes and one line each saying what is deleted and what is kept, today's weight, then a confirmation step that lists the chosen categories, says the backup is taken first and that the undo is possible for 7 days, asks to type RESET and the Files password.
2. After a reset: a short confirmation with the new start date; the Today page and the charts show the fresh state; the undo with its deadline appears in the same section.
3. System status shows the last reset and whether it can still be undone.
4. Screenshots, desktop and phone: the section, the confirmation, the result, the weight chart with estimated points, the undo warning; the new components in the style guide in both themes.

Part F — Screen fixes from version 0.2.0
1. Settings → Versions, the registry token date field is cut ("25 / 11 / 2(" is visible): it must show the full date on desktop and phone.
2. Release notes longer than 5 items are folded, with "Show all N" and "Show less".
3. The installed release card shows "Installed" once, not as a badge and again as text.
4. System status: the badge column is too wide, leaving a large gap before each title; tighten it so badges and titles read as one line, on desktop and phone.

Part G — Release numbering
In docs/operations/releases.md, add the numbering rule of the project before 1.0.0: three numbers only; the second number for a block of features (0.3.0 the themes system, 0.4.0 the next block); the third for an addition within a block or a fix (0.3.1, 0.3.2 for each new theme); 1.0.0 when LifeOS is complete for its user.

Part H — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0034 ---
ADR-0034 — Fresh start and tracking start date

Status
Accepted. Amends ADR-0014, ADR-0023, ADR-0025 and ADR-0028 on the days they count. Extends ADR-0033 with one fixed action.

Context
LifeOS was used only during development before it moved to the Raspberry Pi, so its first weeks hold incomplete days that weigh on the score and the milestones. The user wants to start again from a chosen day, keeping his library, his Garmin data and his weight history.

Decision
LifeOS has a tracking start date. Score, experience, levels, traits, achievements, coins, missions and streaks count only the days on or after it. A fresh start, chosen in Settings, deletes the chosen categories of manual statistics, restarts the milestones, sets the start date to the day it runs, and completes the missing weight days up to today's weight with estimated values marked as such. It takes a backup first and can be undone for 7 days by restoring that backup through the updater, whose fixed actions gain the restore of the most recent pre-reset backup.

Consequences
The user can start again without losing what he keeps. Estimated weights stay distinguishable from real ones. Garmin and weight charts keep their whole history while scores start at the start date. An installation that never resets behaves as before.
--- END ADR-0034 ---

Acceptance criteria
1. The plan's table inventory classifies every table; tests prove that a reset of all categories leaves every kept table byte-for-byte unchanged (row counts and contents) on a realistic test copy.
2. After a reset, score and milestones start from the start date; an installation that never reset computes exactly as before (existing tests unchanged).
3. Weight completion fills every missing day, keeps real entries, ends exactly at the entered weight, fluctuates realistically, is deterministic, and marks estimates; a later real entry replaces an estimate.
4. A failure at any point of the reset leaves the data unchanged; a pre-reset backup exists before anything is deleted.
5. The undo restores the pre-reset state within 7 days, is refused after, is refused without the Files password, and the updater still refuses any backup name or database sent by a request.
6. The four screen fixes are visible in desktop and phone screenshots.
7. The interface follows the design system and appears in the style guide in both themes; the danger zone is clearly separated.
8. releases.md has the numbering rule; ADR-0034 is recorded verbatim.
9. On a local production stack, version 0.2.1 built from this code is installed from 0.2.0 through the interface, then the reset and the undo run from the interface.
10. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any connection to the Pi, any change on it.
- Themes, home upkeep tasks, Files desktop layout.

Save this spec verbatim in docs/specs/0034-fresh-start.md, write the report in docs/reports/0034-fresh-start.md, and print the full report at the end.

Plan approved, with the answers and corrections below.

Answers
1. Yes: the updater gains a second fixed action, the pre-reset backup, exactly as you describe. ADR-0034 is corrected below to say so; it is no longer a deviation.
2. Keep the 30-day window: after a reset the score starts near zero and builds up over 30 days, as on a new installation. During those 30 days, the score area shows one short line such as "Your score builds up over the 30 days after your fresh start (day N of 30)", styled with tokens.
3. Yes: a save only forgets the people that this day stopped naming; people named on no outing are kept. ADR-0034 below records it.
4. The alcohol-free timer counts from the moment of the reset when no drink was recorded since, labelled "since your fresh start". The first drink recorded after the reset takes over as usual.
5. Yes, the numbers were wrong: record the corrected ADR-0034 below instead of the one in the spec. If any number below still does not match the ADR titles in docs/decisions, stop and ask instead of recording it.
6. Yes: mark the start date on the Body weight chart with a discreet vertical marker labelled "Fresh start", in tokens, in both themes.
7. Yes: the reset is refused without an updater, with a clear message. Its use cases are fully tested with a fake updater, and the live check runs on the local production stack.
8. Yes: keep the pre-release sentence; the numbering rule applies to full releases.

Corrected ADR to record verbatim, replacing the one of Part H (headings as ADR-0019)

--- BEGIN ADR-0034 ---
ADR-0034 — Fresh start and tracking start date

Status
Accepted. Amends ADR-0016, ADR-0023, ADR-0024, ADR-0025 and ADR-0028 on the days they count and on the people they keep. Extends ADR-0033 with two fixed actions.

Context
LifeOS was used only during development before it moved to the Raspberry Pi, so its first weeks hold incomplete days that weigh on the score and the milestones. The user wants to start again from a chosen day, keeping his library, his Garmin data and his weight history.

Decision
LifeOS has a tracking start date. Score, experience, levels, traits, achievements, coins, missions and streaks count only the days on or after it. A fresh start, chosen in Settings, deletes the chosen categories of manual statistics, restarts the milestones, sets the start date to the day it runs, and completes the missing weight days up to today's weight with estimated values marked as such. People named in outings are kept even when no outing names them any more. The fresh start takes a backup first and can be undone for 7 days by restoring that backup. Both are done by the updater, whose fixed actions gain the pre-reset backup and the restore of the most recent pre-reset backup, chosen by the updater itself.

Consequences
The user can start again without losing what he keeps. Estimated weights stay distinguishable from real ones. Garmin and weight charts keep their whole history while scores start at the start date and build up over the following 30 days. An installation that never resets behaves as before.
--- END ADR-0034 ---

Proceed with the phases, updating the progress file after each one.
