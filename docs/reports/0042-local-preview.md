# Report 0042 — Local preview launcher with demo data

## Status

Complete. Six of the seven acceptance criteria were verified live. One part of criterion 1 was not exercised: starting Docker Desktop from closed (Deviation 1). Read Finding 1 (why "Couldn't load this day") and Finding 2 (Write-Host prints nothing on this computer) first.

- **What it does.** A double-click on `local.cmd` opened Today on fictional demo data in Classic and Source. The run started with no `lifeos_preview`, a changed `package-lock.json`, and Docker already running.
- **Measured launch times**, from the double-click to the open browser:

  | Launch | Situation | Time |
  |---|---|---|
  | First | `npm ci`, database created and loaded | 83.2 s |
  | Second | in a console window | 23.5 s |
  | Third | in a console window | 13.1 s |
  | Fourth | in a console window | 13.2 s |
  | Fifth | opened through Explorer, as a double-click does | 11.1 s |

- **Ctrl+C** stopped the API and the web app in 0.36 to 0.41 s, with "Stopped the API and the web app. The database keeps running." No Node process was left, ports 4000 and 5173 were free, and `lifeos-postgres-1` stayed up and healthy.
- **Reset:**
  - A wrong answer ("lifeos") changed nothing: the same database oid, 3911366.
  - The right answer dropped, recreated (oid 3912579), migrated and reloaded `lifeos_preview` in 5.6 s.
- **lifeos and lifeos_test.** Their row counts were identical before and after all the launcher runs, as were their insert, update and delete counters (see "Your processes and data").
- **Images.** No preview or launcher file is in any of the four production images, which were built and searched.

## Findings

1. **"Couldn't load this day": the likely cause.** I checked `_prisma_migrations` read-only.
   - The development database `lifeos` stops at migration 17 of 22. It is missing:
     - `20261127230000_fresh_start`
     - `20261128140000_instant_correction`
     - `20261128190000_plans`
     - `20261129130000_plan_declined_on`
     - `20261201180000_interface_style`
   - `npm run dev` never applies migrations. So an API on this branch queries tables and columns that `lifeos` does not have (the plans, the fresh start, the interface style), and Today's requests fail.
   - The installed `node_modules` was also older than `package-lock.json`, by 73 packages.
   - The launcher prevents both:
     - it runs `migrate deploy` on `lifeos_preview` at every start;
     - it reinstalls whenever the lockfile changes, tracked by a fingerprint of the lockfile in `node_modules/.lifeos-preview-lockfile`.
   - I did not migrate `lifeos`. Running `npm run db:migrate` should make `npm run dev` work on it again; that is your decision.
2. **Write-Host prints nothing on this computer.** In a console opened by a double-click, PowerShell 5.1 showed none of the `Write-Host` lines: not the step headings, and not the error message or its advice.
   - I proved this on a bare test script opened through Explorer. `[Console]::WriteLine`, `Write-Output`, `$Host.UI.WriteLine` and Node's output all showed; only `Write-Host` did not.
   - I did not find the cause.
   - The launcher now writes through `$Host.UI.WriteLine`, with the same colours. The headings, "Stopped: …", "What to do: …" and the Enter prompt are all visible now (checked in the double-click window).
3. **The API watcher cleared the screen.** When `nest start --watch` starts compiling, it clears the console, and that erased the launcher's steps. The API now starts with `--preserveWatchOutput`.
4. **The first launch window closed by itself.** It closed between 19:31 and 19:33 without any action from me; the most likely cause is that it was closed on the desktop.
   - It closed cleanly: no Node process was left and both ports were free.
   - It did not happen again in the four later launches.

## Choices

- **Step order.** The port check runs first, so a busy port stops the launcher before anything changes. Dependencies are checked (step 4) before `lifeos_preview` is created (step 5), because the Node steps need `pg`. The steps:
  1. Node.js, `.env` and the ports.
  2. Docker.
  3. The database container (`npm run db:up`).
  4. The dependencies.
  5. `lifeos_preview` created if missing.
  6. `migrate deploy`.
  7. The demo data if the database is empty.
  8. The API and the web app.
