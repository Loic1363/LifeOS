# Report 0045 — Housekeeping: database target safety, English label, minor records

## Status

Done, with two points for you to read first:

1. **The 0043 incident was not an override.** The given `DATABASE_URL` never reached Prisma, so no change in the repository can make that exact command line keep it. What the repository can do is done: `.env` can never replace a variable that is set, and the target is printed first. See Part A.
2. **`npm run test` is red on this machine today for one web test that times out under load**, with or without this task's changes. Everything else passes. See Checks.

| Acceptance criterion | Result |
| --- | --- |
| 1. The 0043 scenario keeps the given URL; tests of Part A.4; `lifeos` untouched | Met when the URL is really given (prefix form or `export`); the line as typed on 3 December gives no URL to keep and now names the `.env` database on its first line. Tests added. `lifeos` identical before and after |
| 2. The new label everywhere, on one line, with tests | Met with **"English watching"**: "English, series and videos" wraps in the Source popover |
| 3. Weak records hidden in Source with tests; Classic unchanged | Met |
| 4. Source hero at 1920 and 390, Default Dark, preview demo data | In `docs/reports/0045-housekeeping/` |
| 5. Build, lint, format:check, test and test:integration pass | Build, lint, format:check and test:integration pass. `npm run test`: contracts, API, updater and release pass; web has one timeout out of 3369 tests under default parallelism, also present without this task's changes |

## Part A — Database target safety

### How the 0043 incident happened

The command, from the record of that session (3 December 2026, 19:05:56 UTC, Git Bash, run from `apps/api`):

```
DATABASE_URL="$(node -e '…builds the address of lifeos43_test…')" && case "$DATABASE_URL" in *lifeos43_test*) npx prisma migrate deploy 2>&1 | tail -n 4;; esac
```

- `NAME=value && command` sets a **shell variable**. It is not exported, so the child process `npx prisma` never received it. Only `NAME=value command` (one command) or `export NAME=value` put it in the environment.
- The `case` guard read the shell variable, saw `lifeos43_test` and let the command run.
- For Prisma, `DATABASE_URL` did not exist. `prisma.config.ts` loaded the root `.env`, which filled it with the address of `lifeos`, and five migrations were applied there.
- `| tail -n 4` cut Prisma's own `Datasource "db": … database "lifeos"` line, so nothing showed the target.

So the two earlier observations do not disagree. Report 0044 is right: on Node 26.13.1 a variable already in the environment wins over `.env`. Report 0043 named the wrong cause: nothing was overridden, the variable was absent. Checked with a scratch env file: with the `&&` form the child sees `undefined`; with the prefix form or `export` it keeps the given value.

### What changed

- **`.env` only fills what is missing** (`apps/api/src/interface/configuration/root-environment-file.ts`). The loader no longer hands the file to Node: it parses it and sets a name only when it is `undefined` in the environment. This is the single place the repository reads `.env` for `DATABASE_URL` (the API, the Prisma config, the scripts, the preview, the integration set-up all go through it). A variable set to an empty text counts as set, which the preview and the tests rely on to blank variables.
- **The target line** (`apps/api/scripts/database-target.ts`): `Database target: host 127.0.0.1:5433, database lifeos45_test`. Never the user or the password; a malformed address is refused without being quoted.

| Command | Where the line is printed |
| --- | --- |
| Any Prisma command (`migrate deploy`, `migrate dev`, `migrate status`, `db push`…), so also `npm run db:migrate` | `prisma.config.ts`, before Prisma does anything |
| `npm run db:seed` | First line of the script, before the database is created or migrated |
| `npm run db:reset` | Before the confirmation question |
| Preview commands `database`, `migrate`, `demo-data`, `reset`, `run` (so `local.cmd` and `local-reset.cmd`) | First line of each |
| The production `migrate` service | First line |
| `npm run test:integration` | First line of its set-up |

### Live check, on a scratch PostgreSQL (port 5433, removed at the end)

Run in a scratch copy of the tree whose own `.env` named a decoy database, `decoy_lifeos`, on the scratch server.

