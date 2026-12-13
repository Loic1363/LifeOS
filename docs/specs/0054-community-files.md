Task 0054 — Community files

Mode: direct implementation. Documentation and GitHub templates only.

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
- The repository is public and should meet GitHub's community standards. CODE_OF_CONDUCT.md (Contributor Covenant) has been added by the project lead; do not modify it.
- Contribution policy: issues (bugs, ideas) are welcome; pull requests are accepted only after the change was discussed and agreed in an issue. One maintainer, best-effort response, no guaranteed timeline.
- Security reports go through GitHub's private vulnerability reporting, which the project lead has enabled.
- LifeOS is designed for one home on a private network with no user accounts; exposing it to the internet is unsupported.
- Read: README.md, docs/README.md, docs/development.md, docs/architecture.md (first lines), .github/workflows/ (the checks a pull request must pass), package.json scripts.

Part A — SECURITY.md (root)
Supported versions (the latest release only), how to report privately (the repository's Security tab, "Report a vulnerability"; never a public issue), what to include, what to expect (acknowledgement and fix on a best-effort basis), and the scope: the supported deployment is a private network; issues that only exist when LifeOS is exposed to the internet are out of scope, with a pointer to the README warning.

Part B — CONTRIBUTING.md (root)
The contribution policy above; how to report a bug or propose an idea (the issue forms); for an agreed pull request: setup through docs/development.md, the checks to run (build, lint, format:check, test, test:integration), the architecture and style rules in short (layers, design tokens, tests for every public behavior, no comments in code), one change per pull request, and the GPL-3.0 licensing of contributions. Link the code of conduct and SECURITY.md.

Part C — Templates
1. .github/ISSUE_TEMPLATE/bug_report.yml and feature_request.yml as GitHub issue forms (version, what happened, expected, steps, screenshots optional; for ideas: the need, the proposal, alternatives).
2. .github/ISSUE_TEMPLATE/config.yml: blank issues disabled; a contact link to the private vulnerability reporting page for security problems.
3. .github/pull_request_template.md: linked issue, what changed, how it was checked (the five checks as a checklist), screenshots for interface changes.

Part D — ACCESSIBILITY.md (root)
A short, factual statement of what LifeOS supports today, checked in the code: keyboard use, focus visibility, reduced motion, contrast checks of the themes, phone layouts. Known limits if any. How to report an accessibility problem (an issue). No claim that is not verified in the code.

Part E — Links
Link SECURITY.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md and ACCESSIBILITY.md from docs/README.md (a "Community" group). Do not change README.md.

Acceptance criteria
1. The five files and the templates exist; the YAML forms are valid (parse them).
2. Every statement of ACCESSIBILITY.md is backed by code or tests, listed in the report.
3. format:check passes.

Out of scope
- README.md; repository settings; any application code.

Save this spec verbatim in docs/specs/0054-community-files.md, write a short report in docs/reports/0054-community-files.md, and print it at the end.