- **The browser opens** when both the API health check and the web app answer, not only the web app. The ready line gives the time since the double-click.
- **Install.** `npm ci --no-audit --no-fund` runs when `node_modules` is missing or the lockfile changed. It is reproducible and never rewrites `package-lock.json`.
- **Settings passed through the process environment; `.env` is never edited.**
  - The preview reads `DATABASE_URL` and `API_PORT` from `.env` and swaps the database name for `lifeos_preview`.
  - It blanks every setting that leads to an outbound call. Blank values beat `.env`, because `process.loadEnvFile` does not override them. They are:
    - Garmin key, expiry and base URL;
    - DeepL and MyMemory;
    - Open Library contact;
    - releases repository and API URL;
    - updater URL and secret file;
    - `FILES_ROOT`.
  - It sets `GARMIN_SYNC_INTERVAL_MINUTES=0`.
  - It sends any remaining request to a closed local proxy (`NODE_USE_ENV_PROXY=1`, `HTTP(S)_PROXY=http://127.0.0.1:9`, loopback excepted). A test `fetch` got ECONNREFUSED.
  - The API log confirms "Automatic Garmin sync is off" and "Releases: not-configured".
- **Services are spawned from Node.** PowerShell drops empty variables, so the API (`nest start --watch --preserveWatchOutput`) and the web app (`vite --port 5173 --strictPort`) are started from Node with an explicit environment. Their lines are prefixed `[api]` and `[web]`.
- **Ctrl+C.** The console runs in raw mode, so Ctrl+C reaches only the launcher. It stops both process trees, and the database container is never stopped.
- **The guard.** It is checked before every connection: create, recreate, wait, migrate and load. It accepts only:
  - a `postgres:` or `postgresql:` URL;
  - with host `localhost`, `127.0.0.1` or `[::1]`;
  - and the database name exactly `lifeos_preview`.
- **A new generator.** The `db:seed` generator ships in the API image by design (spec 0008) and starts on a fixed date in 2025. The new one lives in `apps/api/scripts/preview/demo/`, with seed 4200 over the 120 days ending today. It produces the existing `DemoData` shape and writes through the existing `DemoDataSeeding` use case and the Prisma repositories.
- **The demo data, on 3 December 2026.** All names are fictional.
  - 117 logged days from 6 August.
  - Weight from 104 kg to 100.6 kg today; the next milestone is "Under 100 kg, 0.6 kg to go".
  - 9 days without alcohol, after board games on the last evening out.
  - Sleep and steps every day, 44 runs, and 46 gym workouts (one today).
  - A fictional series and three books.
  - 16 vocabulary words.
  - 10 plans, in these states:
    - done, declined, postponed and open today;
    - overdue for 2 days;
    - missed yesterday;
    - weekly targets.
  - All seven records are set.
  - The "missed" state is on yesterday: a missed occurrence cannot be today, because today is still open.
- **The Today integration test loads into `lifeos_test`.** It uses the existing test harness, like every integration test. The launcher itself never touches `lifeos_test`.
- **`.gitattributes`.** I added `*.cmd text eol=crlf`, because `cmd.exe` needs CRLF line endings and the repository default is LF.
- **The name in the top bar** is the app's own `INITIAL_PROFILE` ("Loïc"), which `DemoDataSeeding` writes. It does not come from the demo data.

## Deviations

1. **Docker Desktop was not started from closed.** It was running the whole time, with your `lifeos-postgres-1` up since about 19:01. Quitting it would have stopped your container, which the spec forbids.
   - What ran live: detecting the running engine, `db:up` on the running container, creating `lifeos_preview` from nothing, the full install, migrations and loading.
   - What did not run: starting Docker Desktop (it is looked for under Program Files and `%LOCALAPPDATA%\Programs\DockerDesktop`, then the engine is waited for up to 120 s), and the timeout message.
   - A run from a cold Docker would confirm it.
