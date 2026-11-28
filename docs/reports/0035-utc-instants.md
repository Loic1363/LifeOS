# Report 0035 — Instants in UTC: the database session time zone and a one-time correction

## Status

Complete on the development side. The six acceptance criteria are met on this PC. The live check ran on a local production stack: project `lifeos-utccheck` on port 8092, its data folder inside the Docker Desktop VM, versions 0.1.0, 0.2.1 and 0.2.2, and a fake GitHub releases server. Nothing ran on the Raspberry Pi or on GitHub. Read these first:

- **Before you start your API.**
  - There is one new migration, `20261128140000_instant_correction`: run `npm run db:migrate`. `lifeos_test` already has it.
  - No npm dependency was added and nothing changes in `.env`.
  - In development nothing else changes: the correction and the new start-up guard only exist in the production images.
- **Your processes and data.**
  - At 03:40 nothing listened on 4000 and Docker was running. At 14:00 Docker Desktop was stopped: I started it and ran `npm run db:up`. Both are still running.
  - `lifeos` was read twice with `pg_dump`, read-only, into scratch databases that I dropped. It was not modified. Port 4000 was never queried and `.env` was never opened.
  - `lifeos_test` was emptied by the integration tests. The check stack, its folders, the locally tagged images, the scratch containers and the scratch databases were removed.
- **One thing differs from the approved plan (Deviation 1).** The plan said that a doubt makes `migrate` fail. The live check showed that the updater of 0.2.1, which performs this update on the Pi, cannot roll back after a failed `migrate` (Finding 1). A doubt is now signalled another way, which that updater handles: `migrate` says why and ends normally, and the API of 0.2.2 refuses to start on a database without a recorded decision. Checked live: the update fails and LifeOS is back on 0.2.1 with its backup in 24 seconds.
- **Finding 1 needs your decision.** With the updater of 0.2.1, and of 0.2.2 since this task did not touch it, any update whose `migrate` ends with an error restores the backup but leaves LifeOS unreachable until `lifeos up -d` is typed on the Pi. It is not caused by this task and I did not fix it (Open question 1).
- **Imported values, as you decided.** Garmin sleep and activity instants become exact from their payloads. Every other value imported from the PC keeps the one or two hours it has been shown late on the Pi since the move; drink times are among them if they still exist there.

`docs/reports/0035-progress.md` was updated after each phase. It is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Saturday 28 November 2026, after the last code change. Nothing listened on port 4000.

| Command | When | Result |
| --- | --- | --- |
| `npm run test:integration` | 14:52 to 14:54 | 29 files / 342 tests |
| `npm run build` | 14:54 | passes |
| `npm run lint` | 14:54 to 14:55 | passes, no error and no warning |
| `npm run format:check` | 14:55 | passes |
| `npm run test` (with `TZ=Europe/Brussels`, as in CI) | 14:55 to 14:56 | contracts 25 files / 377 tests, api 237 / 3657 and 2 skipped, web 143 / 2894, updater 9 / 185, release 1 / 18 |

`format:check` was run again after this report was written. The two skipped API tests are the ones that cannot run on Windows (Report 0032).

| Moment | contracts | api | web | updater | release | integration |
| --- | --- | --- | --- | --- | --- | --- |
| Start of the task (Report 0034, follow-up 1) | 25 / 377 | 233 / 3625 | 143 / 2894 | 9 / 185 | 1 / 18 | 27 / 316 |
| Phases 1 and 2, session and correction, 14:16 | — | 235 / 3650 | — | — | — | new spec alone: 23 |
| Phase 4, the start-up guard, 14:45 | — | new specs pass alone | — | — | — | new specs alone: 26 |
| End, 14:56 | 25 / 377 | 237 / 3657 | 143 / 2894 | 9 / 185 | 1 / 18 | 29 / 342 |

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | The report states the mechanism with the experiment results, and the column list with each column's fate | Met. "The mechanism" and "Every column" below. |
| 2 | On a database built like the Pi's, with winter and summer rows, the correction makes every instant exact; a second run changes nothing; a database always in UTC is left unchanged | Met, with the rule you chose for imported values. Integration tests on scratch databases given the Brussels zone: every instant written through such sessions is exact after the correction, in winter, in summer and in the repeated hour; Garmin instants are exact also inside the skipped hour; a second run leaves the hash of every table equal; a UTC database keeps the hash of every table, and only the decision row is added. Two limits, both in "Read this": the skipped hour for non-Garmin values, and imported values. |
| 3 | After the fix, instants written by the API and by the database itself are exact on both kinds of installation, including the skipped and repeated hours | Met. Experiments on a real Brussels server and integration tests on both kinds: ten instants stored and read exactly, a column default and `now()` read exactly, a drink in the first hour of the log day accepted. |
| 4 | 0.2.2 installed from 0.2.1 through the interface on data shifted like the Pi's; the correction runs once; the drinks, the timer, the fresh start date and its undo deadline show the same local times; a rollback to 0.2.1 restores the pre-update backup | Met. "The live check" below. |
| 5 | `ideas.md` has the four entries | Met. Four bullets under "Later". |
| 6 | Build, lint, format:check, test and test:integration pass; real counts | Met. See "Checks". |

