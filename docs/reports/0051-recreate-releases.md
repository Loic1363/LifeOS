# Report 0051 — Prepare the recreation of the GitHub releases

## Summary

Complete. `C:\Users\FlowUP\vscode_project\LifeOS\08. RELEASES` holds the twelve notes files, `create-releases.cmd` and `README.txt`. Nothing was sent to GitHub. No git or gh command was run. Inside the repository, only this report and the spec were written.

**Running the script is safe.** No workflow listens to release events, and `--verify-tag` stops it from creating a tag.

## A.1 Workflow triggers

| Workflow | Triggers |
| --- | --- |
| `release.yml` | `push` of a tag matching `v*.*.*` only |
| `ci.yml` | `pull_request` to `main`, `push` to `main`, `workflow_call` (called by `release.yml`) |

Neither workflow has a `release`, `create` or `workflow_run` trigger. Creating a release on a tag that already exists pushes no ref, so neither `push` trigger can fire. `--verify-tag` makes `gh` fail if a tag is missing, instead of creating that tag on GitHub, which would have been the only way to start the release workflow and rebuild the images.

A release event would use the workflow files of the tagged commit. I could not read old tags without git. Instead, I compared the `on:` blocks of both workflows in the four local copies (`04. SRC`, `05. REWRITE/rewrite`, `06. BACKUP`, `07. SRC OLD`): all are identical, and `release.yml` is byte-identical in `04. SRC` and `07. SRC OLD`.

## A.2 Notes files

Made with the existing reader, exactly as the workflow called it: `node tools/release/src/changelog-section.ts <version> > v<version>.md` (Node 26.13.1, offline; it only reads `CHANGELOG.md`). The files are UTF-8 with LF line endings and one trailing newline, like the runner's `release-notes.md`. Each one holds the section body of its version: 32 entries for v0.1.0, and 1 to 3 entries for each later version.

The workflow read `CHANGELOG.md` at each tagged commit. `withSection` only adds sections on top and never edits an older one, and reports 0049 and 0050 do not touch the changelog. Task 0050's rewrite only replaced private lines with their current wording. So the sections in the current file match what the tagged commits on the new repository contain.

## A.3 Script

For each tag, oldest first, the script runs `gh release create vX.Y.Z --repo Loic1363/LifeOS --title "LifeOS X.Y.Z" --notes-file "<folder>\vX.Y.Z.md" --verify-tag` with `--latest=false`, or with `--latest` for v0.6.0. The title matches the workflow's `LifeOS $VERSION`, without the `v`. No version has a pre-release part, so the workflow would have set no `--prerelease`, and the script sets none. The script stops at the first failure with exit code 1, and it checks first that `gh` is on the PATH. The notes paths come from the script's own folder, so it runs from any directory.

**Offline dry run.** I ran a copy in a scratch folder that calls a stand-in `gh`, with PATH limited to the stand-in and System32 so the real CLI could not be reached. Results:
- Full run: 12 calls in order, the arguments above, 11 with `--latest=false` and 1 with `--latest`, exit code 0.
- Run with v0.3.0 forced to fail: 5 calls, stopped with a message, exit code 1.

The first dry run caught a bug: `cmd` splits arguments at `=`, so `--latest=false` reached the subroutine as `--latest`, and every release would have been marked latest. The flags are now passed quoted. The dry runs and the final check above were run after that fix.

## A.4 README

`README.txt` covers the prerequisites (`gh --version`, `gh auth login`, `gh auth status`), the command to run, what to do if the script stops partway, and how to check the result (`gh release list`, `gh release view`, the releases page, and no new Actions run).

## Verification

No repository code was changed, so no test suite was run. The changelog reader was run for all twelve versions, and the script was dry-run as described above.

## Deviations

1. The `08. RELEASES` folder did not exist. I created it, as the spec names it.
2. Each notes file reproduces the changelog section of the current `CHANGELOG.md`, not of the tagged commit, which cannot be read without git (see A.2).

## Proposals for later specs

1. The notes link to `docs/reports/...` with relative paths. On a GitHub release page these resolve under `/releases/tag/`, where nothing exists. The notes were kept exactly as the workflow produced them. A later spec could make the reader write absolute links to the repository at the tag.
2. Once the releases exist, the in-app update check (Task 0033) offers v0.6.0 to any instance below it. An instance on 0.6.0 sees nothing new.
