# Report 0012 — Garmin sync

## Status

Complete. Every acceptance criterion is met. The plan was approved with five answers, all applied. The work ran in nine phases (0 to 8), with a context reset after Phase 2. `docs/reports/0012-progress.md` was updated at the end of each phase. Its content is folded into this report, and the file is deleted.

After the reset, the progress file named Phase 3 as the next step, but the Phase 3 files were already in the repository. Their tests, lint and format all passed, so Phase 3 was recorded as done and not redone. See Deviations 1.

## Results

### Checks

| Command                    | Result                                                    |
| -------------------------- | --------------------------------------------------------- |
| `npm run build`            | passes                                                    |
| `npm run lint`             | passes, no error and no warning                           |
| `npm run format:check`     | passes                                                    |
| `npm run test`             | contracts 6 files / 90 tests, api 50 / 765, web 40 / 752  |
| `npm run test:integration` | 6 files / 40 tests                                        |

When the task resumed after the reset: contracts 6 / 90, api 43 / 707, web 35 / 700, integration 4 / 35. All passed, and the build passed.

The production script is 666.57 kB (203.53 kB gzipped). The bundler still prints its notice about chunks over 500 kB.

### Live sync (test database)

The built API ran on port 3100 against `lifeos_test`, with `GARMIN_SYNC_INTERVAL_MINUTES=0`. The key was read from `.env` and never printed.

| Sync | Range | Requests | Daily summaries | Sleep | Activities | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (first) | 2026-04-16 → 2026-11-13 | 10 | 208 created | 198 created | 8 created | succeeded |
| 2 (next) | 2026-11-10 → 2026-11-13 | 3 | 0 created, 0 updated | 0 created, 0 updated | 0 created, 0 updated | succeeded |

- **Requests.** The first sync made 1 token request, 1 daily-summaries request (whole history), 7 sleep requests (31-day chunks) and 1 activity page. No activity needed its detail. The second sync reused the token in memory.
- **No duplicates.** After both syncs the tables held 208 daily summaries, 198 nights and 8 activities, with 0 duplicate dates or activity ids. The second sync started 3 days before the end of the first, as required.
- **Fields stored** (counts only, no values):
  - Daily summaries: every column is filled on all 208 rows: `steps`, `resting_heart_rate`, `min_heart_rate`, `max_heart_rate`, `average_stress`, `body_battery_highest`, `body_battery_lowest`, `active_kcal`, `moderate_intensity_minutes`, `vigorous_intensity_minutes` and `garmin_uuid`.
  - Sleep: every column is filled on all 198 rows: `score`, the five durations, both timestamp pairs and `garmin_sleep_id`.
  - Activities: 7 runs and 1 other activity. All 8 have a duration, a moving duration and heart rates. Only the 7 runs have a distance, a speed, calories and elevation gain.
  - Every row has its raw payload.

**Live request count:** 13 in this session. Requests made before the context reset could not be known; they are counted as 15, per the resume instruction. The total counted is 28 of the 40 allowed. The simulated failures and the screenshots sent no request to Garmin.

### Simulated failures

Each case ran the built API on port 3100 against `lifeos_test`, then sent `POST /api/garmin/sync` and waited for the sync to end.

| Case | How | `POST` | Last sync | Requests | `/api/health` and `/api/garmin/days` |
| --- | --- | --- | --- | --- | --- |
| No key | `GARMIN_PERSONAL_API_KEY` empty in the process environment | 202 | failed, `not_configured`; status `configured: false` | 0 | 200, 200 |
| Rejected key | `GARMIN_API_BASE_URL` pointing to a local stub that answers 401 | 202 | failed, `key_rejected` | 1 (to the stub) | 200, 200 |
| Garmin unavailable | `GARMIN_API_BASE_URL=http://127.0.0.1:9` (connection refused) | 202 | failed, `garmin_unavailable` | 1 (refused) | 200, 200 |

