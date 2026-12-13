Task 0050 — Rewrite the history into a clean copy, without publishing

Mode: direct implementation, in a separate folder only. Nothing is pushed. The working repository and GitHub are never modified.

Exception to Standing rule 1, approved by the project lead for this task only: you may run git commands, including history rewriting, exclusively inside the rewrite folder named below. In the working repository ("04. SRC") only read-only git commands are allowed (git log, git show, git rev-parse, git ls-files). Never run git push, git remote set-url to a real remote, or any command that contacts GitHub other than the initial clone.
Exception to Standing rule 5: you may install git-filter-repo for the current user only (pip install --user git-filter-repo, or its single script into the rewrite folder). Never install system-wide. If Python is not available, stop and report.

Standing rules
1. Never run any git command, never create Git hooks, except as allowed above.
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
- Reports 0048 and 0049 are accepted. The current tree of main (commit 3e919ca on GitHub) is clean. Past commits still contain: docs/design/inspiration/ (since 56165e4), docs/design/references/0040-today-hero-source.png (since c719e07), the original wording of every line reworded in Task 0049 and its correction (the originals are listed with file and line in docs/private/notes.md, an ignored file in the working repository), and a personal email address as author and committer of the non-merge commits.
- The rewritten history will later be pushed by the project lead to a new GitHub repository. This task only prepares and verifies it.
- Rewrite folder: C:\Users\FlowUP\vscode_project\LifeOS\05. REWRITE (create it; it is outside the working repository). Any file holding private text (the replacement list, the mailmap) lives only in that folder, never in any repository.

Part A — Fresh copy
1. In the rewrite folder, clone https://github.com/Loic1363/LifeOS with --mirror, then also a normal clone made from that mirror, as needed by the tool. Record the commit count, the list of refs (branches, tags, pull request refs) and the hash of main.
2. Confirm that main in the copy equals the working repository's main (same hash, 3e919ca or later).

Part B — Rewrite, in one pass of the tool if possible
1. Remove from every commit: docs/design/inspiration/ and docs/design/references/0040-today-hero-source.png.
2. Replace text in every commit: build the replacement list from docs/private/notes.md (each original line becomes its reworded version as it stands in the current tree, or a neutral line if no exact counterpart exists), plus the share folder name (replaced by share-folder) and the personal email address anywhere in file content. The list lives in the rewrite folder only.
3. Mailmap: the personal address, as author and as committer, becomes Loic1363 <197602981+Loic1363@users.noreply.github.com>. Merge commits already using GitHub no-reply addresses stay as they are.
4. Keep only main and the twelve tags v0.1.0 to v0.6.0 (and any later v* tag), rewritten. Drop every other ref: remote branches, refs/pull/*, anything else.
5. Commit messages, dates, order and count stay the same, except commits that become empty, which the tool may prune: report each one.

Part C — Verification on the rewritten copy
1. Rerun the scans of Task 0048 over every object reachable from the kept refs: secrets, the personal address (in content and in author and committer fields), the moved images (by path and by blob hash of the originals), every original line of docs/private/notes.md, the share name, the network description. Expected: 0 for each. Print counts only, never values.
2. The tree of the rewritten main is byte-identical to the tree of the original main (the current tree was already clean): compare with git diff between the two trees and report.
3. Every tag points to the rewritten commit of its original; list the mapping.
4. In a checkout of the rewritten main: npm ci, build, lint, format:check and npm run test once.
5. Report commit counts before and after, refs before and after, and the size of the repository before and after.

Part D — Report and handover
1. Write the report in docs/reports/0050-history-rewrite.md and save this spec verbatim in docs/specs/0050-history-rewrite.md, both in the working repository ("04. SRC"), as normal files. Do not write any private value in them.
2. End the report with the exact commands the project lead will run later to push the rewritten history to a new empty repository (main and tags only), and a warning that GitHub Actions must be disabled in the new repository before pushing tags, so that no release workflow runs on the twelve old tags.

Acceptance criteria
1. The rewritten copy exists in the rewrite folder; nothing was pushed; the working repository and GitHub are unchanged.
2. All Part C scans return 0; the rewritten main tree equals the original main tree; tags are mapped.
3. Build, lint, format:check and test pass on the rewritten main.
4. No private value appears in the report, the spec or any repository file.

Out of scope
- Creating the new repository, pushing, changing GitHub settings, touching the Raspberry Pi.

Save this spec verbatim in docs/specs/0050-history-rewrite.md, write the report in docs/reports/0050-history-rewrite.md, and print the full report at the end.

## Correction

Report 0050 accepted. One correction before anything is pushed, in the rewrite folder only, under the same exceptions as Task 0050.

1. Reword neutrally the personal hints listed in your proposals: the Learning pillar description in spec and report 0014, and the out-of-scope lists of specs 0007, 0015 and 0019. Keep the product meaning, drop anything about the project lead's own habits. Search the whole current tree once more for any other passing mention of personal habits (drinks, nicotine, music practice, language level, health) and include those too; list them by file and line in the report.
2. Copy every original line into docs/private/notes.md of the working repository, under "Correction of Task 0050".
3. Apply the rewordings to every commit of the rewrite clone with a second filter-repo pass (replace-text only), then rerun verify_scans.py with the new lines added to the markers. Expected: 0 for every scan.
4. Report: the new tree diff of main against the original main (file list), the new tag mapping, and npm run test once on the rewritten main.
5. Nothing is pushed. Append a short "Correction" section to docs/reports/0050-history-rewrite.md and print only that section.
