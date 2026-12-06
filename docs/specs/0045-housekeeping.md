Task 0045 — Housekeeping: database target safety, English label, minor records

Mode: direct implementation. Small task: stay within the files the parts need, no cross-browser checks, no full Classic comparison.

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
- Report 0043: a Prisma migration meant for a scratch database reached the real development database "lifeos", because apps/api/prisma.config.ts reloads the root .env. Report 0044 observed that on Node 26.13.1 a DATABASE_URL already set wins over .env. The two observations disagree; the behaviour must become certain.
- Since Task 0044, the Learning criterion labelled "English episodes" also counts videos.
- In the Source records list, weak records such as "Gym sessions, best week 1" look odd.
- Data safety: never run a migration or any writing database command against "lifeos"; use lifeos_test or a scratch database. Never open or print .env. Never query port 4000.

Part A — Database target safety
1. Find how the 0043 incident happened (which command, which shell, how the variable was set) and explain it in the report.
2. Make it impossible for any Prisma command or script of the repository to replace a DATABASE_URL that is already set: the root .env only fills variables that are missing.
3. Every repository command that writes to a database (migrate deploy, migrate dev, db:migrate, db:seed, the preview commands) prints the target host and database name before doing anything.
4. Tests: an already set DATABASE_URL is kept whatever .env says; a missing one is taken from .env; the target line is printed.

Part B — English label
1. Wherever the "English episodes" criterion is labelled (Today hero in both styles, score breakdown, style guide samples), use "English, series and videos". If it does not fit on one line at 1920 or 390 px where it appears, use "English watching" everywhere instead, and report which.
2. The value and its computation are unchanged.

Part C — Minor records
1. In the Source records list only, hide "Gym sessions, best week" below 3 sessions and "Best running week" below 5 km. The thresholds live in one named place with tests. The next record takes the freed row.
2. Classic's records and the records API are unchanged.

Acceptance criteria
1. The 0043 scenario reproduced on a scratch database now keeps the given URL; tests as in Part A.4; lifeos untouched (migration level and row counts before and after).
2. The new label everywhere the criterion is labelled, on one line, with tests.
3. Weak records hidden in Source with tests; Classic unchanged.
4. One screenshot of the Source hero at 1920 and one at 390, Default Dark, on the preview demo data.
5. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any other change; any version change.

Save this spec verbatim in docs/specs/0045-housekeeping.md, write a short report in docs/reports/0045-housekeeping.md, and print it at the end.

Report 0045 accepted. One short correction on the same branch before release.

1. The style guide test "shows every token…": give it an explicit timeout of 15 s, or make it faster without changing what it checks. No other test changes. Run the full web suite three times and report the results.
2. The Learning ring popover at 390 px: keep it fully inside the viewport (shift or flip so the points are visible), in every style where it appears. Same fix for the other ring popovers if they share the component. Test, and one screenshot at 390 px, Default Dark, with the popover open.
3. Add to docs/ideas.md: a guard that refuses a writing database command when no database address was passed and .env would be used silently.

Rerun build (in your scratch copy if the preview is running), lint, format:check, test and test:integration, and append a short "Correction" section to docs/reports/0045-housekeeping.md with the results. Print only that section at the end.
