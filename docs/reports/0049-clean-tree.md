# Report 0049 — Clean the current tree before publication

## Status

Complete. Documentation, ignore rules and package metadata only; no application code changed. Removed values are named by location here, never repeated. Their original wording is in `docs/private/notes.md`.

## What changed

**Part A — Private folder**

- Created `docs/private/` and ignored it: `/docs/private/` in `.gitignore`, `/docs/private` in `.dockerignore`. (`.dockerignore` already excluded `/docs`, so that line only makes the rule explicit.)
- Added `docs/private-folder.md`.
- Moved the eight files of `docs/design/inspiration/` to `docs/private/inspiration/`, and `docs/design/references/0040-today-hero-source.png` to `docs/private/references/`. Both old folders were left empty and removed.
- **Links.** No Markdown link or image embed pointed to the moved files; every mention is a file name in prose or code formatting. Those names stay. `docs/design/visual-reference.md` gets one line under its title saying that its `inspiration/` and `references/` images are private, with the marker "(private inspiration image, not published)" and a pointer to `docs/private-folder.md`.

**Part B — Real figures and personal details.** Changed lines:

| File | Line | Now |
| --- | --- | --- |
| `docs/specs/0008-demo-data.md` | 23 | "realistic weight milestones", described without figures |
| `docs/reports/0015-alcohol-in-drinks.md` | 47 | "The goals row was read and copied; its values are not recorded here" |
| `docs/specs/0041-source-hero-polish.md` | 26 | "the score line, as read on the production device" |
| `docs/reports/0041-source-hero-polish.md` | 92 | "pillar shares like those read on the production device", with no figures |
| `docs/ideas.md` | 32 | A reference level, with no level or date |
| `docs/ideas.md` | 36 | "Import an existing plain-text vocabulary list." |
| `docs/ideas.md` | 39, 40 | "Music practice" and "Instrument practice sessions" |
| `docs/ideas.md` | 59 | "Track a gradual nicotine reduction", without the personal details |
| `docs/specs/0015-alcohol-in-drinks.md` | 25 | Written about people in general, not the project lead |

`docs/ideas.md` line 58 (the "Nicotine" heading) was already neutral, so it was left unchanged.

**Part C — Pi description**

| File | Line | Change |
| --- | --- | --- |
| `docs/specs/0032-production-release.md` | 26 | Ports list, firewall and VPN statements removed; "Port 80 is free and is the LifeOS port" kept; share name replaced by `share-folder` |
| `docs/operations/raspberry-pi.md` | 3 | `<share>` added to the list of placeholders |
| `docs/operations/raspberry-pi.md` | 11, 69, 70, 114 (now 68, 69, 113) | Share name replaced by `<share>` |
| `docs/operations/raspberry-pi.md` | 14 | The "Ports" row became "Port: 80 must be free: it becomes the port of LifeOS" |
| `docs/operations/raspberry-pi.md` | 15 | The "Network" row (firewall and VPN client) was removed |
| `infra/.env.production.example` | 5 | `FILES_ROOT=/mnt/ssd/share-folder` |

No default in code or compose uses the share name: `infra/compose.prod.yaml` requires `FILES_ROOT` and stops if it is missing. Nothing reads the example file at run time. The Pi's own `.env.production` is not in the repository and keeps its value.

**Part D — Licence and credits**

- `"license": "GPL-3.0-or-later"` is set in the root `package.json` and in the five workspace `package.json` files. The same field is in their six entries of `package-lock.json`, so the lock file matches.
- Added `docs/credits.md`. It lists Solar icons, Onest, TVmaze and Wiktionary, each with its source link, licence and what it covers.
- Added a one-line `README.md` in `apps/api/test/catalog-fixtures/` and in `apps/api/test/dictionary-fixtures/`, pointing to `docs/credits.md`. No code lists those folders.
- The README's "Credits" passage now links to `docs/credits.md`.
- `LICENSE` was not touched.

**Part E — Ignore rules.** `.gitignore` gains `*.sql`, `*.sql.gz`, `*.dump`, `*.db`, `*.sqlite`, `*.fit`, `*.tcx`, `*.gpx` and `*.tar.gz`, plus the exception `!/apps/api/prisma/migrations/**/*.sql`.

To check them, I listed the files of `apps/api/prisma/migrations/` and tested each path with the `ignore` matcher from `node_modules`, without git:

| | Before | After |
| --- | --- | --- |
| Migration folder files kept | 25 | 25 |
| `.sql` migrations kept | 24 of 24 | 24 of 24 |

The same check confirms that sample dumps, exports and activity files are now ignored, as is `docs/private/`. `docs/private-folder.md` and `docs/credits.md` stay tracked.

