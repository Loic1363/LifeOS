Task 0048 — Audit before making the repository public

Mode: read-only audit. Do not change, move or delete any file. The only output is the report.

Exception to Standing rule 1, approved by the project lead for this task only: you may run read-only git commands to inspect the history (git log, git show, git grep across revisions, git rev-list, git cat-file, git ls-files, git count-objects). No command that writes, rewrites, fetches, pushes, checks out, stashes or changes any ref or file.

Standing rules
1. Never run any git command, never create Git hooks, except the read-only commands allowed above.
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
- The project lead intends to make the GitHub repository public. Before that, everything that is tracked now or was ever committed must be checked for anything that should not be public.
- Never open or print .env or any untracked secret file; checking that they are ignored and were never committed is enough. When you find a secret, report its file, commit and kind, never its value (mask all but the first 4 characters).

Part A — Secrets, in the working tree and in every commit of every branch and tag
1. API keys, tokens, passwords, private keys, connection strings with credentials, cookies, session data (Garmin, YouTube, DeepL, GitHub, GHCR, database, updater secret).
2. Any .env, backup, export, dump, database file or Garmin data file ever committed.
3. .gitignore and .dockerignore: are .env files, backups, exports, files storage, local caches and preview data covered?

Part B — Personal data
1. Real personal data in any tracked file or image, now or in history: real weights, scores, sleep or health figures from the project lead's own database, real names of people, real addresses or places, employer name, phone numbers, email addresses, birth dates.
2. Screenshots: classify every image under docs/ as demo data, real data, or unknown, with the reason (for example captures taken from the Raspberry Pi or from lifeos instead of the preview).
3. Reports that list row counts or contents of the real lifeos database.
4. Network details: LAN addresses, host names, the Raspberry Pi's paths and usernames.
5. Commit metadata: the author and committer names and email addresses used across the history, and whether they are a personal address or a GitHub no-reply address.

Part C — Third-party content and licensing
1. Images or assets not made for this project (inspiration images, downloaded pictures, fonts, icons): list them with their likely origin and whether publishing them in a GPL-3.0 repository is allowed.
2. Vendored code or files under a license incompatible with GPL-3.0.

Part D — Project rules
1. Any mention of code-generation tools or assistants, in files, file names, commit messages or trailers, across the whole history.
2. Any instruction file addressed to development tools, now or in history.

Report
For each finding: severity (blocker, should fix, acceptable), where (path, and commit for history-only findings), what it is, and the recommended action. Distinguish clearly between findings that only need a new commit (the file is in the current tree) and findings that need the history to be rewritten (they exist only in past commits, or must disappear from them). End with a short go or no-go for making the repository public, and the list of actions in order.

Acceptance criteria
1. All four parts covered for the working tree and for the full history of every branch and tag.
2. No secret value printed anywhere.
3. Nothing in the repository changed except the spec and the report.

Out of scope
- Fixing anything, rewriting history, changing repository settings.

Save this spec verbatim in docs/specs/0048-public-audit.md, write the report in docs/reports/0048-public-audit.md, and print the full report at the end.