The API kept running in all three cases. Its log reported each failure in one line, with counts and the error code only. For example: `Garmin sync 4 (manual) failed (key_rejected): daily summaries 0 created 0 updated, sleep 0 created 0 updated, activities 0 created 0 updated; 1 request`.

### Garmin client (Part A)

- **Configuration.** `GARMIN_PERSONAL_API_KEY`, `GARMIN_PERSONAL_API_KEY_EXPIRES`, `GARMIN_SYNC_INTERVAL_MINUTES` (default 180, `0` turns it off) and `GARMIN_API_BASE_URL`. Without a key, the source is "not configured" and the API starts normally.
- **Token.** Kept in memory only. It is renewed when less than one hour of it remains, and requested again once after a 401. The key and the token never appear in error messages; a test checks this.
- **Requests.** Daily summaries v2 in chunks of up to 365 days. Sleep in chunks of 31 days. Activities in ascending pages of 100. A single activity's detail is fetched only when its search item lacks a start time. Requests are sequential, 1 s apart, with a 30 s timeout.
- **Mapping.** Tolerates missing and null fields. Values out of range are dropped, never stored. Placeholder sleep rows (`calendarDate` null) are skipped. Unknown fields stay in the raw payload.
- **Typed errors.** `not_configured`, `key_rejected` (401/403), `rate_limited` (429), `garmin_unavailable` (5xx or network failure) and `unexpected_response`.

### Data model (Part B)

As recorded in Phase 2:
- Tables `garmin_daily_summary`, `garmin_sleep`, `garmin_activity` and `garmin_sync`, each record with its raw payload (`jsonb`) and `fetched_at`.
- One migration, `20261113150000_garmin_sync`, with check constraints: score 0–100, heart rates 0–300, stress and Body Battery 0–100, non-negative durations, distances and counts, and a range end not before its start.
- Upserts by calendar date or activity id.
- A record counts as updated only when its payload changed. Records are never deleted by a sync.

### Sync (Part C)

- **`SyncGarmin`:**
  - Only one sync runs at a time; a second request gets the running sync.
  - Range: from 2026-04-16 for the first sync, then from the last successful sync's end minus 3 days, to today in Brussels.
  - Each batch is stored as it arrives, through `StoreGarminRecords`, so a failure keeps what was already stored. The log records the trigger, range, counts, requests, outcome and error code.
  - Syncs left running by a stopped process are closed as `interrupted` when the API starts.
- **Scheduler:** the first automatic sync runs 1 minute after start, then every `GARMIN_SYNC_INTERVAL_MINUTES`. It is off without a key, with an interval of 0, in every test and in every run of this task.
- **`GET /api/garmin/status`** returns:
  - `configured`
  - `keyExpiresOn` and `keyDaysLeft`; both null while `.env` has no expiry, which is expected (approved answer 1)
  - `state` (idle or running) and the running sync
  - `lastSync` and `lastSuccessAt`

### API for the screens (Part D)

| Route | Answer |
| --- | --- |
| `GET /api/garmin/status` | status above |
| `POST /api/garmin/sync` | 202 with the started or already running sync |
| `GET /api/garmin/days?from=&to=` | one entry per date (at most 366): the summary fields, the night, the running distance and the number of runs |
| `GET /api/garmin/activities?from=&to=&runs=true` | activities oldest first, with `isRun`, the local date and the pace derived from the speed |
| `GET /api/garmin/running-weeks?from=&to=&through=` | running distance and runs per ISO week, at most 104 weeks, optionally cut at `through` |

The `/api/days` contracts and use cases are unchanged (approved answer 3). The response-precision test now also covers the three Garmin read routes over a year of demo data.

### Screens (Part E)

- **Sync control in the top bar.**
  - Idle: "Synced 12 min ago" (refreshed every 30 s), "Never synced" or "Garmin not set up".
  - Running: "Syncing…" with a spinning icon, the button disabled, and the status polled every 2 s.
  - Error: "Sync failed: Garmin key rejected" and similar short messages, one per error code.
  - Narrow screens: a single icon button whose name carries the status.
  - When a sync finishes, every Garmin query reloads.
