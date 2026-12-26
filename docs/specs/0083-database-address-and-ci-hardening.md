Task 0083 — Database address errors and CI hardening

Mode: direct implementation. Read the context, then work through Parts A to D without stopping. Stop only if architecture is affected or if a fact below does not match the code.

Standing rules
1. Never run any git command or the gh command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
13. Verification budget: while working, run only the tests of the modules you touch; run the full suites once at the end. Screenshots at 1920 and 390 px in the default theme, plus one in dark, unless the spec asks for more. No other browser and no parallel agents unless the spec asks for them.
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- Report 0082 accepted and released (0.23.0).
- The project lead ran a static analysis of main (commit aebdf681) with SonarQube Cloud, an external service that reads the code and lists possible security, reliability and maintainability problems. It reported 135 alerts, rated Security E and Reliability E. A rating follows the single worst alert, so it does not measure the overall state of the code.
- 123 of these alerts were checked against the code. Most are false alarms or have no effect on the application. This task fixes the few points worth fixing. The goal is not a better rating.
- Confirmed defect: databaseNameOf in apps/api/test/integration/test-database-url.ts puts the whole DATABASE_URL, password included, in its error message when the address names no database. The reset-database, reset-files-password and seed-database scripts reach this function.
- Second path: new URL(databaseUrl) throws a TypeError whose "input" property holds the whole address. Node prints that property when the error is not caught.
- Read: docs/architecture.md, docs/operations/releases.md, .github/workflows/ci.yml, infra/Dockerfile, apps/api/src/infrastructure/database/utc-session.ts, apps/api/test/integration/test-database-url.ts, and in apps/api/scripts: database-target.ts, reset-database.ts, reset-files-password.ts, seed-database.ts, operations/database-names.ts, operations/postgres-client.ts, with their specs.
- Data safety: never write to lifeos; never open or print .env; never query port 4000. Never run db:reset, db:seed, db:backup, db:restore, files:reset-password, data:export or any script that resets, seeds, saves or restores a database. Check their logic through unit tests with fictional addresses only.

Part A — Database address errors never show the address
1. Export one function from apps/api/src/infrastructure/database/utc-session.ts that parses a database address. On an invalid address it throws a new Error with the fixed message "DATABASE_URL is not a valid database address". The error carries no cause, no input and no part of the address.
2. Keep this function in utc-session.ts. The tools image copies chosen source files one by one, and this file is already among them. Do not create a new source file for it and do not change infra/Dockerfile.
3. Use it wherever the API, the scripts or the integration test helpers parse DATABASE_URL: utc-session.ts, test-database-url.ts, database-target.ts, operations/database-names.ts and operations/postgres-client.ts. Search for any other place that parses this address, fix it the same way and list it in the report. preview-database.ts already handles invalid addresses: leave it alone unless you find a leak.
4. In test-database-url.ts, the missing name error becomes "DATABASE_URL does not name a database".
5. The scripts reset-database.ts and reset-files-password.ts run directly with Node, without the source import hook. Imports must keep working in that mode: use the .ts extension where the neighbouring imports do.
6. Valid addresses keep exactly the same behavior, including encoded characters, options and ports.
7. Tests, with a fictional password that is easy to search for:
   - an address without a database name, and an address with an invalid port, for each public function that parses an address;
   - neither the error message nor the error formatted by util.inspect contains the password or the address;
   - valid addresses still give the same results.

Part B — No fixed password in the CI
1. In .github/workflows/ci.yml, replace the fixed value ci-throwaway, in both POSTGRES_PASSWORD and DATABASE_URL, with the same value built from the GitHub context: ci-${{ github.run_id }}-${{ github.run_attempt }}.
2. This database only lives during the job, so no repository secret is needed. Create none.
3. Change nothing else in the service, the ports or the permissions.

Part C — No package scripts during the CI install
1. In .github/workflows/ci.yml, the install command becomes: npm ci --ignore-scripts --no-audit --no-fund
2. This also skips the postinstall script of the root package. The Build step already builds the contracts and generates the Prisma client, and infra/Dockerfile already installs this way. Check that the order of the CI steps still works.
3. Leave the root postinstall script in place: local installations rely on it.
4. Check it in a temporary copy outside the repository, without .env, node_modules or build outputs: run the new install command, then build, lint, format check and unit tests. Give the build a fictional DATABASE_URL. Delete only this temporary copy at the end. If a step cannot run locally, say so and do not work around it: the CI of the pull request is the final check.
5. Update docs/operations/releases.md if it describes the install step or the CI database password.
6. If a dependency needs its install script to work (for example Prisma engines or a native module), stop and report which one and why. Do not add a rebuild step or any other workaround.

Part D — Idea for later
1. Add one entry to docs/ideas.md, in the style of the file: on narrow screens, the navigation drawer of AppShell should take the keyboard focus when it opens, keep it inside while open and give it back when it closes, as SidePanel and BottomSheet do. State that this comes from reading the code and still has to be confirmed in a browser.
2. Do not change AppShell.

Acceptance criteria
- No error raised while parsing DATABASE_URL contains the address or the password, in its message or when inspected. Tests prove it.
- ci-throwaway no longer appears in the workflows, the code or the configuration. The copy of this spec and the report may name it.
- The CI installs with --ignore-scripts, and its two database settings use the same generated value.
- infra/Dockerfile, the Prisma migrations and the root postinstall script are unchanged.
- Build, lint, format check, unit tests and integration tests pass. Report the real counts, and state clearly anything that could not be run.

Out of scope
- Applied migrations, including the UPDATE without WHERE in 20261213120000_atlas_default_style: the table holds a single row and the update was intended.
- Sorts without a compare function, functions passed to reduce, the reported regular expressions and the accessibility alerts: checked, no change needed.
- Everything in docs/design/explorations.
- Any configuration file, badge or CI step for SonarQube.
- Any change of the interface. No screenshots are needed.
- Any release or version change.

Record this spec verbatim in docs/specs/0083-database-address-and-ci-hardening.md and the report in docs/reports/0083-database-address-and-ci-hardening.md with: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions. Keep it concise. Print the full report at the end.
