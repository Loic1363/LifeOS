Task 0053 — Security updates of vulnerable dependencies

Mode: direct implementation, with a stop rule: if a fix needs a major version change of any package, stop and ask before changing it.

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
- The repository is public and GitHub's dependency alerts report known vulnerabilities in transitive npm packages, at least: cross-spawn 7.0.6 (critical), minimatch 11.0.5 (high) and minimatch 10.2.6 (moderate, two advisories).
- LifeOS runs on a private network only; still, every advisory must be assessed and fixed where a safe fix exists.
- Read: the root package.json and package-lock.json, the workspace package.json files, infra/Dockerfile and infra/images/copy-dependency-closure.mjs (what reaches the production images).
- Exception to rule 5 for this task: version changes of existing packages within their major version, and an "overrides" entry in the root package.json, are allowed. No new package.
- Never open or print .env; never query port 4000; never write to lifeos.

Part A — Inventory
1. Run npm audit (JSON output) and list every advisory: package, installed version, severity, advisory identifier, the dependency path from a direct dependency, and the first patched version.
2. For each, state whether the vulnerable package reaches a production image (api, web, tools, updater) according to the dependency closure the images copy, or only development tooling (build, lint, test).

Part B — Fixes
1. Prefer, in this order: updating the direct dependency that brings it, within its major version; then npm update of the transitive package within its range; then an "overrides" entry pinning the first patched version, only when the parent accepts it.
2. If the only fix needs a major change of a direct dependency, do not apply it: stop and report it with what it would involve.
3. After the fixes, npm audit again: report what remains and why.

Part C — Checks
1. npm ci from the updated lockfile, then build, lint, format:check, test and test:integration, once at the end.
2. Run the dependency closure script for each production image and confirm the patched versions are the ones copied.
3. Start the local preview once (on your own ports, as in earlier tasks) and confirm Today loads without console error.

Acceptance criteria
1. A table of every advisory with its path, production or tooling, fix applied or reason left.
2. npm audit shows no critical or high advisory left, or the report explains each one left.
3. All checks pass; the lockfile is consistent (npm ci succeeds).

Out of scope
- Major upgrades; any feature change; Dependabot configuration; any version change of LifeOS itself.

Save this spec verbatim in docs/specs/0053-security-updates.md, write the report in docs/reports/0053-security-updates.md, and print it at the end.