- **Key banner.** Shown above the page from 14 days before the expiry: "Your Garmin key expires on 20 Nov 2026. Create a new one in Garmin Connect and update the server."
- **Today:**
  - **KPI row.** Sleep score, Steps and Resting heart rate are added after Weight. Their deltas:
    - Sleep score: "+6 vs 7-day avg".
    - Steps: "+12 % vs last week".
    - Resting heart rate: "−2 vs last month", lower being better.
  - **Day cards.**
    - Sleep: "Score 78 · 7 h 12 min".
    - Run: "8.2 km · 5:22 /km" plus the steps, titled "Run" or "N runs". Without a run, the card is "Activity" with the steps.
    - Heart: "Resting 52 bpm".
    - Any of the three without data: "No Garmin data".
  - **Recap.** A "Running this week" bar: "18.4 of 20 km", "3 runs · 1.6 km left" or "Goal reached".
- **Sleep page.**
  - Average score cards for 7 and 30 nights.
  - Score per night: 30 bars, the latest dark.
  - Sleep duration stacked by stage (deep, REM, light, awake), in hours, with a legend.
- **Activity page.**
  - Running distance per ISO week (12 weeks) with the weekly goal as a limit line.
  - Steps per day (30 days).
  - Recent runs: the 10 latest, with date, distance, duration, pace and average heart rate.
- **Heart page.**
  - Resting heart rate over 90 days (line).
  - Average stress per day and Body Battery range per day (floating bars), over 30 days.
- **Empty state.** A page without data shows the hatched surface with "No Garmin data yet. Sync Garmin to import it."
- **Formats** (style layer, with tests): "7 h 12 min", "5:22 /km", "8.2 km", "850 m", "9,842 steps", "52 bpm", "Synced 12 min ago", "20 Nov 2027".

### Small fixes (Part F)

- `visual-reference.md`: the Layout sentence reads "titled by a small Onest label in the muted colour", checked programmatically.
- Time ranges: `formatTimeRange` gives "19:30–23:45", with an en dash and no spaces, covered by tests. Every test and style-guide sample was updated. The screenshots show "19:30–23:45".

### Demo and test data (Part G)

- **Garmin data for every demo day**, from 2025-10-20 to today:
  - 390 daily summaries and 390 nights.
  - 143 runs, on Tuesdays, Thursdays and Sundays, plus Fridays at 50 % during the last five weeks.
  - Last five weeks: 3 to 4 runs a week, the Sunday long run reaching 10 km.
  - Resting heart rate and pace improve; sleep score, stress and Body Battery are worse after an evening out.
- **How it is written.** Through `StoreGarminRecords`, the same use case the sync uses. A separate seed keeps the manual demo data unchanged.
- **`db:seed`.** It now counts Garmin records and syncs as data to replace, clears them, and prints a Garmin line. `db:reset` drops the whole database, so it removes the Garmin data like the rest.
- **Integration tests:**
  - upserts, created against updated
  - the 3-day overlap, checked on the requested ranges
  - no duplicates after a revised sync
  - the sync log: start, finish, latest, latest finished, latest succeeded, interrupted
  - a failure keeping stored records
  - the demo Garmin data passing every check constraint
- **Fixtures.** Written by hand from the documented shapes, with invented values.

### Screenshots

In `docs/reports/0012-garmin-sync/`. Taken with headless Microsoft Edge 157 (`EdgeCore\157.0.4341.46`) against `lifeos_test` seeded with the demo data. The API used a fake key and a local stub instead of Garmin.

| File | Content |
| --- | --- |
| `today-1920.png` | Today, 1920×1080 viewport, full page |
| `sleep-1920.png` | Sleep, 1920×1080 viewport, full page |
| `activity-1920.png` | Activity, 1920×1080 viewport, full page |
| `heart-1920.png` | Heart, 1920×1080 viewport, full page |
| `sync-idle.png`, `sync-running.png`, `sync-error.png` | Top bar at 2×: "Synced 12 min ago"; "Syncing…" with the disabled button; "Sync failed: Garmin key rejected" |
| `key-banner-1920.png` | Today with the banner; `GARMIN_PERSONAL_API_KEY_EXPIRES=2026-11-20` was set in the process environment only |
| `today-mobile.png`, `activity-mobile.png` | 390×844, full page |

