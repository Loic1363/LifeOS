Task 0051 — Prepare the recreation of the GitHub releases

Mode: direct implementation. Prepare files only; never run git, gh or any command that contacts GitHub.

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
13. Verification budget: while working, run only the tests of the modules you touch; run the full suites once at the end. Screenshots at 1920 and 390 px in the default theme, plus one in dark, unless the spec asks for more. No other browser and no parallel agents unless the spec asks for them.

Context
- The repository was moved to a new GitHub repository (Loic1363/LifeOS) with its history and its twelve tags v0.1.0 to v0.6.0, but GitHub releases are not part of git and were not carried over. The container images of every version still exist, so nothing must be rebuilt.
- Read: CHANGELOG.md, .github/workflows/release.yml (how a release was created: its title, notes and flags), tools/release (the changelog reader).

Part A
1. Check the triggers of release.yml and report whether creating a release (not pushing a tag) could start any workflow.
2. Outside the repository, in C:\Users\FlowUP\vscode_project\LifeOS\08. RELEASES, write one notes file per version (v0.1.0.md to v0.6.0.md) with exactly the notes the release workflow would have produced from CHANGELOG.md for that version, using the existing changelog reader if it can be run locally without network.
3. In the same folder, write create-releases.cmd: for each version from the oldest to the newest, gh release create <tag> --repo Loic1363/LifeOS --title "<same title format as the workflow>" --notes-file <its file> --verify-tag, with --latest only on v0.6.0 and --latest=false on the others, and the same pre-release flag the workflow would set. Stop at the first failure.
4. Write a short README.txt in that folder: prerequisites (GitHub CLI installed and signed in), how to run the script, how to check the result.

Acceptance criteria
1. Twelve notes files matching what the workflow would have produced; the script and its README; nothing written inside the repository except this spec and the report.
2. The report states the workflow triggers and whether running the script is safe.

Save this spec verbatim in docs/specs/0051-recreate-releases.md, write a short report in docs/reports/0051-recreate-releases.md, and print it at the end.
