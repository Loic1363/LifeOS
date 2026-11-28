# Report 0034 — Fresh start: reset chosen statistics, complete the weight history, update screen fixes

## Status

Complete on the development side. The ten acceptance criteria are met on this PC, with two points that need your decision (Open questions 1 and 2). The live check ran on a local production stack: project `lifeos-freshcheck` on port 8091, its data folder inside the Docker Desktop VM, versions 0.1.0, 0.2.0 and 0.2.1, and a fake GitHub releases server. Nothing ran on the Raspberry Pi or on GitHub. Read these first:

- **Before you start your API.**
  - There is one new migration, `20261127230000_fresh_start`: run `npm run db:migrate` (or let `db:seed` apply it to `lifeos_test`).
  - No npm dependency was added and nothing changes in `.env`.
  - In development a fresh start is refused, because it needs the updater: the section says so.
- **Your processes and data.**
  - When I started at 23:50 on Friday 27 November, nothing listened on 4000, 4100, 5173, 5174, 5432, 8090 or 8091. Docker Desktop was stopped: I started it and ran `npm run db:up`. Both are still running.
  - `lifeos` was read once with `pg_dump`, into a scratch database that I dropped afterwards. It was not modified. Port 4000 was never queried and `.env` was never opened.
  - `lifeos_test` was seeded and then emptied by the integration tests. The check stack, its folders, the locally tagged images and the scratch databases were removed at the end.
- **One rule changed after the live check (Deviation 1).** With milestones counting from the start date itself, the reward chest opened seconds after the reset, with four rewards earned from what the day already held. Milestones restarted by a fresh start now count from the day after it. The score, the streaks and the alcohol-free timer still count from the day of the fresh start.
- **The score does not start near zero (Deviation 2).** On the demo data it was 191 out of 1000 on the first day, because three Health criteria judge the days that have data.
- **A finding outside this task (Finding 1).** In the production stack, an instant written by the API is stored one hour early in the database and read back exactly as written. Nothing in LifeOS shows a wrong time, except for one hour a year. It exists since 0.1.0.