### Style guide

- **Formats:** duration, pace, both distance forms, steps, heart rate, day-month-year, time range and time ago.
- **Charts:** stacked bars with their legend, and floating range bars.
- **Components:** `SyncControl` in idle, running and error, and compact in idle and error.
- **Banners:** `AlertBanner` with the key expiry message.
- **Samples:** the empty texts now read "No Garmin data" and "No Garmin data yet. Sync Garmin to import it.".
- **Tokens:** the chart tokens list shows the four new stack shades.

The style-literal guard passes, and `routes.test.tsx` checks the new chart samples.

### Documents

Compared programmatically with the spec:

- ADR-0015 is identical to its block.
- The ADR-0004 status line is exactly "Status: Superseded by ADR-0015.", and it is the only status line.
- `architecture.md` has exactly "Garmin data arrives through the Personal API (ADR-0015)." and "Garmin HTTP" in the Infrastructure row.
- The spec ends with the plan approval.

### Security and other criteria

- **Secrets.** A scan of the 540 text files of the repository found neither the key nor any JWT-shaped string. Logs print counts, error codes and error class names only. The key is read only from the environment. Tokens live only in memory.
- **Personal data.** Live Garmin records went to `lifeos_test` only. The demo seeding replaced them, and `lifeos_test` was then emptied: 0 rows in every table. This report shows counts and field names only.
- **Comments:** none in hand-written files. A scan for `//` and `/*` only matches an `Accept: */*` header, a regular expression and a glob pattern.
- **Git:** no Git command was run.
- **Dependencies:** no new dependency. No `package.json` and no lockfile changed. The client uses the built-in `fetch`.
- **Tool references:** no instruction file addressed to development tools, and no file mentions the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint` and `npx prettier --write`.
- Verification, with Node.js scripts outside the repository:
  - API: `node dist/main.js` in `apps/api`, with `API_PORT=3100`, `DATABASE_URL` pointing to `lifeos_test` and `GARMIN_SYNC_INTERVAL_MINUTES=0`.
  - Web: the Vite server on port 5174 with `--strictPort` in `apps/web`, with `API_PORT=3100`.
  - Live sync and status reading over HTTP; only non-secret fields were printed.
  - A local 401 stub on port 3199 for the rejected key and the screenshots.
  - Seeding `lifeos_test` with the built demo seeding, and emptying it at the end.
  - Headless Edge driven through its DevTools protocol on port 9333, with focus emulation so status polling runs.
- At the end:
  - `lifeos_test` was emptied: no day, goal, Garmin record or sync.
  - My processes were stopped; nothing listens on 3100, 3199, 5174 or 9333.
  - The web server on 5173 was not touched. Its process id differed at the end of the task (28272) from the start (17048); I did not start or stop it. Nothing listens on 3000.
  - The database containers are running.

## Changes

### Documents

- `docs/specs/0012-garmin-sync.md` (verbatim, with the approval).
- `docs/decisions/ADR-0004-garmin-manual-export.md` (status line) and `ADR-0015-garmin-personal-api-sync.md` (new).
- `docs/architecture.md` and `docs/design/visual-reference.md`.
- `README.md`: a Garmin section (variables, sync rules, routes) and the demo data line.
- `.env.example`: the three Garmin variable names, without values.

### Contracts

- `packages/contracts/src/garmin/garmin.ts` and its spec, exported from `index.ts`: status, sync, days, activities and running weeks.

### API

- **Domain** (`domain/garmin`):
  - Modules: records, sync types, local date-time, values and bounds, runs and pace, sync range and chunks, key expiry, running distance and weeks, Garmin day.
  - `domain/calendar/local-day.ts`: `instantOfLocalTime`.
  - Specs for all of the above.
- **Application** (`application/garmin`):
  - Ports: source, record repository, sync log.
  - Use cases: `sync-garmin.ts`, `store-garmin-records.ts`, `get-garmin-status.ts`, `list-garmin-days.ts`, `list-garmin-activities.ts`, `list-running-weeks.ts`, `sync-schedule.ts`.
  - Specs for the use cases.
- **Application** (`application/demo`): `demo-garmin.ts` and its spec. Changes to `generate-demo-data.ts`, `demo-data-seeding.ts`, `demo-data-summary.ts` and their specs.
- **Infrastructure** (`infrastructure/garmin`):
  - Client: `garmin-http.ts`, `garmin-token-source.ts`, `garmin-personal-api-client.ts`, `garmin-mapping.ts`, `json-reader.ts`, `create-garmin-source.ts`.
  - Specs and `garmin-sync.integration.spec.ts`.
- **Infrastructure** (`infrastructure/database`):
  - `prisma-garmin-record-repository.ts`, `prisma-garmin-sync-log.ts`, `same-json.ts`, `local-date-time-column.ts`.
  - `prisma-garmin-repositories.integration.spec.ts` and `demo-garmin.integration.spec.ts`.
  - Prisma schema and the migration.
- **Interface:**
  - `configuration/garmin-configuration.ts` and its spec; `configuration.module.ts`.
  - `garmin/garmin.controller.ts`, `garmin-response.ts`, `garmin-sync-scheduler.ts`, `garmin-sync-logging.ts` and `garmin.module.ts`, with the controller and scheduler specs.
  - `repository/repository.module.ts`, `app.module.ts`, `validation/contract-pipes.ts`, `demo/demo-data-database.ts`.
  - `garmin-contracts-agreement.spec.ts`; `response-precision.spec.ts` and `health/health.controller.spec.ts` updated.
- **Scripts:** `demo-seed.ts` (Garmin summary line and the replacement question) and its spec.
- **Tests:**
  - `test/garmin-fixtures/*.json`, `fake-garmin.ts`, `fake-garmin-records.ts`, `fake-garmin-sync-log.ts`, `scripted-garmin-source.ts`, `garmin-records.ts`.
  - `start-test-api.ts` gives tests no key, an interval of 0 and in-memory Garmin stores.
  - `integration/test-database.ts` empties the Garmin tables.

### Web

- **Style:**
  - Formats in `format/quantities.ts` (durations, pace, distances, kilometres, steps, heart rate, count changes, the en dash time range) and `format/date-time.ts` (day-month-year, time ago), with tests.
  - Tokens `chart.stackStrongest`, `stackStrong`, `stackSoft`, `stackSoftest` and `opacities.chartActive`, with tests.
- **UI:**
  - `SyncControl` and its test.
  - Bar chart: stacked segments and range bars (`bar-chart-model.ts`, `BarChart.tsx`, `charts.module.css`), with geometry tests.
  - `ChartLegend`.
  - Exports of `useNarrowViewport` and the new types.
- **Data:** `endpoints/garmin-endpoints.ts`, `queries/garmin-queries.ts`, Garmin query keys, and the status poll interval option in `createDataClient`.
- **Features:**
  - `garmin/` (sync view, sync control, key banner, current time), with tests.
  - `today/`: `garmin-kpis.ts`, day cards, running bar, `TodayPage.tsx`, with tests.
  - `areas/`:
    - New: `SleepPage`, `ActivityPage`, `HeartPage`, `GarminEmptyState` and their view-models, with tests.
    - Deleted: `GarminPage.tsx`.
    - `AreaPage.tsx` routes the three Garmin areas to the new pages.
  - `style-guide/` samples.
- **App:** `AppLayout.tsx` (sync control and banner) and `garmin-sync.test.tsx`.
- **Test helpers:** `test/fake-garmin-api.ts`; `fake-api.ts` delegates `/garmin/*` to it.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Spec, ADRs, architecture, visual reference |
| 1 | Contracts, domain, style formats, en dash |
| 2 | Prisma models, migration, repositories, sync log |
| 3 | Garmin client (found complete after the context reset) |
| 4 | Configuration, sync and read use cases, scheduler, routes |
| 5 | Web data layer, sync control, key banner |
| 6 | Today, Sleep, Activity and Heart, charts, style guide |
| 7 | Demo Garmin data, shared store use case, README |
| 8 | Verification, live sync, simulations, screenshots, report |

## Deviations

1. **Reconstructed progress.** After the context reset, the progress file named Phase 3 as the next step, but Phase 3 was already complete. Its tests, lint and format passed, so it was recorded and not redone. The phase list after Phase 3 was not stored anywhere, so Phases 4 to 8 were defined from the spec and written into the progress file.
2. **Live request count.** The count before the reset is unknown and was taken as 15. 13 requests were made in this session, 28 in all.
3. **Heart rate.** Resting, minimum and maximum heart rate are stored, with no daily average (approved answer 2). The raw payload keeps everything else.
4. **`GARMIN_API_BASE_URL`.** This variable was added to point the client at another server. It defaults to the Garmin server and is used for the "Garmin unavailable" and "rejected key" simulations and the screenshots. It is not listed in `.env.example`.
5. **Invalid configuration.** An invalid `GARMIN_PERSONAL_API_KEY_EXPIRES` or `GARMIN_SYNC_INTERVAL_MINUTES` stops the API at start with a clear message, like an invalid `API_PORT`.
6. **Past expiry.** Once the expiry date has passed, the banner reads "Your Garmin key expired on …" instead of "expires on". The rest of the message is unchanged.
7. **KPI comparisons.**
   - Sleep score: the average of the 7 nights before.
   - Steps: the daily average of the 7 days before, in percent ("vs last week").
   - Resting heart rate: the average of the 30 days before ("vs last month").
8. **Error code for non-Garmin failures.** The spec's error codes cover Garmin only. A failure that does not come from Garmin, such as the database, is recorded as `unexpected_response`; the log names its error class. Syncs left running by a stopped process are recorded with the extra code `interrupted`.
9. **Sync response.** `POST /api/garmin/sync` answers 202 at once with the started sync, and the web app polls the status. A second request gets the running sync, also with 202.
10. **Charts and tokens.**
    - Sleep stages and Body Battery needed two additions to the bar chart: stacked segments and floating ranges.
    - Four neutral stack shades and a hover opacity were added as tokens.
    - Stages are drawn in hours so the axis has round ticks.
11. **Today layout.** The KPI row has seven cards (Weight, Sleep score, Steps, Resting heart rate, Alcohol, Streak, Mood · Energy), so it wraps below about 1500 px. The day cards keep their order, with the three Garmin cards last. The Today layout was not otherwise rebuilt.
12. **Demo range.** The demo Garmin data covers the whole demo range, starting before the real history start of 2026-04-16. It comes from its own seed, so the manual demo data is unchanged.
13. **Test location.** The app-level sync test lives in `src/app`, because a features test may not import the app layer.
14. **Headless polling.** The screenshots needed focus emulation in headless Edge: the data library pauses its status polling while the window is unfocused. A user who clicks the button has the window focused.

## Proposals for later specs

- A sync history view: the last syncs with their counts and errors.
- Back-off and retry when Garmin answers 429 (no limit is documented today).
- Read more values from the stored raw payloads without re-importing: HRV, respiration, sleep stress, splits.
- Dark-theme values for the four new stack shades.
- A run detail view, from the activity detail endpoint.
- Compare steps with the same weekday of the previous week instead of the daily average.

## Open questions

1. Is "vs last week" for steps meant as the daily average of the previous 7 days (as built) or the same weekday a week earlier?
2. Should the KPI row keep seven cards, or should Streak or Mood · Energy leave it to keep one row on 1440 px screens?
3. Is "Your Garmin key expired on …" the right wording once the date has passed?