### The mechanism

The Prisma adapter (`@prisma/adapter-pg` 7.10.1) writes an instant as UTC wall-clock text without an offset: `2026-11-27T23:56:02Z` is sent as `2026-11-27 23:56:02`. PostgreSQL reads a text without an offset in the time zone of the session. On reading, PostgreSQL prints the value in the session's zone with its offset (`23:56:02+01`), and the adapter replaces that offset by `+00:00` without converting. Both steps are only right when the session runs in UTC.

In the production stack the session zone is `Europe/Brussels`: the container of PostgreSQL has `TZ=Europe/Brussels`, so `initdb` wrote `timezone = 'Europe/Brussels'` into `postgresql.conf`. The development container has no `TZ` and got `Etc/UTC`.

Experiments on two scratch PostgreSQL 18.6 containers, one like the Pi and one like development, with the client of 0.2.1 and the real schema:

| Case, Brussels server, client of 0.2.1 | Sent | Stored | Read back |
| --- | --- | --- | --- |
| Winter | 27 Nov 23:56:02 UTC | 22:56:02 UTC, 1 h early | exact |
| Summer | 15 Jul 21:10 UTC | 19:10 UTC, 2 h early | exact |
| Skipped hour, 29 Mar 2026 | 02:00 and 02:30 UTC | 01:00 and 01:30 UTC | 03:00 and 03:30 UTC, 1 h late |
| Just after it | 03:00 and 03:30 UTC | 01:00 and 01:30 UTC, the same values as the line above | exact |
| Repeated hour, 25 Oct 2026 | 00:30, 01:30, 02:00, 02:30, 03:00 UTC | 2 h, 2 h, 1 h, 1 h, 1 h early | exact |
| `created_at`, `updated_at` | sent by the client, not by the column default | 1 h early | exact |
| A column default used by raw SQL, `now()` | — | exact | 1 h late; a summer value 2 h late |
| `_prisma_migrations` | written by the schema engine with the database clock | exact | not read as instants |
| `timestamp without time zone`, `date` | as text | as sent | exact |
| A drink at 05:30 local, the first hour of its log day | 04:30 UTC | refused by the check `drink_time_within_log_day` | — |
| A dump of a UTC database loaded on this server | — | exact | 1 h late, 2 h for summer values |

- **UTC server:** every case is exact.
- **With the UTC session of this task:** every case is exact on both servers, the skipped hour, the database's own values and the 05:30 drink included.
- **The formula** `(value AT TIME ZONE 'Europe/Brussels') AT TIME ZONE 'UTC'` turns a stored value into what 0.2.1 read. For a value written through a Brussels session that is the exact instant, except in the skipped hour. Applied twice it moves values again, so the correction is recorded.
- **Other session routes, all tested on the Brussels server:** `PGTZ=UTC` for `psql` and `pg_dump`, `options=-c%20TimeZone%3DUTC` in the address for the schema engine of Prisma and for `pg`.

**What the Pi's database holds.** It was built by importing the PC's database, written in UTC, and then written by the Pi's API. The read-only copy of `lifeos` holds 3293 instants in 66 columns, all exact, the newest written on 19 November at 19:32 UTC: 23 drink times, 204 sleeps of which 178 in summer time, 8 runs, 30 sync records. On the Pi those are exact in the database and read late; what the Pi's API wrote is early in the database and read exactly.

### Every column

The schema has 73 `timestamptz` columns, 3 `timestamp` columns and 32 `date` columns. No column has the type `time`, `timetz` or `interval`, and there is no trigger. Every other column holds a number, a text, a flag, a list, JSON or bytes and is not affected.

**Who writes instants**

| Writer | What it writes | How |
| --- | --- | --- |
| The API, through Prisma | Every `timestamptz` column of the application tables, `created_at` and `updated_at` included | Text without an offset, read in the session's zone: affected up to 0.2.1 |
| Column defaults (`CURRENT_TIMESTAMP`) | Only rows inserted by raw SQL: the rows the migrations create (`calendar`, `gym_exercise`, `app_settings`, `profile`, `files_lock`) | The database clock: exact |
| `files:reset-password` | `files_lock.updated_at` | `CURRENT_TIMESTAMP`: exact |
| Prisma migrate | `_prisma_migrations` | The database clock: exact |
| Backup, restore, import, export | Copy every value with its offset | Change nothing |
| The demo seeding (`db:seed`) | Through the API's client; refuses production | As the API |

**The 73 `timestamptz` columns and their fate in the correction**