`docs/reports/0034-progress.md` was updated after each phase. It is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Saturday 28 November 2026 between 01:08 and 01:13, after the last code change. Nothing listened on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` (with `TZ=Europe/Brussels`, as in CI) | contracts 25 files / 377 tests, api 233 / 3617 and 2 skipped, web 143 / 2894, updater 9 / 185, release 1 / 18 |
| `npm run test:integration` | 27 files / 314 tests |

The two skipped API tests are the ones that cannot run on Windows (Report 0032).

| Moment | contracts | api | web | updater | release | integration |
| --- | --- | --- | --- | --- | --- | --- |
| Start of the task (Report 0033, last follow-up) | 24 / 365 | 227 / 3504 | 140 / 2846 | 7 / 133 | 1 / 18 | 26 / 291 |
| Phase 1, contracts, 23:55 | 25 / 377 | — | — | — | — | — |
| Phase 3, API, 00:20 | — | 233 / 3613 | — | — | — | 27 / 314 |
| Phase 4, updater, 00:25 | — | — | — | 9 / 185 | — | — |
| Phase 5, web, 00:45 | — | — | 143 / 2894 | — | — | — |
| End, 01:13 | 25 / 377 | 233 / 3617 | 143 / 2894 | 9 / 185 | 1 / 18 | 27 / 314 |

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Every table classified; a reset of all categories leaves every kept table byte-for-byte unchanged on a realistic copy | Met. `fresh-start-tables.ts` gives a fate to each of the 46 tables, and an integration test fails when the database holds a table without one. On demo data with every table filled, the 29 kept tables have the same row count and the same hash of their contents before and after. On a read-only copy of `lifeos`: 29 kept tables, 703 rows, none changed; 976 rows of statistics removed; the 266 recorded weights intact. Same result on the live stack. |
| 2 | After a reset, score and milestones start from the start date; a never-reset installation computes exactly as before | Met, with Deviation 1 for the milestones. No test of the score or of the milestones was changed, and a test compares the score with and without the new code on an installation that never reset. Deviation 3 lists the other tests whose expected answers gained a field. |
| 3 | Weight completion fills every missing day, keeps real entries, ends at the entered weight, fluctuates, is deterministic, marks estimates; a later real entry replaces an estimate | Met. 15 domain tests and the database tests. Live: 11 days estimated between 15 and 27 November, from 101.9 kg to 99.4 kg, with rises and falls. |
| 4 | A failure leaves the data unchanged; a pre-reset backup exists before anything is deleted | Met. The use-case tests check the order (password, engine held, backup, transaction) and that a failed backup changes nothing. Three database tests force a failure after the deletions and find all 46 tables unchanged. Live: the backup `…T00-04-41Z-pre-reset` was written before the reset of 00:04:43. |
| 5 | The undo restores within 7 days, is refused after, is refused without the password; the updater still refuses any backup name or database sent by a request | Met. Live: undo in 13 s, all 46 tables identical to before the reset. A name or a database sent to the updater gets 400, no secret 401, another container 403; the API answers 400 to a name and 401 to a wrong password. The refusal after 7 days is covered by tests with a clock, not live. |
| 6 | The four screen fixes visible on desktop and phone | Met. `versions`, `versions-tokens`, `versions-notes-unfolded`, `status-before-reset`, with `before-…-0.2.0` for comparison. |
| 7 | The interface follows the design system and is in the style guide in both themes; the danger zone is clearly separated | Met. New style guide section "Fresh start". No colour, font or size outside the tokens (the style tests pass). |
| 8 | `releases.md` has the numbering rule; ADR-0034 recorded verbatim | Met. Section "Version numbers before 1.0.0". The ADR is the corrected text of your approval; the spec file holds both versions as received. |
| 9 | On a local production stack, 0.2.1 built from this code is installed from 0.2.0 through the interface, then the reset and the undo run from the interface | Met, twice (before and after Deviation 1). |
| 10 | Build, lint, format:check, test and test:integration pass; real counts | Met. See "Checks". |

### The live check

The data folder sat inside the Docker Desktop VM (`/opt/lifeos-fresh`), at the same path for the "host shell" container and for the updater, as on the Pi. The data was the demo data, with the weights of the last 11 days removed and three recent days emptied, to look like your incomplete days.

| Step | Result |
| --- | --- |
| 0.1.0 started, demo data restored, Files password set, `install-updater.sh 0.2.0` | 0.2.0 runs with its updater (00:49) |
| Releases token entered in the 0.2.0 interface; 0.2.1 listed with 7 notes | done |
| 0.2.0 → 0.2.1 from Settings → Versions, with the Files password | 33 s. Migration applied, the updater replaced itself, all six services on 0.2.1 |
| Reset with a wrong password | "The password is not correct", no backup taken |
| Reset of all five categories, today's weight 99.4 kg | 3 s. Backup first, then the reset. 16 tables changed, all of them reset, mixed or written; the 29 kept tables identical |
| After the reset | Level 1, stage 1, 0 coins, no badge, no reward pending. Score 191. Timer "since your fresh start". 11 estimated weights, 19 people kept |
| Undo with the warning and the password | 13 s. All 46 tables identical to before the reset; the database kept aside was dropped; a manual backup of the reset state was taken first |
| Back to 0.2.0 from the interface, 0.2.1 rebuilt with Deviation 1, installed again from the interface | 30 s each. The pre-update backup was restored on the way back |
| Reset and undo again | 3 s and 13 s, same results |

### Your answers, as built

| Point | What was built |
| --- | --- |
| Answer 1 | The updater's allow-list gains `backup:now --kind pre-reset --json`, and its restore accepts a backup name ending in `-pre-update` or `-pre-reset`, into `lifeos` only. Routes `POST /pre-reset-backups`, `GET` and `POST /reset-undo`; their body must be empty. The updater chooses the newest `pre-reset` backup and refuses when busy, when there is none, when it is older than 7 days, or when it comes from a newer migration level. |
| Answer 2 | The 30-day window is unchanged. Today shows "Your score builds up over the 30 days after your fresh start (day N of 30)." under the score, for 30 days. |
| Answer 3 | A save or a clear only forgets the people that this day stopped naming. Live: 19 people kept after the reset. |
| Answer 4 | The timer counts from the moment of the reset and says "since your fresh start"; "Edit last drink" is hidden until a drink exists. The first drink takes over, and the longest stretch then runs from the reset to that drink. |
| Answer 5 | The six ADR numbers of the corrected text match the titles in `docs/decisions`. |
| Answer 6 | The Body weight chart draws a dashed vertical line labelled "Fresh start". Estimated weights are hollow, lighter points, in every period, and the tooltip says "Estimated". |
| Answer 7 | Without an updater the section explains why and "Continue" is disabled; the API answers 503. The use cases are tested with a fake updater. |
| Answer 8 | The pre-release sentence is kept; the new section says the rule applies to full releases. |

### Screenshots

In `docs/reports/0034-fresh-start/`, each at 1920 and 390 px unless noted:

| File | What |
| --- | --- |
| `fresh-start-section` | The danger zone with the five categories and today's weight |
| `fresh-start-confirmation` | The confirmation with RESET and the Files password |
| `fresh-start-result` | "Fresh start done" with the start date and the undo with its deadline |
| `undo-warning` | The warning with the date of the backup |
| `undo-progress`, `undo-result` (1920) | The restore in progress and done |
| `body-30d-after-reset` | The weight chart with estimated points and the "Fresh start" marker |
| `today-after-reset`, `character-after-reset`, `drinks-after-reset` | The fresh state |
| `status-before-reset`, `status-after-reset` | System status: the tightened badge column, and the last fresh start |
| `versions`, `versions-notes-unfolded`, `versions-tokens`, `versions-history` | Installed once, notes folded and unfolded, the full date, the undo in the history |
| `before-versions-0.2.0`, `before-status-0.2.0` | The same screens in 0.2.0, for comparison |
| `install-0.2.1-dialog`, `-progress`, `-result` (1920) | The installation of 0.2.1 from 0.2.0 |
| `style-guide-fresh-start-default`, `-default-dark`, `style-guide-updates-default`, `-default-dark` | The style guide in both themes |

### What was built

| Part | Where |
| --- | --- |
| A, start date | Tables `tracking_start` and `fresh_start`. `domain/fresh-start/counted-history` cuts every counted source; score, score history, milestones, streak, records and timer read it. |
| B, reset | `ResetStatistics`, `MaintenanceGate`, `MilestonesRunner.exclusively`, `prisma-fresh-start-repository` (one transaction), routes under `/api/fresh-start`. |
| C, weight | `domain/weight/weight-completion`, column `day_log.weight_estimated`, the flag on a day and on a logged weight. |
| D, undo | `UndoReset`; updater `reset-undo-plan`, `OperationRun.executeRestore`, the two fixed actions, the three routes; backup kind `pre-reset`, 5 kept. |
| E, interface | `ui/DangerZone`, `ui/OptionList`, `LineChart` soft points and markers, `features/settings/FreshStartSection` and dialogs, System status row, Today line, style guide section. |
| F, fixes | `TextField` width `date`, `ReleaseNotes` fold, the installed text removed, `StatusList` column sized to its widest badge. |
| G and H | `docs/operations/releases.md`, `docs/decisions/ADR-0034-fresh-start-and-tracking-start-date.md`. |
| Documents | `docs/architecture.md` (new section), `README.md`, `docs/operations/raspberry-pi.md` ("Fresh start"). |

The table inventory is in `apps/api/src/infrastructure/database/fresh-start-tables.ts`: 29 tables kept, 13 emptied by a category, `milestone_reward_state` restarted, `day_log` mixed, `tracking_start` and `fresh_start` written.

## Deviations

**Rules that differ from the approved plan**

1. **Restarted milestones count from the day after the fresh start.** The plan said from the start date. Live, that granted a silver badge, a gold badge, a bronze badge and a mission within seconds: last night's sleep, the pages of the day and the weight just entered all belong to the start date. That contradicts "no achievement, zero coins, no reward pending" and "nothing granted for the kept Garmin history", so I took the option that grants less. Consequences:
   - experience, achievements and missions ignore the day of the reset;
   - there is no daily mission on that day ("No mission yet"); the weekly missions of the current week are drawn at once and count from the next day;
   - when the milestones are not among the chosen categories, they keep counting from the start date;
   - the option text says "count again from tomorrow".
2. **The score is not near zero on the first day.** The sleep criterion averages the nights that have a score, the weight criterion judges the plan from the latest weight, and the alcohol criterion judges the logged days. One good night, today's weight and one alcohol-free day gave Health 172. Running, gym, learning and outings do build up over the 30 days. This is how a new installation already behaves; I changed nothing.

**Choices not spelled out by the spec**

3. **Existing tests whose expected answers gained a field.** The new fields are `weightEstimated`, `estimated`, `countedFrom` and `freshStart`, plus the new section and status row in two lists. Touched: four contract specs, `day-log.spec`, the day, weight and stretch controller specs, `operations.spec`, the day repository integration spec, and seven web tests. No assertion was removed.
4. **The start date is empty until the first reset**, rather than stored as the first data day. Empty means "as before", through the same code path.
5. **Estimated days are estimated again at the next reset**, from the latest real weight. The form counts them among the days to estimate.
6. **Vocabulary is cut per sense.** A new meaning of a word met before the start counts as a new sense for the score, and as a learned word for the "words learned" achievement.
7. **A season or a series counts as watched** only when all its episodes were viewed since the start.
8. **Weight comparisons.** The Body header and the entry panel compare with the last real weigh-in. "This week" on Today still comes from the weekly figures, whose starting point can be an estimate (−1.3 kg in the live check).
9. **Insight sentences of the weight chart ignore estimates**, so that no record or streak is announced on an estimated day.
10. **A category left unchecked keeps its data**, but the score and the streaks still count from today. A reset with no category only moves the start date and completes the weights.
11. **Only the latest reset can be undone.** After an undo the updater would still accept the same backup for 7 days, but LifeOS no longer holds a reset, so the API refuses (409, seen live).
12. **When LifeOS is not healthy after the restore**, the undo ends as "Needs attention" and names the database kept aside. The updater has no fixed action to swap databases back. When the restore itself fails, LifeOS is started again unchanged.
13. **When the updater is older than LifeOS** (a failed handover), the API says so instead of failing: the backup route does not exist there.
14. **`npm run db:seed` forgets fresh starts** and estimated weights, like the other tables it empties.
15. **One new size token**, `--size-field-date`, added to the list of new tokens in the theme test. The route tests list the new style guide section.
16. **`package.json` still says 0.2.0.** The 0.2.1 check images were built with the version as a build argument; `npm run release` stays yours.
17. **My own slips:**
    - a scripted edit of mine stopped half way and left the Today page without the build-up line; two new tests caught it;
    - five expectations of mine were wrong;
    - the first load of the demo data used the import command, which 0.1.0 refuses once its tables exist; I used the restore command instead.

**Not verified**

18. These were not verified:
    - anything on the Raspberry Pi, the arm64 images, and the real GitHub API;
    - the refusal after 7 days on the live stack (tests with a clock only);
    - an undo whose restore fails, and an undo interrupted by a restart of the updater (unit tests only);
    - the "Estimated weight" note of the entry panel and of the weight tile in a screenshot (tests only).

## Findings outside this task

1. **Instants are shifted by the time zone of PostgreSQL.** In the production stack PostgreSQL runs in `Europe/Brussels`. A probe in the API container showed that an instant sent as 23:56:02 UTC is stored as 23:56:02+01, one hour early, and read back as 23:56:02 UTC. The round trip is exact, so drink times, the timer and the undo deadline are right. Two things are off: a value the database writes itself with `now()` reads one hour late, and an instant inside the hour skipped in March (02:00 to 03:00 UTC on the last Sunday) would come back one hour late. A row written by the 0.2.0 API shows the same shift, so it predates this task. The development database runs in UTC, which is why no test sees it.

## Open questions

1. **Milestones from the next day (Deviation 1).** Keep it, or count the day of the fresh start too and accept a chest right after the reset?
2. **First-day score (Deviation 2).** Leave it, or should sleep, weight and alcohol also build up over the 30 days after a fresh start? That would change those three rules for a new installation too.
3. **Time zone (Finding 1).** Fix it in a later task? The fix is small (the API talks to PostgreSQL in UTC), but the instants already stored on the Pi must be shifted once, which needs its own spec and a backup.
4. **"This week" weight change (Deviation 8).** Should it skip estimates as well?

## Proposals for later specs

1. Make the API's database session run in UTC, with a one-time correction of the stored instants (Finding 1).
2. Let "this week" on Today and the week recap skip estimated weights (Deviation 8).
3. A fixed updater action that swaps back the database kept aside when LifeOS is not healthy after a restore (Deviation 12).
4. Carried over: a fixed action to remove old images, compiling the updater to JavaScript, a test registry in CI, separate bundles per page, HTTPS, off-site backups.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0034-fresh-start.md`, `docs/decisions/ADR-0034-fresh-start-and-tracking-start-date.md`, `docs/architecture.md`, `docs/operations/{releases,raspberry-pi}.md`, `README.md`, this report and its 45 screenshots |
| Contracts | New `src/fresh-start/fresh-start.ts` and spec. Edited `about/about.ts`, `updates/{operations,updater-protocol,system-status}.ts`, `day/day.ts`, `weight/weight.ts`, `drinks/alcohol-free-stretch.ts`, `common/error.ts`, `index.ts`, and four specs |
| API, database | Migration `20261127230000_fresh_start`, `prisma/schema.prisma` |
| API, domain | New `numbers/{seeded-random,fnv1a}.ts` (moved), `weight/{weight-fluctuation,weight-completion}.ts`, `fresh-start/{reset-categories,fresh-start-record,undo-window,score-build-up,counted-history}.ts`, three specs. Edited `day/{day-log,alcohol-free-stretch}.ts`, `weight/logged-weight.ts`, `score/{evolution-score,weight-criterion}.ts`, `milestones/{life-history,milestone-records,character,reward-records}.ts`, `milestones/missions/mission-draw.ts`, `backups/{backup-name,backup-retention}.ts` |
| API, application | New `fresh-start/{tracking-start-reader,fresh-start-repository,maintenance-gate,reset-statistics,undo-reset,get-fresh-start}.ts`, two specs. Edited `score/{get-score,list-score-history}.ts`, `milestones/{run-milestones,get-milestones,milestones-runner}.ts`, `day-log/{replace-day,get-streak}.ts`, `records/get-records.ts`, `drinks/get-alcohol-free-stretch.ts`, `insights/get-area-insights.ts`, `updates/{updates-ports,updates-error,manage-updates,get-system-status}.ts`, `demo/{demo-weight,demo-data-seeding}.ts` and six demo imports |
| API, infrastructure | New `database/{prisma-fresh-start-repository,fresh-start-tables}.ts`. Edited `database/prisma-day-log-repository.ts`, `updates/http-updater-client.ts` |
| API, interface | New `fresh-start/{fresh-start.module,fresh-start.controller,fresh-start-response}.ts`, `fresh-start.controller.spec.ts`, `fresh-start.integration.spec.ts`. Edited `app.module.ts`, `repository/repository.module.ts`, the modules of score, milestones, day, drinks, records and updates, `updates/updates-response.ts`, `day/{day-input,day-response}.ts`, `weight/weight-response.ts`, `drinks/alcohol-free-stretch-response.ts`, `validation/{contract-pipes,api-exception.filter}.ts`, `demo/demo-data-database.ts` |
| API, tests and scripts | New `test/fake-fresh-start-repository.ts`. Edited `test/{fake-updates,fake-day-log-repository,start-test-api}.ts`, `test/integration/test-database.ts`, `scripts/backup-now.ts`, `scripts/operations/operations.spec.ts`, and five specs for their expected answers |
| Updater | New `domain/reset-undo-plan.ts` and spec, `application/reset-undo.spec.ts`. Edited `domain/{docker-commands,operation-record}.ts`, `application/{ports,operation-run,updater-service}.ts`, `infrastructure/docker-stack.ts`, `interface/server.ts`, `test/fakes.ts`, two specs |
| Web | New `data/endpoints/fresh-start-endpoints.ts`, `data/queries/fresh-start-queries.ts`, `data/calendar/tracked-periods.ts` and test, `ui/DangerZone`, `ui/OptionList`, `features/settings/{FreshStartSection,FreshStartDialogs}.tsx`, `fresh-start-view.ts`, `fresh-start-samples.ts`, `fresh-start-details.test.tsx`, `features/style-guide/FreshStartSection.tsx`, `app/fresh-start.test.tsx`. Edited `ui/charts/{line-chart-model.ts,LineChart.tsx,charts.module.css}`, `ui/{TextField,StatusList,HeroCard}`, `ui/index.ts`, `style/tokens/scale.ts`, `style/themes.test.ts`, `data/index.ts`, `data/queries/{query-keys,saved-day,weight-history}.ts`, `features/updates/{updates-view,system-status-view,release-notes}.ts`, `ReleaseNotes.tsx`, `VersionsPage.tsx`, `OperationProgress.tsx`, `update-samples.ts`, `updates.module.css`, `features/settings/{SettingsPage.tsx,about-view.ts,settings.module.css}`, `features/today/{TodayPage.tsx,hero.ts,alcohol-free.ts,AlcoholFreeTimer.tsx,day-tiles.ts,today.module.css}`, `features/areas/{body-view.ts,BodyPage.tsx,DrinksPage.tsx}`, `features/gym/GymPage.tsx`, `features/daily-entry/{day-draft.ts,EntryPanel.tsx}`, `features/style-guide/{guide-sections,UpdatesSection}.tsx`, `test/{fake-api,fake-updates-api}.ts`, and seven tests for their fixtures |