2. **No automated tests for the two PowerShell scripts.** The repository has no PowerShell test tool, and adding one is a dependency. Their logic is thin; every decision lives in the tested Node CLI. They were checked live, including the failure path: with port 5173 busy, the launcher named the port, gave the advice, and kept the window open until Enter.

## Part A — Launcher

- `local.cmd` and `local-reset.cmd` run `powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File tools\local\….ps1`.
- `tools/local/preview-steps.ps1` holds the steps. Each step stops with a message and the advice "What to do: …", then waits for Enter.
- The Node side is `apps/api/scripts/preview/preview.ts`. Its subcommands are `ports`, `dependencies`, `dependencies-installed`, `database`, `migrate`, `demo-data`, `run` and `reset`.
- It loads API sources without a build: a load hook compiles them with the installed `@swc/core`, plus the existing `scripts/source-imports.ts`.

## Part B — Demo data

Covered under "Choices". The data is the same for the same day; there is a unit test for that.

## Part C — Reset

`local-reset.cmd` runs Node.js, `.env`, Docker, the container and the dependencies, then asks for `lifeos_preview` to be typed. Any other answer prints "Nothing was changed: the name did not match.", and the window stays open. The right answer does:

1. `DROP DATABASE lifeos_preview WITH (FORCE)`;
2. create it again;
3. `migrate deploy`;
4. load the demo data, and print a summary.

## Part D — Docs

- `README.md` has a new "Local preview" section after "Demo data".
- `docs/ideas.md` gains the three ideas under "Technical".

## Tests

| File | Tests |
|---|---|
| `demo/preview-demo-data.spec.ts` | 9: same data for the same day, 120 days, the weight around 100 kg, the alcohol-free stretch, Garmin, gym and learning content, valid goals, plan states, a full write through `DemoDataSeeding` |
| `preview-database.spec.ts` | 12 refused URLs (lifeos, lifeos_test, postgres, a similar name, another case, no name, a LAN address, a `.local` name, `host.docker.internal`, a look-alike host, MySQL, not a URL), 4 accepted, and the 5 operations each refusing `lifeos` and `lifeos_test` before connecting |
| `preview-environment.spec.ts`, `preview-ports.spec.ts`, `install-state.spec.ts`, `preview-runner.spec.ts`, `preview-services.spec.ts`, `api-source-compilation.spec.ts` | settings, blanked variables and proxy; busy ports and their message; install state; Ctrl+C, readiness and the ready line; commands; compilation |
| `preview-today.integration.spec.ts` | 10. After loading, each Today endpoint returns data: the day, days, streak, week, goals, score with three non-zero pillars and 12 weeks of history, the weight plan (next milestone 100 kg), Garmin days, runs and running weeks, the gym day and week, the alcohol-free stretch, the plans of today and yesterday, the learning day, all seven records, and the fresh start |

The unit suite has 8 files and 68 tests; the integration suite adds 1 file and 10 tests.

## Checks

All run from the repository root on the final code. Nothing was listening on 3000, 4000 or 5173.

| Check | Result |
|---|---|
| `npm run build` | Passes (contracts, API, web, updater) |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Contracts: 26 files, 405 tests. API: 256 files, 3949 passed and 2 skipped. Web: 173 files, 3253 tests. Updater: 11 files, 199 tests. Release tool: 1 file, 18 tests. All pass. |
| `npm run test:integration` | 34 files, 375 tests, all pass |

**Absent from the images.**

- `.dockerignore` now excludes `/local.cmd`, `/local-reset.cmd`, `/tools/local` and `/apps/api/scripts/preview` from the build context, so no stage can copy them.
- The `api`, `tools`, `web` and `updater` targets of `infra/Dockerfile` were built and searched for `*preview*`, `local.cmd`, `local-reset.cmd`, `local.ps1`, `preview-steps.ps1` and `tools/local`. Nothing was found outside third-party `node_modules`.
- The search is sound: it does find `scripts/source-imports.ts` in the tools image.
- The tools image's `apps/api/scripts` has no `preview` folder.
- The check images were removed.

## Screenshots