| Table | Columns | Fate |
| --- | --- | --- |
| `app_settings`, `calendar`, `calendar_event`, `day_log`, `files_lock`, `goals`, `gym_exercise`, `gym_routine`, `gym_workout`, `learning_book`, `learning_reading_progress`, `learning_sense`, `learning_viewing`, `learning_word`, `profile` | `created_at`, `updated_at` | As read |
| `files_quick_access`, `learning_cover`, `learning_sighting`, `learning_word_audio`, `milestone_achievement_tier`, `milestone_coin_entry`, `milestone_daily_xp`, `milestone_level_up`, `milestone_mission`, `milestone_trait_week`, `person`, `profile_photo` | `created_at` | As read |
| `drink_time` | `drunk_at` | As read |
| `files_lock_failure` | `locked_until`, `updated_at` | As read |
| `files_session` | `created_at`, `expires_at` | As read |
| `fresh_start` | `performed_at`, `backup_created_at` | As read; `backup_created_at` is then checked against the name of the backup |
| `garmin_activity` | `start_utc` | Rebuilt from the payload (`startTimeGMT`, otherwise `beginTimestamp`) |
| `garmin_activity` | `fetched_at`, `created_at`, `updated_at` | As read |
| `garmin_daily_summary` | `fetched_at`, `created_at`, `updated_at` | As read: its payload holds no instant that a column stores |
| `garmin_sleep` | `start_utc`, `end_utc` | Rebuilt from the payload (`sleepStartTimestampGMT`, `sleepEndTimestampGMT`) |
| `garmin_sleep` | `fetched_at`, `created_at`, `updated_at` | As read |
| `garmin_sync` | `started_at`, `finished_at` | As read |
| `learning_series` | `refreshed_at`, `created_at`, `updated_at` | As read |
| `milestone_coin_shown` | `shown_at` | As read |
| `milestone_reward_state` | `history_granted_at` | As read |
| `tracking_start` | `reset_at` | As read |
| `_prisma_migrations` | `started_at`, `finished_at`, `rolled_back_at` | Untouched |
| `instant_correction` | `decided_at` | Untouched: written by this version with the database clock |

That is 66 columns as read, 3 rebuilt and 4 untouched. The list is `apps/api/scripts/operations/instant-columns.ts`; an integration test fails when the database holds a `timestamptz` column without a rule, and the correction itself stops in that case.

**Not affected, and unchanged by the correction** (a test compares them before and after):

- The 3 `timestamp` columns, local wall times of Garmin: `garmin_sleep.start_local`, `garmin_sleep.end_local`, `garmin_activity.start_local`.
- The 32 `date` columns, calendar days: `day_log.date`; `day_date` of `drink_serving`, `drink_time` and `outing`; `goals.target_weight_date` and `plan_start_date`; `garmin_daily_summary.date`, `garmin_sleep.date`, `garmin_activity.local_date`, `garmin_sync.range_from` and `range_to`; `calendar_event.start_date`, `end_date` and `recurrence_until`; `learning_series.premiered` and `ended`, `learning_episode.air_date`, `learning_book.finished_on`; `log_day` of `learning_viewing`, `learning_reading_progress`, `learning_sighting` and `gym_workout`; `milestone_daily_xp.date`, `milestone_achievement_tier.unlocked_on`, `milestone_level_up.reached_on`, `milestone_trait_week.week_start`, `milestone_coin_entry.earned_on`, `milestone_mission.period_start`, `milestone_reward_state.missions_start`; `profile.birth_date`; `tracking_start.start_date`, `fresh_start.start_date`.

### Read this

- **Imported values other than Garmin instants keep their offset.** On the Pi, a drink entered on the PC at 21:10 has been shown at 22:10 since the move and still is after the update; the database now holds 22:10 too. Entering the time again sets it right. The same holds for every `created_at`, `updated_at`, sync time and the like that came from the PC. Of these, the ones I know LifeOS shows are drink times.
- **Garmin sleeps and runs become exact**, imported or not. The web only sorts runs by that instant and shows their local wall time, so nothing visible moves.
- **The skipped hour.** A non-Garmin value written by 0.2.1 between 02:00 and 03:00 UTC on the last Sunday of March was already stored as another instant, so it stays one hour late. The Pi was installed in November, so it holds none.
- **A first installation from a PC export under 0.2.2 or later** would have its exact imported values moved, because a development database carries no decision row and the Pi's sessions would look like Brussels ones. It does not concern your installation. It is Proposal 3.
- **Database-written values.** `files_lock.updated_at`, if you set the Files password with the command of the runbook, is exact on the Pi and is moved one hour later by the correction. It is shown nowhere.

### The live check

The data folder sat inside the Docker Desktop VM (`/opt/lifeos-utc`), at the same path for the "host shell" container and for the updater, as on the Pi. The stack ran with `TZ=Europe/Brussels`.

**Data shifted like the Pi's**