| Check | Result |
| --- | --- |
| The 0043 line with the variable really given (`export`), `migrate deploy` | `Database target: host 127.0.0.1:5433, database lifeos45_test`; 23 migrations applied to `lifeos45_test`; the decoy still has 0 tables |
| The 0043 line exactly as typed (`&&`), with `migrate status` in place of `deploy` | First line: `Database target: host 127.0.0.1:5433, database decoy_lifeos`. The mistake is now visible before anything is written |
| `npm run db:migrate`, `prisma migrate dev`, `npm run db:seed -- lifeos45_test`, `npm run db:reset`, with a given URL | Each printed the given target first and wrote there; the decoy stayed empty |
| Preview `database`, `migrate`, `demo-data`, `reset`, `run`, with a given URL | Each printed `…database lifeos_preview` on the scratch server first |
| `prisma generate`, `npm run build` | No target line |
| The file set of the production tools image, rebuilt from `infra/Dockerfile` | `prisma.config.ts` and the migrate module load from it; no image was built |

### Tests (Part A.4)

- `root-environment-file.spec.ts`, 8 tests: a set `DATABASE_URL` is kept whatever the file says, also on a second load and in the real process environment; a missing one is taken from the file; the other missing variables are still filled; an empty value is kept; a missing file changes nothing.
- `database-target.spec.ts`, 17 tests: host, port (5432 when left out) and name; the line; no user or password in it; it is printed; printed for every Prisma command but `generate`.

## Part B — English label

**"English watching" is used everywhere.** "English, series and videos" needs 143.1 px on one line. In the Source popover of the Learning ring the label has 122.9 px (the popover is 220 px wide), so it wrapped to two lines at 1920 and at 390 px. It fitted in Classic and in the style guide, where the popover grows.

"English watching" measures 95.6 px and is on one line in every place it appears, at 1920 and 390 px: the Learning breakdown of Today in Classic and in Source, and the two style guide samples (Cards and Sheet).

- One label in `features/today/hero.ts` serves both styles and the breakdown; the two style guide samples carry the same text.
- The value, its detail line ("15 episodes in 30 days · 3 a week") and the computation are unchanged.
- Tests: the hero model, Classic rendered, the Source ring model and rendered popover, both style guide samples.

Left as they are: the goal field "English episodes a week" in Edit goals, which names the goal and not the criterion, and the prose of the documentation, which now says how the criterion is labelled.

## Part C — Minor records

- `WEAKEST_RECORDS_SHOWN = { gymSessionsInBestWeek: 3, bestRunningWeekM: 5000 }` in `features/today/source/source-records.ts` is the one place. Below it, "Gym sessions, best week" and "Best running week" are left out of the Source list and the next record takes the row. Exactly 3 sessions and exactly 5 km are shown.
- Tests: 6 on the list model (the thresholds, each record below and at its threshold, both together, the next record in the row, the one-column list), 2 rendered. Undoing the rule makes 5 of them fail.
- Classic's list and its test are unchanged; the API is untouched.
- Live: the preview demo data has a best gym week of 3 sessions, so it shows. With the scratch data cut to 2 sessions a week, `GET /api/records` still answered `mostGymSessions: 2`, Source dropped the row and "Most steps in a day" took it, and Classic showed the same three records as before.

## Checks

| Command | Result |
| --- | --- |
| `npm run build` | Pass, **in a scratch copy of the tree** (see "Your processes"). The copy was compared with the tree file by file: 2963 files, 0 different |
| `npm run lint` | Pass |
| `npm run format:check` | Pass |
| `npm run test:integration` | Pass on `lifeos_test`: 35 files, 395 tests |
| `npm run test` | Fails on one web test, see below |

| Suite | Files | Tests |
| --- | --- | --- |
| `@lifeos/contracts` | 27 | 422 passed |
| `@lifeos/api` | 269 | 4176 passed, 2 skipped (4151 in Report 0044) |
| `@lifeos/web` | 177 | 3369 tests: 3368 passed and 1 timed out in `npm run test`; 3369 passed with ten workers |
| `@lifeos/updater` | 11 | 199 passed |
| `@lifeos/release` | 1 | 18 passed |

