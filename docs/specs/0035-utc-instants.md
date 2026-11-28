Task 0035 — Instants in UTC: the database session time zone and a one-time correction

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (the exact mechanism of the shift, every column concerned, the session fix, the correction and how it detects which installations need it, its safety, the ideas backlog, tests).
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
- Report 0034 and its follow-ups are accepted. Version 0.2.1 was installed on the Raspberry Pi from the interface. This task becomes version 0.2.2 and will also be installed from the interface.
- Report 0034, Finding 1: in the production stack PostgreSQL runs in Europe/Brussels. An instant sent by the API as 23:56:02 UTC is stored as 23:56:02+01, one hour early, and read back as 23:56:02 UTC. Round trips are exact, so nothing looks wrong today, but a value written by the database itself (now(), column defaults) reads one hour late, an instant inside the skipped hour of March comes back wrong, and rows written in summer time are presumably shifted by two hours (not observed). The development and test databases run in UTC and are not shifted.
- The next task (version 0.3.0) adds plans with many times of day stored in the calendar, so instants must be right before it.
- Read: docs/reports/0034-fresh-start.md (Finding 1), docs/architecture.md, ADR-0005, ADR-0032, ADR-0033, ADR-0034, the Prisma schema, migrations and client setup (adapter, connection), infra/compose.prod.yaml and compose.dev.yaml, the migrate-on-start script, the backup and restore scripts, the updater's install sequence, docs/operations/releases.md and raspberry-pi.md, docs/ideas.md.
- Processes and data: same rules as Tasks 0032 to 0034. The PC's lifeos database is a read-only archive: you may dump it read-only into a scratch database. Never query port 4000, never open or print .env.

Part A — Understand before changing
1. Establish the exact mechanism with experiments on scratch databases configured like the Pi (TZ and PostgreSQL time zone Europe/Brussels) and like development (UTC): how the client sends instants, which column types are involved (timestamptz, timestamp without time zone, date), and what each returns. Cover winter and summer instants, the skipped hour in March and the repeated hour in October, and values written by the database itself.
2. List every column of the schema with its type, who writes it (the API, a default, a trigger, a script, the backup and import tools), and whether it is affected. Calendar days stored as dates must stay exactly as they are.

Part B — Fix the session
1. Every database session of LifeOS (API, tools image scripts, migrations, backups, restores, imports) runs in UTC, whatever the server's TZ or PostgreSQL's own setting, so that instants are stored and read correctly on any installation.
2. Nothing in the display changes: times are still shown in the user's time zone as today.

Part C — Correct the instants already stored, once
1. A one-time correction shifts every affected value by the offset it was wrongly given (one hour in winter time, two in summer time, following the Europe/Brussels rules of each value's own date), only on installations where the shift happened. It must never run on a database that was always in UTC (development, tests, CI): describe in the plan how it decides, from facts it can check in the database, not from guesses.
2. It runs automatically and once, inside the normal update to 0.2.2: after the pre-update backup and before the API starts, recorded so it never runs twice, inside one transaction, with a log line giving the number of values changed per column. Any doubt about the state of a database stops the correction and the update rolls back as usual.
3. Restoring a backup taken before the correction must produce a correct database too: describe how a restore of an old backup is handled.
4. Describe in the plan how the correction interacts with the fresh start's undo and its pre-reset backups.

Part D — Ideas backlog
Add to docs/ideas.md, in its existing format:
1. Today page redesign: room for a plans card next to the existing cards (eight cards are too many in one row; consider two rows or a different arrangement).
2. Sleep: a bedtime plan, later.
3. Reminders and notifications for plans ("X pages left to read this week").
4. Plans as score targets: let the user's plans set the weekly targets of the score (needs an ADR).

Acceptance criteria
1. The report states the mechanism with the experiment results, and the column list with each column's fate.
2. On a database built like the Pi's, with rows written in winter and in summer time, the correction makes every instant exact; a second run changes nothing; a database that was always in UTC is left byte-for-byte unchanged.
3. After the fix, instants written by the API and by the database itself are exact on both kinds of installation, including the skipped and repeated hours.
4. On a local production stack, version 0.2.2 built from this code is installed from 0.2.1 through the interface on data shifted like the Pi's, the correction runs once, the drinks, the alcohol-free timer, the fresh start date and its undo deadline show the same local times as before, and a rollback to 0.2.1 restores the pre-update backup.
5. ideas.md has the four entries.
6. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any connection to the Pi, any change on it.
- The plans feature itself (next task).

Save this spec verbatim in docs/specs/0035-utc-instants.md, write the report in docs/reports/0035-utc-instants.md, and print the full report at the end.

Plan approved, with the answers below.

Answers
1. Imported values: a hybrid of A and C.
   - Garmin records (sleep, activities and every other Garmin table with a raw payload): rebuild every instant from the payload's own GMT or UTC fields, for every row, whatever its origin. Before writing, check that each rebuilt value differs from the stored one by exactly 0, 1 or 2 hours; any other difference stops the correction. Rows whose payload lacks the field fall back to rule A; report how many.
   - Every other affected column: rule A, "as read", exactly as you describe.
   - The cross-check on fresh_start rows stays.
2. The project lead will check the Pi; do not wait for it. If imported drink times still exist there, rule A applies to them and they keep their offset: accepted and to be stated in the report.
3. Yes: the correction also sets the LifeOS database's own default time zone to UTC (ALTER DATABASE … SET timezone) and ends the other open sessions of that database only, so that the old API reconnects in UTC. Never touch any other database or the server's settings. Keep the URL option and PGTZ as well. Record it in the correction row.
4. Yes: a zone that is neither UTC nor Europe/Brussels stops the update with the reason in the log, and the update rolls back as usual.

Everything else as planned, including the removal of the "Instants shifted…" entry from ideas.md. Proceed with the phases, updating the progress file after each one.

Report 0035 is accepted, including Deviation 1. Apply these follow-ups in the same task, so that they ship in version 0.2.2, add a "Follow-ups" section to docs/reports/0035-utc-instants.md, and print that section at the end. The standing rules apply.

Answers to the open questions
1. Fix Finding 1 now, in this version: from 0.2.2 on, the updater installed by this update performs every later update, starting with 0.3.0, which has migrations. The updater must judge a service that runs once (migrate) only after it has started it again during a rollback, and must never stop a rollback half-way on the state of a container from the failed attempt. A rollback ends with every service of the previous version running and healthy, or ends as "needs attention" with the reason.
2. The start-up guard: when the database cannot be reached, the API starts and reports the database as down, as before. It refuses to start only when it can read that instant_correction holds no decision.
3. Add to docs/ideas.md under "Technical": the import marker for a first installation from a PC export (your Proposal 3), and showing the decision row in System status (your Proposal 4).

Tests
A. Unit tests of the updater for the rollback after a failed migrate, with the state of the old migrate container present.
B. A live check on a local production stack: install 0.2.2 built from this code (with the fixed updater), then update from the interface to a locally tagged check version whose migration fails. LifeOS must come back on 0.2.2 by itself, reachable, with its backup restored, and the operation shown as failed and rolled back. Screenshots of the result and of System status.
C. The guard: the API started with the database stopped reports it as down; started on a database without a decision it refuses.

Run build, lint, format:check, test and test:integration, and give the real counts.
