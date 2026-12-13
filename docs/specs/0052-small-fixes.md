Task 0052 — Small fixes: demo profile name, release note links, stale references

Mode: direct implementation. Small task.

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

Context
- The repository is now public at Loic1363/LifeOS. Reports 0047 and 0051 listed small leftovers.
- Data safety: never write to lifeos; every writing database command prints its target first; never open or print .env; never query port 4000.

Part A — Demo profile name
1. The preview demo data (Task 0042) and the db:seed demo data set the profile display name to a fictional "Alex". Do not change the migration that created the profile row, nor the profile of an existing installation.
2. Tests for both demo sets.

Part B — Release note links
1. The changelog reader used by the release workflow writes the report links of a release as absolute links to the report file at that tag on GitHub (https://github.com/<repository>/blob/v<version>/docs/reports/<file>), the repository taken from the workflow's environment, with a fallback to Loic1363/LifeOS when it is not set. CHANGELOG.md itself keeps its relative links.
2. Tests. Report what the notes of the next release will look like.

Part C — Stale references
1. Fix the three references listed in report 0047 that point to sections no longer in README.md (docs/architecture.md: the Files setup and the plans routes; ADR-0008: the icon credit, as a link to docs/credits.md; docs/ideas.md: mark the CI badge idea as done). The project lead approves this one-line change in ADR-0008.

Acceptance criteria
1. Both demo sets use "Alex"; existing installations unchanged.
2. Release notes link absolutely to the reports at the tag, with tests.
3. No stale reference left to removed README sections (search and report the count).
4. Build, lint, format:check, test and test:integration pass.

Out of scope
- The default profile name of new installations (later); any other change; any version change.

Save this spec verbatim in docs/specs/0052-small-fixes.md, write a short report in docs/reports/0052-small-fixes.md, and print it at the end.