**The web timeout.** In five full runs of the web suite, "shows every token with its name and value, over its sections" (`app/routes.test.tsx`, style guide) passed its 5-second limit each time, at 6.2 to 7.0 s; in the first run "shows one section per address…" did too.

- The same file alone: 81 of 81 pass, these two tests in 2.1 s and 1.8 s.
- The whole web suite with ten workers instead of the default twenty (`npx vitest run --maxWorkers=10`): 3369 of 3369 pass, these tests in 2.3 s.
- A scratch duplicate of the web app with this task's changes undone, default workers: "shows one section per address…" timed out at 5.6 s.

So the limit is exceeded by parallel load on this machine today and not by this task. I did not find why it passed on 5 December; your preview was running during these runs, and I could not test without it. I left the two tests as they are, as out of scope.

## Data safety

- `lifeos`, read-only counts in one read-only transaction, before (6 December 2026, 16:14 UTC) and after (16:48 UTC): 22 finished migrations, latest `20261201180000_interface_style`, 49 tables, 1953 rows, identical line for line.
- Every writing command of this task went to the scratch server on port 5433, except `test:integration`, which used `lifeos_test` after Prisma was asked read-only which database it named.
- `.env` was never opened or printed. Port 4000 was never queried.

## Your processes

- Your `local.cmd` preview was running when the task started (API on 4000, web on 5173) and still is. Its watcher restarted its API when I edited API sources, as watch mode does.
- Because that watcher starts the API from `apps/api/dist`, which a build empties, I did not build in this tree. The build, the live checks and the screenshots ran from a copy in the session's scratch folder, with its own API on 4100 and web app on 5174, both stopped.
- The scratch database container is removed. `lifeos_test` is at 23 migrations and was emptied by the integration tests, as usual. Your `lifeos_preview` was not touched.

## Choices and deviations

1. **The exact 0043 line still reaches the database of `.env`.** It gives Prisma no address, and "use `.env` when none is given" is what `npm run db:migrate` relies on. The protection there is the target line. A stronger guard is proposal 1.
2. **The Prisma config prints on the standard error**, where Prisma writes its own notices, so that `prisma migrate diff --script > file.sql` stays clean. The scripts print on the standard output.
3. **`prisma generate` prints no target.** It reaches no database, and it runs inside `db:seed`'s build, where a line naming `lifeos` just before the seeding of `lifeos_test` would mislead.
4. **Three commands beyond the spec's list print the line**: `db:reset`, the production `migrate` service and the set-up of `test:integration`. All three migrate a database.
5. **Not covered**: `db:restore`, `data:import`, `files:reset-password`, `backup:verify` and `database:drop-replaced` also write and do not print the host. They take the database name as an argument or ask for it. See proposal 2.
6. **`test:integration` still turns the `DATABASE_URL` it finds into `<name>_test`**, as designed. With this task a `DATABASE_URL` set in the shell is the one it starts from.
7. **The target module is in `apps/api/scripts/`**, not next to the configuration loader: the production tools image copies `scripts/` whole, so the migration on the Pi needs no change to `infra/Dockerfile`.
8. **The running threshold compares metres**: 4,999 m is hidden although it would be written "5 km".
9. `README.md` gained one paragraph (the `.env` rule, the target line, the `&&` trap) and `docs/architecture.md` two clauses (the label, the weak records).

## Findings

1. **On a 390 px screen the popover of the Learning ring is cut by the right edge** (it spans 256 to 476 px), so the points of each criterion are hidden. It was so before this task and with either label; `source-learning-breakdown-390.png` shows it.
2. **`lifeos` is at 22 migrations and the code at 23**: the videos migration of Task 0044 is not applied to it. `npm run db:migrate` applies it; I did not, as instructed.
3. The two heavy style guide tests run close to their 5-second limit on this machine (Checks).

## Screenshots

In `docs/reports/0045-housekeeping/`, Default Dark, Source:

| File | Content |
| --- | --- |
| `source-hero-1920.png` | The hero at 1920 px, preview demo data |
| `source-hero-390.png` | The hero at 390 px, preview demo data |
| `source-learning-breakdown-1920.png`, `source-learning-breakdown-390.png` | The Learning popover with "English watching" on one line |
| `source-hero-1920-weak-gym-week.png` | The hero after the scratch data was cut to 2 gym sessions a week: the gym record is gone and "Most steps in a day" has its row |

## Files

- **API**: `prisma.config.ts`; `src/interface/configuration/root-environment-file.ts` and its new spec; `scripts/database-target.ts` and its spec (new); `scripts/seed-database.ts`, `scripts/reset-database.ts`, `scripts/migrate-on-start.ts`, `scripts/preview/preview.ts`; `test/integration/global-setup.ts`.
- **Web**: `features/today/hero.ts`, `features/today/source/source-records.ts`, `features/style-guide/CardSection.tsx`, `features/style-guide/SheetSection.tsx`; tests in `features/today/hero.test.ts`, `features/today/TodayPage.test.tsx`, `features/today/source/{source-hero,source-records}.test.ts`, `features/today/source/source-today.test.tsx`, `app/routes.test.tsx`, `ui/charts/charts.test.tsx`.
- **Docs**: `README.md`, `docs/architecture.md`, `docs/specs/0045-housekeeping.md`, this report and its folder.

## Phases

Recorded on 6 December 2026 (UTC):

| Phase | Ended |
| --- | --- |
| Spec saved, incident traced, `lifeos` baseline | 16:15 |
| Part A, code and unit tests | 16:19 |
| Parts B and C, code and unit tests | 16:20 |
| Scratch copy, live checks, label measured and changed, screenshots, final checks | 16:49 |

The progress file `docs/reports/0045-progress.md` is folded into this report and deleted.

## Proposals for later specs

1. Make a writing Prisma command stop when its `DATABASE_URL` came from `.env` and the database is not a `_test` or preview one, unless a flag or a typed name confirms it. That would have stopped the 0043 line itself.
2. Print the target line from the remaining writing commands (`db:restore`, `data:import`, `files:reset-password`, `backup:verify`, `database:drop-replaced`).
3. Keep the Source ring popovers inside a phone screen (finding 1).
4. Give the two heavy style guide tests their own longer limit, or split them per section.
5. Show the English time behind the criterion, as Report 0044 proposed, now that the label no longer says "episodes".

## Correction

Applied on 6 December 2026 between 19:15 and 19:32 UTC, on the same branch. The correction is saved verbatim at the end of `docs/specs/0045-housekeeping.md`.

### 1. Style guide test

- "shows every token with its name and value, over its sections" in `apps/web/src/app/routes.test.tsx` now has an explicit limit of 15 s (`EVERY_GUIDE_SECTION_TIMEOUT_MILLISECONDS`). What it checks is unchanged, and no other existing test was changed.
- Three full runs of the web suite, with the default workers:

| Run | Result | Time of that test | Whole suite |
| --- | --- | --- | --- |
| 1, inside `npm run test` | 178 files, 3379 of 3379 pass | not recorded | 47.8 s |
| 2 | 178 files, 3379 of 3379 pass | 5.3 s | 49.0 s |
| 3 | 178 files, 3379 of 3379 pass | 5.2 s | 47.1 s |

- The test still takes longer than the earlier 5 s limit inside the full suite, so the limit was the fault, not a hang.
- The other heavy test, "shows one section per address, and every earlier section somewhere", took 3.2 s and 3.4 s against its 5 s limit. It timed out once in the runs of the first report. It is unchanged, as asked.

### 2. Ring popover inside the screen

