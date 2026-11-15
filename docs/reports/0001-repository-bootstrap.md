# Report 0001 — Repository bootstrap and visual reference

## Status
Done, including Corrections 1 and 2. No open question remains.

## Results
- `README.md`, `docs/architecture.md`, `docs/ideas.md` and `docs/design/visual-reference.md` contain the specified content.
- The four ADRs in `docs/decisions/` match the dictated text.
- `docs/specs/0001-repository-bootstrap.md` contains the complete original task with the two substitutions from Correction 1, followed by Correction 1 and then Correction 2, each verbatim and complete.
- Every link in `README.md` resolves to an existing file or folder.
- All eight current names in Correction 2 were found exactly, including `Capture d'écran 2026-11-11 182929.png`. The files were renamed without any change to their content, and no file was deleted.
- `docs/design/inspiration/` contains exactly:
  - `calendar-week.png`
  - `grouped-tasks.png`
  - `kpi-appointments.png`
  - `kpi-board.jpg`
  - `life-goals.mp4`
  - `primary-areas-calendar-full.png`
  - `primary-areas-calendar.png`
  - `task-lists.png`
- `docs/design/visual-reference.md` received exactly the two edits of Correction 2. Every file it references exists.
- No application code, package manifest, lock file or dependency exists. No instruction file addressed to development tools exists. No Git command was run.
- No build, test or run step applies: the task is documentation only.

## Commands
- `find .` to inspect the working directory.
- `mkdir -p docs/specs docs/reports docs/decisions docs/design` to create the folders.
- `ls -1 | cat -A` in `docs/design/inspiration` to check the exact file names.
- `mv -n` once for each of the eight renames.
- `test -e` on each link target in `README.md` and each file referenced in `docs/design/visual-reference.md`.
- `grep -rniE` over the repository to check for forbidden mentions.

## Changes
- `README.md`
- `docs/architecture.md`
- `docs/ideas.md`
- `docs/design/visual-reference.md`
- `docs/design/inspiration/`: eight files renamed
- `docs/decisions/ADR-0001-english-only.md`
- `docs/decisions/ADR-0002-repository-workflow.md`
- `docs/decisions/ADR-0003-raspberry-pi-local-hosting.md`
- `docs/decisions/ADR-0004-garmin-manual-export.md`
- `docs/specs/0001-repository-bootstrap.md`
- `docs/reports/0001-repository-bootstrap.md`

## Deviations
None.

## Proposals for later specs
None.

## Open questions
None.