| Step | Result |
| --- | --- |
| 0.1.0 started; the demo dump, written in UTC, restored; Files password set; `install-updater.sh 0.2.1` | 0.2.1 runs with its updater. The imported values are exact in the database, as on the Pi |
| Two exact drink times added on 21 November (20:10 and 21:05 UTC), as an import holds them | 0.2.1 reads them as 21:10 and 22:05 UTC, one hour late |
| 180 sleeps given the payload fields of a real sync; 4 sleeps and 1 run rewritten through the API client of 0.2.1 | 2 winter sleeps stored 1 h early, 2 summer sleeps and the run 2 h early |
| Fresh start of all five categories from the interface | Stored as 12:25:06 UTC; the name of its backup says 13:25:06 |
| A drink at 05:30 local through 0.2.1 | Refused, HTTP 500 |
| Two beers through 0.2.1, at 12:35 and 14:26 local | Stored as 10:35 and 12:26 UTC |

**The update**

| Step | Result |
| --- | --- |
| 0.2.1 → 0.2.2 from Settings → Versions, with the Files password | 30 s |
| The log of `migrate` | The backup before the migration, the migration, then the correction: 4265 values changed in one transaction. `drink_time.drunk_at` 2, `fresh_start` 2, `garmin_sleep.start_utc` and `end_utc` 4 each from the payload with 176 already exact and 224 without the payload field changed as read, `garmin_activity.start_utc` 1 with 148 already exact |
| The database after | Drinks at 11:35 and 13:26 UTC, fresh start at 13:25:06 UTC, every sleep with a payload and every run equal to its payload; default zone of `lifeos` UTC; one decision row |
| Sessions ended | 0. Compose had stopped `api`, `backup` and `proxy` of 0.2.1 one second before `migrate` started (container events 13:27:40 to 13:27:41 UTC) |
| What LifeOS shows, before and after | The same: "Last drink at 14:26", the timer counting from 14:26, "LifeOS counts from Sat 28 Nov 2026", "You can undo it until 5 Dec 2026, 14:25". The API answers the same drink times, stretch start and fresh start |
| Garmin runs | 79 of 80 run starts are answered 2 h earlier than by 0.2.1, now exact; the one rewritten through 0.2.1 is unchanged |
| A drink at 05:30 local through 0.2.2 | Accepted |
| The stack started again | `Instants: already corrected on 2026-11-28T13:27:42.567Z; nothing to do.` |

**Fresh start, rollback and a doubt**

| Step | Result |
| --- | --- |
| Undo of the reset from the interface, under 0.2.2 | 13 s. The pre-reset backup, taken under 0.2.1, was restored and corrected at the start that followed (5722 values). The two imported drink times read 21:10 and 22:05 UTC, as 0.2.1 read them; sleeps and runs exact |
| Back to 0.2.1 from the interface | 29 s. The pre-update backup was restored: migration level 18, no `instant_correction`, default zone Europe/Brussels again, every value stored and read as before the update |
| A doubt, first attempt: `migrate` ending with an error | The correction changed nothing and said why. The updater of 0.2.1 restored the backup, then failed its own rollback: the proxy stayed stopped (Finding 1) |
| A doubt, with Deviation 1 | "Version 0.2.2 failed and LifeOS went back to 0.2.1" in 24 s: backup restored, the replaced database dropped, 0.2.1 healthy. The details of the operation hold the line of `migrate` |
| The value set right, 0.2.2 installed again from the interface | 30 s, 4265 values changed, same screens as before |

The doubt was made by moving `fresh_start.backup_created_at` one hour, so that it no longer agreed with the name of its backup.

**On a copy of your archive.** I also ran the correction on a read-only copy of `lifeos` given the Brussels zone, after rewriting 13 sleeps and 1 run and adding 1 drink the way the Pi writes: 2907 values changed, all 204 sleeps and 8 runs equal to the archive afterwards, and no payload differing by anything else than 0, 1 or 2 hours. The 24 drink times read as before the correction; the 23 imported ones are one hour later than in the archive, as decided.

### Your answers, as built

| Point | What was built |
| --- | --- |
| Answer 1, Garmin | `garmin_sleep.start_utc`, `garmin_sleep.end_utc` and `garmin_activity.start_utc` are set to what the payload of each row says, with the mapping code of the sync itself, whatever wrote the row. All three columns are checked before anything is written; a difference other than 0, 1 or 2 hours stops the correction. A row whose payload lacks the field is corrected as read, and the log counts them per column |
| Answer 1, the rest | 66 columns as read. The fresh start cross-check runs inside the transaction, after the changes |
| Answer 2 | Imported drink times keep their offset; stated in "Read this" and in the runbook |
| Answer 3 | The transaction runs `ALTER DATABASE … SET timezone TO 'UTC'` for the database of `DATABASE_URL` only, and ends the other sessions of that database only, once before the commit and once after. The row records `database_time_zone` and `sessions_ended`. The address option and `PGTZ` stay |
| Answer 4 | A zone that is neither UTC nor Europe/Brussels stops with the reason in the log, and the update rolls back |