**Files changed:**

- **Created:** `docs/specs/0049-clean-tree.md`, this report, `docs/private-folder.md`, `docs/credits.md`, the two fixture `README.md` files, and `docs/private/notes.md` (ignored).
- **Moved:** 9 images.
- **Edited:**
  - `.gitignore`, `.dockerignore`
  - six `package.json` files and `package-lock.json`
  - `README.md`
  - `docs/design/visual-reference.md`
  - the eight documents of Parts B and C: `docs/specs/0008-demo-data.md`, `docs/reports/0015-alcohol-in-drinks.md`, `docs/specs/0015-alcohol-in-drinks.md`, `docs/specs/0041-source-hero-polish.md`, `docs/reports/0041-source-hero-polish.md`, `docs/ideas.md`, `docs/specs/0032-production-release.md`, `docs/operations/raspberry-pi.md`
  - `infra/.env.production.example`

## Part F — Scan of the working tree

The scan excludes `node_modules`, the ignored folders, `docs/private/` and `.env`.

| Search | Matches outside `docs/private/`, this report and spec 0049 |
| --- | --- |
| Masked email prefix (`hard` followed by an address, the mask or the surname) | **2**, both in `docs/reports/0048-public-audit.md` (lines 35 and 193, masked). There are 3 more matches in base64 font data in the `preview.html` files of explorations 02, 04 and 05: byte noise, not text |
| Real figures of Part B, checked by location (the 11 lines of Part B) | 0 |
| Markdown links or image embeds to `docs/design/inspiration` or the 0040 image | 0 |
| Share name | 0 |
| `firewall` | **6**, all in `docs/reports/0048-public-audit.md` |

File names of the moved images also appear in prose, in 11 documents: specs 0001, 0003, 0005, 0007, 0016, 0040 and 0041, reports 0001, 0040 and 0048, and `visual-reference.md`. Part A allows that.

**Not zero.** All 8 remaining matches are in report 0048, which quotes the findings it reported. Rule 11's waiver covers only the lines this spec lists, so I did not edit it. The same report also quotes the ports-and-VPN finding on line 179.

## Build and tests

Each check ran once at the end:

| Check | Result |
| --- | --- |
| `npm run build` | passed |
| `npm run lint` | passed, no warning |
| `npm run format:check` | passed |
| `npm run test` | contracts 441, api 4,363 (2 skipped), web 3,482 and release 18 passed. **Updater: 5 of 199 failed** |

**The updater failures.** All five are in `src/interface/server.spec.ts`, with `fetch failed` caused by `bad port`. That test listens on port 0, so the system picks the port. The run got a port that `fetch` refuses by design, and every test sharing that server failed. Nothing in this task touches that code: it changed only the `license` field of `apps/updater/package.json`. Run again twice with `npm run test -w @lifeos/updater`, the suite passed both times: 199 of 199. This is a pre-existing flaky test (see Proposals).

There are no screenshots: no screen changed.

## Deviations

1. **Line numbers in `docs/ideas.md`.** Lines 39 and 58 are headings. For music practice, the detail is on line 40, so lines 39 and 40 were both changed. For nicotine, the heading on line 58 is neutral and only line 59 changed. `docs/private/notes.md` holds all six original lines (32, 36, 39, 40, 58, 59).
2. **Spec 0008 line 23 lost its figures, not only the word "real".** The spec asks for the check by location, and the line read as a statement about the project lead. The same values remain as demo constants in `apps/api/src/application/demo/demo-weight.ts` and across older documents, where nothing now says they are real.
3. **Two share placeholders.**
   - The runbook uses `<share>`, following its own angle-bracket convention.
   - Spec 0032 is plain text rendered as Markdown, where a bare `<share>` would vanish, so it uses `share-folder`, like the example file.