`docs/reports/0042-local-preview/`: Today on the demo data of 3 December 2026, full page, in Edge 158, from the preview's own API and web app. No error and no reward dialog appeared.

| Image | What |
|---|---|
| `today-classic-1920.png`, `today-classic-390.png` | Classic |
| `today-source-1920.png`, `today-source-390.png` | Source |

## Your processes and data

- **Baseline at 19:28**, before the first launch:
  - `lifeos`: 44 tables, 1947 rows (unchanged since 19:05).
  - `lifeos_test`: 49 tables, 34 rows.
  - No `lifeos_preview`.
  - Ports 4000 and 5173 free.
- **After every launch and the two resets (19:39):** both databases had identical row counts, table by table. Their `pg_stat_database` insert, update and delete counters were unchanged (`lifeos` 1/0/0).
- **At 19:44**, after the final checks:
  - `lifeos` still had identical rows.
  - Its update counter showed 18. These are `pg_statistic` rows: at 19:42 the server's autovacuum re-analysed the shared catalog `pg_database`, which had changed through the creations and drops of databases (mine and the integration suite's). No user table changed.
  - `lifeos_test` was changed by `npm run test:integration`, as always.
  - `lifeos` is still at 17 migrations.
- **`node_modules` was reinstalled** with `npm ci` by the first launch, because it predated the lockfile. No Node process was running at that moment.
- **Your browser** opened http://localhost:5173 at each of the five launches.
- **Other processes.** I did not stop or restart `lifeos-postgres-1`, Adminer or Docker Desktop. At the end nothing listens on 4000 or 5173, and no Node process is running.
- **`.env`** was never opened or printed. The launcher reads it only through `process.loadEnvFile`.
- **Version.** It is unchanged at 0.4.1.

## Files

- **Added:**
  - `local.cmd`, `local-reset.cmd`
  - `tools/local/{local.ps1, local-reset.ps1, preview-steps.ps1}`
  - `apps/api/scripts/preview/`:
    - the CLI and launcher support: `preview.ts`, `preview-database.ts`, `preview-database-admin.ts`, `preview-data-loader.ts`, `preview-environment.ts`, `preview-ports.ts`, `preview-runner.ts`, `preview-services.ts`, `install-state.ts`, `api-source-compilation.ts`, `compile-api-sources.ts`;
    - their unit specs;
    - `preview-today.integration.spec.ts`;
    - `demo/{preview-period, preview-texts, preview-days, preview-garmin, preview-gym, preview-learning, preview-plans, preview-demo-data}.ts` and `demo/preview-demo-data.spec.ts`.
  - `docs/specs/0042-local-preview.md`, this report and its images.
- **Changed:**
  - `.dockerignore` (four lines)
  - `.gitattributes` (`*.cmd` in CRLF)
  - `README.md` ("Local preview")
  - `docs/ideas.md` (three ideas)
- **Removed:** `docs/reports/0042-progress.md` (folded into this report).

## Phases

| Phase | Time | Content |
|---|---|---|
| 1 | until 19:07 | Reading, diagnosis of "Couldn't load this day", baseline counts, design |
| 2 | 19:07–19:27 | Generator, guard, CLI, launcher scripts, unit and integration tests |
| 3 | 19:27–19:45 | Lint fixes, live launches and their timings, Ctrl+C, the busy port, the two Write-Host and screen-clearing fixes, reset, counts, screenshots, images, docs, checks |

## Proposals for later specs

1. **Migrate `lifeos`** with `npm run db:migrate`, and let `npm run dev` warn when migrations are pending (Finding 1).
2. **Find why `Write-Host` prints nothing** on this computer (Finding 2). Other PowerShell scripts in the repository may hide their messages the same way.
3. **A cold-start check** of the launcher with Docker Desktop closed (Deviation 1).
4. **A row for `tools/local` and `apps/api/scripts/preview`** in the "Repository layout" table of `docs/architecture.md`. I did not add it, because the spec only names the README and the ideas.
5. **The weekly weight change of the demo data.** Today shows "0 kg this week" on the demo day, because the noise of the last weigh-ins cancels out the trend.