### Screenshots

In `docs/reports/0035-utc-instants/`, at 1920 and 390 px unless noted:

| File | What |
| --- | --- |
| `today-before`, `today-after` | Today with the alcohol-free timer, under 0.2.1 and under 0.2.2 |
| `drinks-before`, `drinks-after` | The Drinks page |
| `last-drink-before`, `last-drink-after` | The entry panel with "Last drink at 14:26" |
| `fresh-start-before`, `fresh-start-after` | The fresh start with its undo deadline |
| `status-before`, `status-after` | System status |
| `install-0.2.2-dialog`, `-progress`, `-result` (1920) | The installation of 0.2.2 |
| `versions-after` | Settings → Versions on 0.2.2 |
| `undo-progress`, `undo-result` (1920) | The undo of the reset under 0.2.2 |
| `back-0.2.1-progress`, `back-0.2.1-result` (1920), `versions-after-back` | The return to 0.2.1 |
| `doubt-update-progress`, `doubt-update-result`, `doubt-update-notice` (1920) | The update stopped by a doubt, with Deviation 1 |
| `finding-failed-rollback-with-0.2.1-updater` (1920) | Finding 1 as LifeOS shows it |

### What was built

| Part | Where |
| --- | --- |
| B, the session | `infrastructure/database/utc-session` (`withUtcSession`), used by `create-prisma-client`, `prisma.config.ts`, `reset-files-password`, `reset-database` and the creation of a test database; `PGTZ=UTC` in `scripts/operations/postgres-client`. `infra/compose.prod.yaml` is unchanged |
| C, the record | Migration `20261128140000_instant_correction`, model `InstantCorrection`: one row at most with when, `corrected` or `not_needed`, the zone found, the default zone given to the database, the sessions ended, the counts per column |
| C, the correction | `scripts/operations/instant-columns` (the inventory), `instant-correction-rules` (the zone decision, the SQL, the payload comparison, the log lines), `instant-correction` (`settleInstants`), called by `migrate-on-start` after the migrations at every start |
| C, the guard | `application/instants/settled-instants`, `infrastructure/database/prisma-instants-settlement-probe`, `interface/instants/instants-guard`, called first in `main.ts` |
| C, restores | `restore-backup` says when a restored backup predates the correction |
| D | `docs/ideas.md` |
| Documents | `docs/architecture.md` ("Instants and the database session"), `docs/operations/raspberry-pi.md` ("Instants in UTC", the `migrate` row, the fresh start note) |

**How the correction decides**

1. A decision row exists: nothing to do.
2. The database held no table before the migrations: `not_needed`.
3. Otherwise one session is opened without asking for a time zone, as 0.2.1 opened its own, and its zone is read. UTC: `not_needed`. Europe/Brussels: the correction. Anything else: a doubt.
4. A doubt also comes from a `timestamptz` column without a rule, a rule without its column, a Garmin payload off by something else than 0, 1 or 2 hours, a fresh start whose backup time does not agree with the name of its backup once corrected, or any constraint the changes would break.

**Fresh start and backups**

- An undo under 0.2.2 restores a pre-reset backup taken under 0.2.1; it is corrected at the start that follows, and the 7 days still count from the reset (seen live).
- A backup taken under 0.2.2 carries the decision row and is never corrected again.
- Going back to 0.2.1 restores the pre-update backup, whose values match that version (seen live).
- A restore from the command line is followed by `lifeos up -d`, which runs `migrate` first.

## Deviations

**What differs from the approved plan**

1. **A doubt no longer makes `migrate` fail.** `migrate` prints the reason, records nothing and ends normally. The API of the production image then refuses to start while `instant_correction` holds no decision, so the version does not become healthy and the updater rolls back. The reason is Finding 1. Consequences:
   - the failure shown is "The services api (restarting), proxy (created) did not become healthy", and the reason of the doubt is in the details of the operation, among the logs of `migrate`;
   - from 0.2.2 on, the API in production never starts on a database that `migrate` did not settle, for example after a restore followed by `lifeos start api` instead of `lifeos up -d`;
   - when the database cannot be reached at that moment, the API ends and Docker starts it again, where it used to start and report the database as down (Open question 2);
   - in development and in the tests the guard does nothing.

**Choices not spelled out by the spec or the answers**