No image, no npm dependency and no system software was added.

## Follow-ups

### Follow-up 1, Saturday 28 November 2026: answers to the open questions

| Question | Your answer | What was done |
| --- | --- | --- |
| 1. Milestones from the next day | Keep Deviation 1 | Nothing to change. |
| 2. First-day score | Keep Deviation 2, no rule changes | Nothing to change. |
| 3. Time zone | Its own task, version 0.2.2 | Added to `docs/ideas.md` under "Technical": the finding, then the task (the API's database session in UTC, and a one-time, backed-up correction of the instants already stored). |
| 4. "This week" and the week recap | Skip estimated weights, like the Body header | Done in the API, with tests. Deviation 8 and Proposal 2 are closed. |

**What changed for answer 4**

- The weekly figures (`domain/goals/weekly-progress`) now measure a weight change between real weigh-ins only: the start is the last real weigh-in before the span, the end is the last real weigh-in inside it. This covers "This week" on Today's Weight card, the week's weight progress and the comparison with the previous week.
- The weight before the loaded days (`findLatestWeightBefore`) ignores estimates too.
- The "Weight journey" bar of the week recap, and "Remaining" on Body, end at the last real weigh-in (`findLastRealWeight`, new on the day repository). This only differs from before when the newest weight is an estimate, which happens when the real weights after it are cleared.
- No contract and no web code changed. A week without any estimate answers exactly as before (a test compares the two).

**Read this**

- A week that only holds estimates now shows no change, instead of a change between two estimates.
- After a fresh start, "this week" covers everything since the last real weigh-in before the week, as it already did after a gap in the weigh-ins. On the data of the live check it would read 2.5 kg down (101.9 kg to 99.4 kg) where the check showed 1.3 kg. I computed this from those figures; I did not run the stack again.
- Not changed, because not asked: the plan status, the trend and the next threshold still read every weight, estimates included, as decided for the chart.

**Checks**

Run from the repository root between 02:04 and 02:10, nothing listening on port 4000. Build, lint and format:check were run again after the last edit.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` (with `TZ=Europe/Brussels`) | contracts 25 files / 377 tests, api 233 / 3625 and 2 skipped, web 143 / 2894, updater 9 / 185, release 1 / 18 |
| `npm run test:integration` | 27 files / 316 tests |

Ten tests were added: five in `weekly-progress.spec`, two in `goals.controller.spec`, one in `weight.controller.spec` (API 3617 to 3625), and two in `prisma-day-log-repository.integration.spec` (integration 314 to 316). No existing test was changed.

**Not verified:** the new figures on a running stack or in a screenshot; tests only.

**Files:** `apps/api/src/domain/goals/weekly-progress.ts` and spec, `apps/api/src/application/day-log/day-log-repository.ts`, `apps/api/src/application/weight/get-weight-plan.ts`, `apps/api/src/infrastructure/database/prisma-day-log-repository.ts` and its integration spec, `apps/api/test/fake-day-log-repository.ts`, `apps/api/src/interface/goals/goals.controller.spec.ts`, `apps/api/src/interface/weight/weight.controller.spec.ts`, `docs/architecture.md`, `docs/ideas.md`, this report.