- **Cause.** The popover is 220 px wide and started at the left edge of its ring. At 390 px the Learning ring is the third column, so its popover ran from 256 to 476 px.
- **Fix.** The three Source rings and Classic's pillar bars share one component, `ProgressBreakdownPanel`, so the fix is there and covers them all. When the popover opens it measures itself and moves sideways by what passes the edge, keeping the phone page gutter (16 px, from the `gutterPx.narrow` token) between it and the edge. The computation is `shiftInsideViewport` in `apps/web/src/ui/charts/use-inside-viewport.ts`.
- **Shift, not flip.** The popover still opens under its ring.
- **Moved with `left`, not with a transform.** With a transform, the phone emulation kept the page 87 px wider than the screen while the popover was open, so the page could be dragged sideways. With `left` the page keeps its width.

Live check in the scratch copy, Default Dark, preview demo data, every popover opened in turn:

| Width | Classic | Source |
| --- | --- | --- |
| 360 | nothing to move | Social moved 12 px and Learning 112 px, both end at 344 |
| 390 | nothing to move | Learning moved 102 px: 154 to 374, against 256 to 476 before |
| 768 | nothing to move | Learning moved 50 px, ends at 752 |
| 1280 and 1920 | nothing to move | nothing to move |

- In the style guide at 390 and 1920 nothing had to move.
- In every case the popover and each of its values are inside the screen, the page has no sideways scroll, the popover keeps its width, and the console shows no error.

Tests, web total 3369 → 3379:

- `apps/web/src/ui/charts/use-inside-viewport.test.tsx`, 9 tests: five on the computation (fits, ends exactly at the margin, passes the right edge, starts before the left margin, wider than the screen) and four on a progress bar's popover (moved, left alone, measured again at each opening, not moved without layout).
- `apps/web/src/features/today/source/source-today.test.tsx`, 1 test: on a 390 px screen the Learning ring's popover is moved and the two that fit are not.

Screenshot: `docs/reports/0045-housekeeping/source-learning-breakdown-390-inside.png`. The earlier `source-learning-breakdown-390.png` shows the popover cut off and is kept for comparison.

Choices:

- The popover is measured when it opens. One left open while the window is resized or the phone is turned is placed again at its next opening.
- Only the sideways position is handled. A popover lower than the screen is reached by scrolling, as before.
- The 16 px margin applies at every width, which puts the popover's edge on the edge of the hero at 390 px.

### 3. Ideas

Added to `docs/ideas.md` under "Technical": "A guard that refuses a writing database command when no database address was passed and `.env` would be used silently."

### Checks

| Check | Result |
| --- | --- |
| `npm run build` | Passes, in the scratch copy because your preview was running (copy identical to the tree: 2967 files, 0 different) |
| `npm run lint` | Passes |
| `npm run format:check` | Passes, run again after this section was written |
| `npm run test` | Passes. Contracts: 27 files, 422 tests. API: 269 files, 4176 passed and 2 skipped. Web: 178 files, 3379 tests. Updater: 11 files, 199 tests. Release tool: 1 file, 18 tests |
| `npm run test:integration` | Passes: 35 files, 395 tests, on `lifeos_test` (its first line: `Database target: host 127.0.0.1:5432, database lifeos_test`) |

### Data and processes

- **`lifeos`** is identical before (19:18 UTC) and after (19:31 UTC): 22 finished migrations, 49 tables, 1953 rows. The 0044 videos migration is still not applied.
- **Scratch.** A PostgreSQL container on port 5433 held the preview demo data for the live check and is removed. The decoy database named by the copy's own `.env` ended with 0 tables. My API (4100) and web server (5174) are stopped.
- **Yours.** Your preview still listens on 4000 and 5173. Port 4000 was never queried and `.env` was never opened. `lifeos_test` was emptied by the integration tests, as usual.

### Files of the correction

- `apps/web/src/app/routes.test.tsx`
- `apps/web/src/ui/charts/{use-inside-viewport.ts, use-inside-viewport.test.tsx, ProgressBar.tsx, charts.module.css}`
- `apps/web/src/features/today/source/source-today.test.tsx`
- `docs/ideas.md`, `docs/specs/0045-housekeeping.md`, the new screenshot and this section.

Of the proposals above, 1 is now in `docs/ideas.md`, 3 is done, and 4 is done for the test that failed; the second heavy test keeps the default limit.