2. **"Exactly 0, 1 or 2 hours" is read one way only.** A stored Garmin value must be equal to its payload, or 1 or 2 hours earlier. A stored value later than its payload is not explained by the mechanism and stops the correction.
3. **`garmin_daily_summary` has a payload but no column to rebuild.** Its three instants are write moments, corrected as read.
4. **A database created by this version is recorded as `not_needed`** without looking at the server, since all its sessions were in UTC.
5. **On a UTC installation the same cross-checks run before the row is written.** A fresh start or a Garmin instant that contradicts UTC stops there too.
6. **The corrected tables are locked against writers during the transaction**, so that nothing is written between a change and the commit.
7. **"Unchanged" for a UTC database** means every table keeps the hash of its contents; the decision row is the only write, in the new table.
8. **`backup:restore` says that a backup predates the correction only in the production stack**, since development databases carry no decision.
9. **Existing tests whose expected answers changed**, with no assertion removed:
   - `operations.spec`: the environment and the arguments of `psql` gained `PGTZ`;
   - `fresh-start.integration.spec`: 30 kept tables instead of 29, and `instant_correction` is empty in the realistic copy, like `fresh_start`.
10. **Integration specs may now live under `scripts/`** (both vitest configurations), because the correction is an operation script.
11. **Small code moves.** `garmin-mapping` exports `sleepStartUtc`, `sleepEndUtc` and `activityStartUtc`, so that the correction uses the sync's own reading of a payload. The tools image copies `utc-session.ts`, `garmin-mapping.ts` and `json-reader.ts`.
12. **Ideas backlog.** The second entry reads "Sleep: a bedtime plan." without "later", since it sits under "Later"; the fourth says "(requires an ADR)", the wording of the file.
13. **`package.json` still says 0.2.1.** The check images were built with the version as a build argument; `npm run release` stays yours.
14. **My own slips:**
    - a scripted edit of my browser tool lost its backslashes and cost three runs;
    - my first drink of the live check was entered a minute before the reset, so the timer still counted from the reset;
    - the first doubt test left the check stack with its proxy stopped, which is how Finding 1 was found; I started it again by hand.

**Not verified**

15. These were not verified:
    - anything on the Raspberry Pi, the arm64 images, and the real GitHub API;
    - sessions really being ended during an update: Compose had already stopped them, so the live count was 0; the ending itself is covered by an integration test;
    - `files:reset-password` and `db:reset` with their UTC session on a Brussels server: the same address option was tested with `pg`, but the two commands were not run there;
    - real Garmin payloads on the live stack: the demo sleeps have no GMT field, so I added the fields of a real sync to 180 of them; real payloads were checked on the copy of your archive.

## Findings outside this task

1. **The updater cannot roll back after a `migrate` that ends with an error.** Seen live with the updater of 0.2.1. This task did not touch the updater, so 0.2.2 has it too; I did not check 0.2.0.
   - What happens: the updater puts the previous definition back and restores the backup, then starts the previous version. Its health watch looks at once, still sees the failed `migrate` container of the attempt, concludes "The service migrate ended with the exit code 1" and stops the start half-way.
   - The result: the data is restored and the API of the previous version runs, but the proxy is not started, so LifeOS cannot be reached; the replaced database is kept; the operation ends as "Version … failed, and going back to … failed too". `lifeos up -d` on the Pi repairs it.
   - It concerns any future update whose migration fails. This task no longer depends on it (Deviation 1).
2. **On the Pi, a drink between 05:00 and 06:00 cannot be saved with 0.2.1** (between 05:00 and 07:00 in summer time): the value arrives one hour early in the database and breaks the check of the log day. The save answers "Something went wrong". 0.2.2 fixes it.
3. **During an update Compose stops `api`, `backup` and `proxy` before it starts the new `migrate`**, because they depend on it. So no session of the old version is open while the correction runs; the default zone and the ending of sessions that you asked for stay as a second safety.

## Open questions

1. **Finding 1.** Fix the updater's rollback in the next task? The fix is small (judge `migrate` only once it has been started again), but it only helps from the update after the one that brings it.
2. **The guard when the database cannot be reached (Deviation 1).** Keep "the API ends and is started again", or should it start and report the database as down, as before, and only refuse when it can read that no decision exists?

## Proposals for later specs