4. **VPN mentions kept in the runbook.**
   - Line 3 ("your network or VPN") and line 127 (the subnet must not overlap a VPN's) are needed to reach the Pi and to choose the subnet.
   - Line 221 explains which address the Files log shows.
   - None of them says that a VPN client runs on the Pi.
5. **`package-lock.json` edited** to carry the licence of its six workspace entries, by text insertion and without running npm.
6. **No progress file.** Parts A to F ran in one continuous session, with no context reset. Rule 12 asks for `docs/reports/0049-progress.md` between phases, and it was not kept.

## Proposals for later specs

1. **Report 0048.** Reword the lines of `docs/reports/0048-public-audit.md` that quote the Pi's network state (lines 39, 179, 181, 182, 280, 326) and the masked address (lines 35, 193), or leave the report out of the public tree.
2. **0041 percentages.** `docs/specs/0041-source-hero-polish.md` line 25 and `docs/reports/0041-source-hero-polish.md` line 91 still give the three ring percentages derived from the Pi's shares. `apps/web/src/features/today/source/source-today.test.tsx` (from line 521) uses the Pi's pillar points as test inputs. Nothing near them says they come from the Pi any more, but a replace-text pass in the rewrite could neutralise them.
3. **Drinks section.** The audit's B1d named it, but the spec's line list does not cover it, so `docs/ideas.md` lines 47 to 49 (the drinks section) are unchanged.
4. **`.dockerignore`.** Add the same data extensions to `.dockerignore`, so a stray dump outside `/docs` cannot enter a build context.
5. **Flaky updater test.** Make `apps/updater/src/interface/server.spec.ts` immune to ports that `fetch` refuses: retry the listen when the system hands out a blocked port, or pick a port from a safe range.

## Correction

Rule 11 was waived for the lines named in the correction. The correction is appended verbatim to `docs/specs/0049-clean-tree.md`. All 11 original lines are copied into `docs/private/notes.md`, under "Correction of Task 0049", with their file and line.

**1. Report 0048.**

- The masked address is now "A personal address" (line 35) and `<personal address>` (line 193).
- The Pi's network state is now a description of the device's network exposure (lines 39, 179, 181, 182, 280, 326).
- Findings, severities and actions are unchanged.

**2. `docs/ideas.md` lines 47 to 49.** The section is now "Drinks and energy": a usual drink as the default serving, and kilocalories from alcoholic drinks shown as what water would have saved. It no longer names a drink.

**3. `.dockerignore`.**

- Added `**/*.sql`, `**/*.sql.gz`, `**/*.dump`, `**/*.db`, `**/*.sqlite`, `**/*.fit`, `**/*.tcx`, `**/*.gpx` and `**/*.tar.gz`, plus the exception `!/apps/api/prisma/migrations/**/*.sql`.
- The `**/` prefix is needed: in Docker's matcher, a bare `*.sql` matches only at the context root.
- **Check of the build context.** I exported the build context with a scratch `FROM scratch` / `COPY . /ctx` build. Three decoys were in place during that build: `zz-decoy-0049.sql` at the root, `.sql.gz` in `apps/api/` and `.tar.gz` in `apps/api/prisma/`. They were deleted afterwards. Result: 24 of 24 migrations in the context, 0 decoys, 0 other data files.
- **Check of the API build.** The `tools-sources` stage of `infra/Dockerfile` (the stage that runs `COPY apps/api/prisma prisma`) built, and its image holds the 24 `migration.sql` files. The temporary image was removed.
- Docker Desktop was not running. I started it for this check and stopped it afterwards.

**4. Flaky updater test.**

- **Cause, confirmed.** This machine's dynamic TCP range starts at 1024. A server listening on port 0 can therefore get one of the ports `fetch` refuses, such as the run 6665 to 6669. That matches the five failures in a row of the first run.
- **New helper `apps/updater/test/fetchable-port.ts`.** It listens on port 0. While the port it got is one `fetch` refuses, it holds that port with a placeholder and listens again. It frees the placeholders at the end and gives up after 50 attempts.
- `src/interface/server.spec.ts` now starts its servers through the helper.
- `test/fetchable-port.spec.ts` (3 tests) covers the blocked list, a real fetch on the chosen port, and the retry path with three forced refusals, after which those ports are free again.

**Updater suite ten times in a row:** 10 of 10 passed, 202 of 202 tests each run.

**Part F scan, rerun.**

| Search | Outside `docs/private/` and the 0049 spec and report |
| --- | --- |
| Masked email prefix | 0 (plus base64 font noise in 3 `preview.html` files) |
| Real figures of Part B, by location | 0 |
| Links or embeds to the moved images | 0 |
| Share name | 0 |
| `firewall` | 0 |
| "VPN client", the old ports list | 0 (one `3389` digit run inside an SVG path of exploration 06, not a port) |

**Checks.**

- `npm run build` passed.
- `npm run test` passed: contracts 441, api 4,363 (2 skipped), web 3,482, updater 202 and release 18.
- `eslint`, `prettier --check` and `tsc --noEmit` passed on `apps/updater`.

**Files changed:**

- `docs/specs/0049-clean-tree.md` (appended), `docs/reports/0048-public-audit.md`, `docs/ideas.md`, `docs/private/notes.md` (ignored)
- `.dockerignore`
- `apps/updater/src/interface/server.spec.ts`
- new: `apps/updater/test/fetchable-port.ts` and `apps/updater/test/fetchable-port.spec.ts`

Still open from the proposals: item 2, the 0041 percentages and test values.