1. Make the updater judge a service that runs once only after it has started it again, so that a failed migration rolls back cleanly (Finding 1), with a live test of a failing migration.
2. A fixed updater action that starts the stack again, for the cases where LifeOS can still be reached but a service is stopped.
3. Let `data:import` record that an export comes from a UTC database, or let development databases carry the decision row, so that a first installation from a PC export under 0.2.2 or later keeps its exact values. Update "First install" of the runbook at the same time.
4. Show the decision row in System status.
5. Carried over: a fixed action to swap back the database kept aside, a fixed action to remove old images, compiling the updater to JavaScript, a test registry in CI, separate bundles per page, HTTPS, off-site backups.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0035-utc-instants.md`, `docs/architecture.md`, `docs/operations/raspberry-pi.md`, `docs/ideas.md`, this report and its 35 screenshots |
| Infra | `infra/Dockerfile` |
| API, database | Migration `20261128140000_instant_correction`, `prisma/schema.prisma`, `prisma.config.ts` |
| API, application | New `instants/settled-instants.ts` and spec |
| API, infrastructure | New `database/utc-session.ts` and spec, `database/prisma-instants-settlement-probe.ts` and its integration spec. Edited `database/create-prisma-client.ts`, `database/fresh-start-tables.ts`, `garmin/garmin-mapping.ts` |
| API, interface | New `instants/instants-guard.ts` and spec. Edited `main.ts`, `fresh-start/fresh-start.integration.spec.ts` |
| API, scripts | New `operations/instant-columns.ts`, `operations/instant-correction-rules.ts` and spec, `operations/instant-correction.ts` and its integration spec. Edited `migrate-on-start.ts`, `restore-backup.ts`, `reset-database.ts`, `reset-files-password.ts`, `operations/postgres-client.ts`, `operations/database-admin.ts`, `operations/operations.spec.ts` |
| API, tests and configuration | New `test/integration/scratch-database.ts`. Edited `test/integration/create-test-database.ts`, `vitest.config.ts`, `vitest.integration.config.ts` |

No contract, no web code, no updater code and no stack definition changed. No image, no npm dependency and no system software was added.

## Follow-ups

### Follow-up 1, Saturday 28 November 2026: answers to the open questions

All three answers are applied and ship in 0.2.2. Tests A, B and C pass. Read these first:

- **The fix of the updater serves from the update after this one.** The update to 0.2.2 is still performed by the updater of 0.2.1; Deviation 1 covers it. From 0.2.2 on, its updater performs every update, starting with 0.3.0.
- **One addition you did not ask for.** Test B showed that a restored database loses the UTC default the correction gave it, because a restore creates a new database, while its record still says UTC. The start-up step now puts the default back and says so. LifeOS sessions ask for UTC themselves, so nothing was wrong meanwhile.
- **Your processes and data.** Nothing listened on 4000. Docker and the development database are still running. `lifeos` was not read in this follow-up. The check stack, its folders and the locally tagged images were removed.

| Answer | What was done |
| --- | --- |
| 1. Fix Finding 1 now | The updater judges a service only once it was started again since a start began, and restores the backup whenever the migration failed. Finding 1, Open question 1 and Proposal 1 are closed. |
| 2. The guard when the database cannot be reached | The API starts and reports the database as down. It refuses only when it read that `instant_correction` holds no decision. Open question 2 is closed. |
| 3. Ideas | Two bullets under "Technical" in `docs/ideas.md`: the import marker for a first installation from a PC export, and the decision row in System status. Proposals 3 and 4 moved there. |

**What changed in the updater**

- When a start begins, the updater notes the containers as they are (`domain/leftovers`). While `docker compose up` runs, a service counts only once it was started again: its container was replaced, or changed its state or its exit code. That holds for `migrate`, and for `api` and `proxy`, so a failed `migrate` or an `api` that kept stopping in the failed attempt can no longer end a rollback.
- After `up` has returned, every service is judged as it is. A rollback ends with `migrate` completed and `api` and `proxy` healthy on the previous version, or as "needs attention" with the reason, as before.
- A failed migration leaves the migration level as it was, so the rollback used to skip the restore and would have left the failed attempt recorded in the database, which blocks later migrations. The rollback now restores the backup of the operation whenever the failure is a failed migration.
- The container identity stays inside the updater: its protocol with the API is unchanged, so a 0.2.1 API and a 0.2.2 updater still understand each other during a handover.

**Test A, unit tests of the updater**

- `domain/leftovers.spec.ts` (6 tests), `application/failed-migration.spec.ts` (7 tests), one more case in `update-plan.spec.ts`. The test double of the stack now models container replacement, a migration that fails, and a number of polls that still see the old containers.
- The cases: a rollback after a failed `migrate` while the failed container is still there for five polls; the services at the end of that rollback; the same when the container is replaced at once; the restore although the level did not move; a rollback whose own migration fails, which ends as needing attention with both reasons; an `api` of the attempt that keeps restarting for five polls; and a normal update that does not take the healthy containers of the version before for the new one.
- With the fix switched off, three of these tests fail; I checked that, then switched it back on.

**Test B, live on a local production stack** (project `lifeos-utccheck`, port 8092, `TZ=Europe/Brussels`)

| Step | Result |
| --- | --- |
| 0.1.0 started, demo data restored, `install-updater.sh 0.2.2` | 0.2.2 runs with the fixed updater; the correction ran (5928 values) |
| Update from Settings → Versions to 0.2.3, a check version whose migration creates a table and then divides by zero | "Version 0.2.3 failed and LifeOS went back to 0.2.2" in 24 s, by itself |
| The operation | Rolled back; failure "The service migrate ended with the exit code 1."; the `pre-update` backup of the operation restored; the replaced database dropped; every rollback step done |
| The stack after | `/api/health` answers 0.2.2 through the proxy; `api`, `proxy`, `postgres` and `updater` healthy, `backup` running, `migrate` ended with 0 |
| The data after | All 47 tables have the same row count and the same hash as before the update (compared in a UTC session); no unfinished row in `_prisma_migrations`; the table of the failed migration does not exist |
| System status | "All 6 services run as they should"; the last update is listed as a point to watch with its reason |
| The stack started again | `Instants: this database was restored or copied since its correction and had Europe/Brussels as its default time zone again; it is UTC again.` |
| Update from the interface to 0.2.4, the same code without the failing migration | Installed in 29 s, every step done, the updater handed over to 0.2.4 |

**Test C, the guard**

| Case | Unit and integration tests | Live, on the same stack |
| --- | --- | --- |
| The database cannot be reached | The probe answers "unreadable" for an address that does not answer; the guard lets the API start | `postgres` stopped, `api` restarted: one warning line, the API listens, `/api/health` answers `"database":"down"`; `"up"` once `postgres` is back |
| No decision is recorded | The probe answers "unsettled" without the table and with an empty table; the guard refuses | The row deleted, `api` restarted: it refused eight times in a row with "The instants of this database are not settled…" and answered nothing |
| A decision is recorded | The probe answers "settled"; the guard lets the API start | `lifeos up -d`: `migrate` recorded a decision and the API started |

**Read this**

- **After a refusal, `lifeos up -d` can print "dependency failed to start: container … api is unhealthy"** while the API becomes healthy a few seconds later, once `migrate` has recorded its decision. Seen once in test C. `lifeos ps` or the health address tells the real state.
- **The guard reads the record once, at start.** An API that started while the database could not be reached does not check again when the database comes back. In the stack the API only starts after `migrate`, so this needs a database that fails exactly between the two.
- **The decision recorded in test C was "not needed"**, because I had deleted the row of an already corrected database, whose default zone was UTC. That is an artefact of the test, not something an installation meets.

**Existing tests whose expected answers changed**, with no assertion removed:

- `infrastructure.spec` of the updater: a listed service gained its container identity.
- `updater-service.spec`: the three hand-written services of the time-limit test gained a container identity. The build found the missing field; the tests themselves passed.
- `settled-instants.spec` and `instants-guard.spec`, written earlier in this task, now cover three answers instead of two.

**Checks**

Run from the repository root between 15:18 and 15:21, after the last change, nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes; run again after this section was written |
| `npm run test` (with `TZ=Europe/Brussels`) | contracts 25 files / 377 tests, api 237 / 3659 and 2 skipped, web 143 / 2894, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 29 files / 344 tests |

| Moment | api | updater | integration |
| --- | --- | --- | --- |
| End of the report | 237 / 3657 | 9 / 185 | 29 / 342 |
| End of this follow-up | 237 / 3659 | 11 / 199 | 29 / 344 |

**Not verified**

- Anything on the Raspberry Pi, and the arm64 images.
- A container that Compose starts again without replacing it and that fails the same way twice: covered by the rule and its unit tests, not seen live, since Compose replaced every container in the checks.
- A rollback interrupted by a restart of the updater, after this change: the existing unit tests pass, no live run.

**My own slips**

- The first full build failed on a missing field in an existing test of the updater; I had run the tests and the lint of the workspace, but not its build, before the live check. The images of the live check do not hold test files, so the check stands.
- My first comparison of the tables after the rollback differed, because the restored database printed its instants in another zone; I compared again in a UTC session.
- The first try to install 0.2.4 came within the minute during which LifeOS keeps the list of releases; the second try found it.

**Screenshots** added to `docs/reports/0035-utc-instants/`, now 44 files:

| File | What |
| --- | --- |
| `failing-migration-dialog`, `-progress`, `-result`, `-notice` (1920) | The update to the check version whose migration fails, and how it ended |
| `failing-migration-status` (1920 and 390) | System status after it |
| `failing-migration-versions` (1920 and 390) | Settings → Versions with the operation in the history |
| `normal-update-after-fix-result` (1920) | The normal update with the fixed updater |

**Files**

| Area | Files |
| --- | --- |
| Updater | New `src/domain/leftovers.ts` and spec, `src/application/failed-migration.spec.ts`. Edited `src/application/{operation-run,ports,updater-service}.ts`, `src/domain/update-plan.ts` and spec, `src/infrastructure/docker-stack.ts`, `src/infrastructure/infrastructure.spec.ts`, `src/application/updater-service.spec.ts`, `test/fakes.ts` |
| API | Edited `src/main.ts`, `src/application/instants/settled-instants.ts` and spec, `src/infrastructure/database/prisma-instants-settlement-probe.ts` and its integration spec, `src/interface/instants/instants-guard.ts` and spec, `scripts/operations/instant-correction.ts` and its integration spec |
| Documents | `docs/specs/0035-utc-instants.md` (this message added), `docs/ideas.md`, `docs/architecture.md`, `docs/operations/raspberry-pi.md`, `docs/operations/releases.md`, this report and 9 screenshots |

No contract, no web code and no stack definition changed. No npm dependency and no system software was added.
