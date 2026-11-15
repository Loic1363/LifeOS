# Report 0023 — Learning score and social outings

## Status

Complete. The nine acceptance criteria are met. Five things to read first:

- **Your API is stopped and `lifeos` does not have the migration yet.** Run `npm run db:migrate`, then `npm run dev:api`. Do not start the API before migrating: the day, score, goals and calendar routes now read the new tables and columns.
- **I stopped your API at your request.** `npm run dev:api` was listening on port 4000 when the task started (root process 7896, watcher 30556, API process 20736). At 14:19 I ended that process tree only. Your terminal and your web server on 5173 (30124) were left alone; the web server is still running and already serves the new pages.
- **`lifeos` holds no evening out.** The spec says it does. It holds 262 days, 0 evenings out and 3 "stayed in" answers (13, 14 and 15 November), each on a day with other content. On `lifeos` the migration will therefore create no outing, drop those three answers and delete no day. The shopping afternoon of 13 November is a calendar event, not an evening; it is untouched.
- **After the migration your Social pillar starts at 0** until outings are logged, and Learning counts what `lifeos` holds (1 viewing, 2 senses, no reading entry).
- **The interface says "meanings" where the spec says "senses"**, as the vocabulary screens already do. See Open questions 1.

`lifeos` was not modified: the same row counts and the same nine migrations at 14:20 and at 15:02.

`docs/reports/0023-progress.md` was updated after each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Sunday 15 November 2026 between 14:59 and 15:02, after the last change; the integration tests ran last.

| Command                    | Result                                                        |
| -------------------------- | ------------------------------------------------------------- |
| `npm run build`            | passes                                                        |
| `npm run lint`             | passes, no error and no warning                               |
| `npm run format:check`     | passes                                                        |
| `npm run test`             | contracts 15 files / 210 tests, api 100 / 1667, web 74 / 1634 |
| `npm run test:integration` | 12 files / 167 tests                                          |

| Moment                          | contracts | api                | web       | integration |
| ------------------------------- | --------- | ------------------ | --------- | ----------- |
| Start of the task (Report 0022) | 14 / 196  | 93 / 1554          | 71 / 1571 | 10 / 137    |
| After Phase 1                   | 15 / 210  | domain only 52 / 926 | not run | not run     |
| After Phases 2 and 3            | 15 / 210  | 100 / 1667         | not run   | 12 / 167    |
| After Phases 4 to 6             | not run   | not run            | 74 / 1634 | not run     |
| End                             | 15 / 210  | 100 / 1667         | 74 / 1634 | 12 / 167    |

The production script is 875.01 kB (263.09 kB gzipped) and the stylesheet 131.75 kB.

### Outings (Part A, ADR-0024)

- **Model.** Tables `outing` (log day, position, description, start minute, end minute), `person` (name, normalised name, unique) and `outing_person`. An end past midnight is a minute above 1439, as the evening stored it. Check constraints: a description that is not blank, a start from 00:00 to 23:59, an end only with a start, an end after its start and at most 24 hours later, positions 0 to 19 for outings and 0 to 11 for people.
- **A day holds any number of outings**, up to 20, each with at most 12 people. They belong to the log day they start on. A day that holds an outing is a logged day.
- **Times.** Start and end are optional. An end earlier than the start is on the next calendar day; the client sends no flag, and the answer carries `endsNextDay`. An end without a start is refused ("an end time needs a start time"), and so is an end equal to the start ("must differ from the start").
- **People.** Names are matched after removing case, accents and extra spaces. The first spelling entered is kept and answered: "zoe" typed after "Zoé" is answered "Zoé". A name typed twice on an outing is kept once. A person named on no outing any more is deleted when a day is saved or cleared.
- **"Stayed in" is gone.** The four evening columns of `day_log` and their five constraints are removed.
- **Routes.**

| Route | Answer |
| --- | --- |
| `GET`, `PUT /api/days/:date` | the day with `outings` (description, `start`, `end`, `endsNextDay`, `people`); `eveningOut` is refused with a 400 |
| `GET /api/days?from=&to=` | each summary carries `outings` in place of the five evening fields |
| `GET /api/people` | the known people (`id`, `name`), in name order |
| `GET /api/people/seen?date=` | `from`, `to` and each person with a number of outings over the 30 days ending on that day (default: the log day), most seen first, then by name |
| `GET /api/calendar/calendars`, `occurrences` | source key `outings` named "Outings"; occurrence kind `outing`, one per outing |

- **Calendar.** Each outing shows on its time range; an outing without times is an all-day item of its day; an outing with a start only is open-ended, as before. The switch column is renamed `includes_outings` with its value kept.
- **Timer fallback (ADR-0019).** A drink without a recorded time uses the latest end among the outings of its day, otherwise the end of the day. Its existing tests are adapted and two cases are added (several outings in any order, an outing ending after midnight against a later start).

### Migration and conversion proof (Part A 5)

Migration `20261115150000_outings_and_weekly_targets`, one file:

1. creates `outing`, `person` and `outing_person` with their indexes, foreign keys and check constraints;
2. inserts one outing per evening out: same day, position 0, same description, start and end;
3. drops the five evening constraints and the four evening columns of `day_log`;
4. deletes the day rows left with nothing at all (no weight, mood, energy, memo, drink or outing);
5. renames `calendar.includes_evenings_out` to `includes_outings`;
6. adds `weekly_english_episodes`, `weekly_pages_read`, `weekly_new_senses` and `weekly_outings` to `goals`, with range checks.

**Proof on `lifeos_test`** (14:36:15 to 14:36:34, script and log kept outside the repository), run before any integration test:

| Step | Result |
| --- | --- |
| `lifeos_test` before | nine migrations, no day row |
| `lifeos` read, read-only session | 262 days, 0 evenings out, 3 "stayed in": 2026-11-13, 2026-11-14, 2026-11-15 |
| Copy of the evening columns of the 262 days | evenings out, "stayed in" and day count identical to `lifeos` |
| `prisma migrate deploy` | applied `20261115150000_outings_and_weekly_targets`, no error |
| Outings after | 0 rows, identical to the 0 evenings out before (count, descriptions, times) |
| "Stayed in" | the three answers are gone with the columns; their three days are still there |
| Day rows | 262, none deleted |
| Columns | no `evening_*` column left; `includes_outings` present; the four goal columns present |
| `prisma migrate diff` against the schema | no difference |
| Cleanup | the 262 copied rows deleted; `lifeos_test` back to no day row |
| `lifeos` read again | nine migrations, 262 days, four evening columns, no `outing` table, the same three "stayed in" |

The copy carried the date and the evening columns only. To predict which rows step 4 would delete, a copied day whose `lifeos` row holds other content received a fixed marker text as its memo, computed in the read-only session; no weight, mood, memo or drink of yours was copied.

Because the real copy holds no evening out, the conversion itself is proven by **the migration test** (`outings-migration.integration.spec.ts`). It builds the earlier schema in a scratch schema of `lifeos_test` from the nine earlier migration files, runs the real migration file and drops the scratch schema. Ten cases:

- four evenings out (same day, ending after midnight, without times, with a start only) become four outings with identical day, description, start and end;
- each converted outing is first on its day and has no people;
- evenings spent in are dropped and the rest of their day is kept;
- a day that only held an evening spent in is deleted, and no other day;
- the other fields of the days are identical before and after;
- the evening columns and constraints are gone;
- the calendar switch is renamed with its value kept (true and false);
- the goals keep their values and gain four empty targets;
- an empty database migrates;
- a day can then hold several outings, and two at the same position are refused.

### Score (Part B, ADR-0023)

- **Weekly-capped rule**, one domain module (`domain/score/weekly-capped`). For each ISO week that touches the 30-day window: target = weekly target × days in the window ÷ 7, counted = min(count, target). The criterion earns its maximum × min(1, sum of counted ÷ sum of targets), rounded per criterion as before.
- **Example** with 2 outings a week over the window ending Sunday 15 November 2026 (17 October to 15 November: a 2-day edge week, then four full weeks; total target 8.57):

| Outings | Counted | Points of 300 |
| --- | --- | --- |
| none | 0 | 0 |
| one in a full week | 1 | 35 |
| two in each full week | 8 | 280 |
| the same plus one in the edge week | 8.57 | 300 |
| eight in a single week | 2 | 70 |

- **Learning, 300 points.**
  - English episodes, 120: every viewing with English audio on its log day, rewatches included, 5 a week.
  - Reading, 120: pages derived per book from its previous entry, all books, 100 a week. A book's first entry counts its page number, as ADR-0021 derives it; the weekly cap limits it.
  - Vocabulary, 60: each sense counts on the log day of its earliest sighting, 30 a week. A second sighting of a sense is not a new sense; a sense without any sighting counts nowhere.
- **Social, 300 points:** outings, several on a day each counting, 2 a week.
- **Targets are goals.** `weeklyEnglishEpisodes` (1 to 50), `weeklyPagesRead` (1 to 2000), `weeklyNewSenses` (1 to 500) and `weeklyOutings` (1 to 14), empty by default; empty means 5, 100, 30 and 2.
- **Answer.** The criteria are `englishEpisodes`, `reading`, `vocabulary` and `outings` (`evenings` is gone). Each carries `count`, `weeklyTarget`, `cappedCount` and `windowTarget`.
- **History.** `GET /api/score/history` computes each ISO week with the new rules and the current targets; no stored value exists to convert.
- Health and its four criteria are unchanged; the total stays out of 1000.

### Interface (Part C)

- **Entry panel, "Outings" card.** One row per outing (description, time range, people in plain text). Clicking a row opens its inline form: description, start and end as `TimeField`, and the people field. "Add outing" appends an outing with its form open and the description focused. Edits save with the day, automatically. "Remove" asks "Remove this outing?" in place, with "Cancel" and "Remove". The summary reads "2 outings · Clara, Sarah, Romain, Zoe", "1 outing" or "No outing".
- **People field.** One plain text input of comma-separated names. A list under it suggests the known names for the name being typed, matched without case or accents; arrows move, Enter or Tab accepts, Escape closes. On focus after a comma it offers the known names not yet in the field, six at most.
- **Held back in the browser:** a new outing without a description is not sent and shows "Add a description to save the outing"; an end without a start shows "Add a start time to save the end"; an end equal to the start shows "Must differ from the start". "Ends next day" appears when the end is earlier than the start.
- **Today.** The Learning pillar shows its points and "English, reading, vocabulary"; its hover panel lists the three criteria with points and counts. Social reads "Outings" and lists its criterion the same way. The Social day card lists one line per outing, or "No outing".
- **Social page.** "People seen · last 30 days" as plain rows ("Romain · 4"), then "Outings · last 90 days" with the date, the description, the time range and the people. One column at every width.
- **Edit goals.** A "Learning" section (English episodes a week, pages read a week, new words and meanings a week) and a "Social" section (outings a week), each field with "Suggested: N" while empty.
- **Calendar.** The switch of the calendar panel reads "Outings"; items keep the social colour.

### Live check (test database, demo data)

Built API on port 4100 and Vite on 5174 against `lifeos_test`, seeded with `npm run db:seed -- lifeos_test` (369 days, 16 calendar events, The Office with 43 viewings, 4 books, 26 words), without a Garmin key. Sunday 15 November 2026, between 14:51 and 14:58.

On the API:

| Step | Result |
| --- | --- |
| Score of the seeded data | 852: Health 367, Learning 220 (episodes 120, reading 92, vocabulary 8), Social 265 |
| `PUT` 14 November with three outings | 200: "Shopping at Rive Gauche" 13:00–16:00 with Romain, "Date at the botanical garden" without times, "Bar with friends" 22:00–01:30 with `endsNextDay` true |
| `GET` 15 November afterwards | holds none of them: the outing ending at 01:30 stays on 14 November |
| `PUT` 15 November with "zoe", " ROMAIN ", "Sarah" | answered "Zoe", "Romain", "Sarah": the stored spellings of the demo data, each person once in `GET /api/people` |
| End without start, end equal to start, blank description, `eveningOut` | 400 each, with the messages above |
| `GET /api/people/seen` | 17 October to 15 November, "Romain 5", "Clara 3", "Sarah 3", "Zoe 2", then people seen once |
| Sources of the calendars | `belgianHolidays`, `runs`, `outings` named "Outings" |
| Occurrences of 14 and 15 November | the untimed outing as an all-day item; 13:00 to 16:00; 22:00 on the 14th to 01:30 on the 15th; 10:00 to 11:00 |
| "Outings" switched off on the only calendar | kinds `event` and `run` only; `outing` back once switched on |
| Timer, today's beer without a time: outings ending 12:30 and 11:00, one without times | current stretch starts at 12:30 (11:30 UTC) |
| Only the outing ending 11:00 | starts at 11:00 |
| No outing, or an outing without an end | end of the day, as before |

In the page (headless Edge 157, one navigation entry at the end, so no reload):

- "Log outings" on the Social card opened the panel on the Outings card, which read "1 outing · Clara, Sarah".
- "Add outing" focused the description. I typed "Shopping at Rive Gauche", 1300 and 16:00, then "rO" in People: the list offered "Romain"; arrow down and Enter completed it. ", zo" offered "Zoe" and Tab completed it; ", Élo" offered "Elodie".
- The day was saved by itself ("Saved") with the outing, its times and its people, read back from the API.
- A second new outing with a start and no description was not sent and showed the hint; an end equal to the start showed "Must differ from the start"; with "Concert" and an end of 01:30 it was saved and showed "Ends next day".
- "Remove" asked "Remove this outing?"; "Cancel" kept the three outings; "Remove" left two.
- Today read "Learning 220 / 300" and "Social 265 / 300"; the text "Not tracked yet" is nowhere on the page. The Social card read "Brunch at Maison Colette, 11:00–12:30 · with Clara, Sarah" and "Shopping at Rive Gauche, 13:00–16:00 · with Romain, Zoe".
- The Social page listed 11 people ("Clara · 4", "Romain · 4", "Sarah · 4", "Zoe · 2", then seven seen once) and 30 outings.
- At 390 px: the entry panel is 390 × 844, the start and end fields sit side by side (33 to 189 and 201 to 357 px), nothing of the card reaches beyond 357 px; the Social page is 390 px wide with its widest element ending at 374 px.

### Screenshots

In `docs/reports/0023-learning-score-and-outings/`, taken with headless Edge 157 on `lifeos_test` on Sunday 15 November 2026 around 14:57. For them I set, through the API and the page, three outings on 14 November and two on 15 November, and recorded 08:30 for today's beer so that the timer counts; they are not part of the demo data.

| File | Content |
| --- | --- |
| `today-score-1920.png` | Today at 1920 × 1080 with the Learning panel open: three criteria with points and counts |
| `entry-outings-1920.png` | The Outings card: two rows, the form of the second open, the people suggestions after a comma |
| `entry-outings-390.png` | The same card at 390 × 844 |
| `social-people-1920.png` | Social page: "People seen · last 30 days", then the first outings |
| `calendar-outings-week-1920.png` | Week of 9 November: outings in the social colour on their time range, one all-day outing |
| `edit-goals-1920.png` | Goals panel: the Learning and Social sections |
| `social-390.png` | Extra: the Social page at 390 px, full height |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (14:20) | End (15:02) |
| ------------------------- | ------------- | ----------- |
| day_log                   | 262           | 262         |
| drink_serving             | 9             | 9           |
| drink_time                | 6             | 6           |
| goals                     | 1             | 1           |
| garmin_daily_summary      | 210           | 210         |
| garmin_sleep              | 200           | 200         |
| garmin_activity           | 8             | 8           |
| garmin_sync               | 19            | 19          |
| calendar                  | 1             | 1           |
| calendar_event            | 1             | 1           |
| learning_series           | 1             | 1           |
| learning_episode          | 202           | 202         |
| learning_viewing          | 1             | 1           |
| learning_book             | 1             | 1           |
| learning_reading_progress | 0             | 0           |
| learning_cover            | 1             | 1           |
| learning_word             | 2             | 2           |
| learning_sense            | 2             | 2           |
| learning_sighting         | 2             | 2           |
| learning_word_audio       | 1             | 1           |
| \_prisma_migrations       | 9             | 9           |

At 15:02 `lifeos` still holds its three "stayed in" answers and no `outing` table.

### Acceptance criteria

- [x] 1. The migration exists as a file and applied cleanly to `lifeos_test`; the conversion proof passed (0 = 0 on the real copy, four evenings identical in the migration test). `lifeos` was not modified.
- [x] 2. A day holds several outings with times and people; an outing ending after midnight stays on its start day; people are suggested and matched without case or accents. Tested and run on the API and in the page.
- [x] 3. The calendar shows outings on their time range under "Outings"; switching it off hides them. Tested and run on the API; the week view is in the screenshot.
- [x] 4. Domain tests cover the weekly-capped rule (full weeks, edge weeks at each end, a capped burst, an empty window), each Learning criterion (English-only with rewatches, derived pages, new senses), Social outings, edited targets and the weekly history.
- [x] 5. Today shows Learning points with its criteria and Social points from outings; "Not tracked yet" is gone.
- [x] 6. The Social page lists the people seen in the last 30 days with counts.
- [x] 7. The timer fallback uses the latest outing end; its tests are adapted and pass, and it was run on the API.
- [x] 8. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 9. The six screenshots are in `docs/reports/0023-learning-score-and-outings/`, plus one extra.
- [x] ADR-0023 and ADR-0024 have the headings of ADR-0019, and their wording is identical to the blocks of the spec (compared programmatically).
- [x] No comment in the 163 code files written or changed (scanned), no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

### Tests added (acceptance criterion 4 and the rest)

| Subject | Where |
| --- | --- |
| Weekly-capped rule: week parts, edges at both ends, cap, burst, empty window, year change | `api/domain/score/weekly-capped.spec.ts` |
| The four criteria, defaults and edited targets | `api/domain/score/weekly-criteria.spec.ts` |
| Pillars, 1000 with the best habits, targets from the goals, weekly history and its recomputation | `api/domain/score/evolution-score.spec.ts` |
| New senses: earliest sighting, new meaning of a known word, sense met again | `api/domain/learning/new-senses.spec.ts` |
| Outing rules, people of an outing, outings of a day, latest end | `api/domain/day/outing.spec.ts` |
| Names, people in order, people seen | `api/domain/people/*.spec.ts` |
| Timer fallback | `api/domain/day/drink-instants.spec.ts`, `api/interface/drinks/alcohol-free-stretch.controller.spec.ts` |
| Outing occurrences | `api/domain/calendars/occurrences.spec.ts`, `api/interface/calendars/calendar.controller.spec.ts` |
| Day, people, score and goals routes | `api/interface/day`, `people`, `score`, `goals` controller specs |
| Migration, repositories, constraints | `outings-migration`, `prisma-day-log-repository`, `prisma-people-repository`, `prisma-goals-repository`, `prisma-learning-repositories` integration specs |
| Contracts | `contracts/day/day.spec.ts`, `people/people.spec.ts`, `score/score.spec.ts`, `goals/goals.spec.ts` |
| Web: people field, Outings card, draft and held-back states, Today, Social page, goals panel, formats, data reloads | `ui/NamesField/NamesField.test.tsx`, `features/daily-entry`, `features/today`, `features/areas`, `features/goals`, `style/format/outings.test.ts`, `data/queries/server-state.test.tsx` |

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`; `npm run build -w @lifeos/contracts` after the contract change.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format`, `npx prisma validate`, `npx prisma generate`.
- Stopping your API, at your request: `taskkill /PID 7896 /T /F`.
- Database: `psql` inside the `lifeos-postgres-1` container, every read of `lifeos` with `default_transaction_read_only` on.
- Migration: `npx prisma migrate deploy` and `npx prisma migrate diff --from-config-datasource --to-schema` with `DATABASE_URL` pointing to `lifeos_test`.
- Seeding: `npm run db:seed -- lifeos_test`.
- Verification, with scripts kept outside the repository:
  - the conversion proof (copy, migrate, compare, clean up);
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0`, and empty Garmin, Open Library, DeepL and MyMemory variables;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge with its own temporary profile, extensions and sync off, on DevTools port 9343.
- My API on 4100 was stopped, rebuilt and restarted once during the live run (Deviations 3).
- Port 4000 was checked before each build and before the seeding: free every time after 14:19.
- At the end:
  - `lifeos_test` holds ten migrations and what the last integration test left (2 days, 2 outings, 1 person, the default calendar); the scratch schemas are gone;
  - my processes are stopped; nothing listens on 4100, 5174 or 9343;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (30124) is running;
  - Docker Desktop and the database containers are running.

## Changes

### Documents

- `docs/specs/0023-learning-score-and-outings.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0023-learning-and-social-score.md`, `docs/decisions/ADR-0024-outings-replace-the-evening.md`.
- `docs/architecture.md`: sections "Outings and people" and "Evolution score".
- `README.md`: a section "Outings, people and the score" with the routes and the goal fields; the demo data sentence; the source key of the calendar.
- `docs/reports/0023-learning-score-and-outings.md` and `docs/reports/0023-learning-score-and-outings/` (seven images).
- `docs/reports/0023-progress.md`: created, maintained, deleted.

### Contracts

- New `day/outing.ts` (replaces `day/evening.ts`, deleted) and `people/people.ts` with its spec.
- `day/day.ts` (`outings` on the input, the day and the summary), `goals/goals.ts` (four targets with bounds and defaults), `score/score.ts` (four weekly-capped criteria), `calendar/calendar.ts` (`outings`, `outing`), `index.ts`, and the four specs.

### API

- **Prisma:** `schema.prisma` and the migration `20261115150000_outings_and_weekly_targets`.
- **Domain:**
  - new: `day/outing.ts`, `people/person-name.ts`, `people/person.ts`, `people/people-seen.ts`, `score/weekly-capped.ts`, `score/english-episodes-criterion.ts`, `score/reading-criterion.ts`, `score/vocabulary-criterion.ts`, `score/outings-criterion.ts`, `learning/new-senses.ts`, `calendars/outing-occurrences.ts`, with seven spec files;
  - deleted: `day/evening-out.ts` and its spec, `score/evenings-criterion.ts`, `calendars/evening-occurrences.ts`;
  - changed: `day/day-log.ts`, `day/drink-instants.ts`, `goals/goals.ts`, `score/score-rules.ts`, `score/evolution-score.ts`, `calendars/automatic-sources.ts`, `calendars/occurrence.ts`, `calendars/user-calendar.ts` and their specs.
- **Application:** new `people/people-repository.ts`, `people/list-people.ts`, `people/list-people-seen.ts`; changed `score/score-sources.ts`, `calendars/list-occurrences.ts`, `day-log/replace-day.ts`, `day-log/day-log-repository.ts`, `learning/series-repository.ts`; demo data: `demo/demo-outing.ts` (replaces `demo-evening.ts`), `demo-texts.ts`, `generate-demo-data.ts`, `demo-garmin.ts` and four specs.
- **Infrastructure:** new `prisma-people-repository.ts`; changed `prisma-day-log-repository.ts`, `prisma-goals-repository.ts`, `prisma-calendar-repository.ts`, `prisma-series-repository.ts`; new `outings-migration.integration.spec.ts` and `prisma-people-repository.integration.spec.ts`; four integration specs extended.
- **Interface:** new `people/people.controller.ts`, `people-response.ts`, `people.module.ts` and the controller spec; changed `app.module.ts`, `repository/repository.module.ts`, `validation/contract-pipes.ts`, `day/day-input.ts`, `day/day-response.ts`, `goals/goals-mapping.ts`, `score/score-response.ts`, `score/score.module.ts`; day, calendar, score, goals, timer and agreement specs.
- **Scripts and tests:** `scripts/demo-seed.spec.ts`; `test/fake-day-log-repository.ts` (also the fake people repository), `test/fake-learning-repositories.ts`, `test/start-test-api.ts`, `test/score-days.ts`, `test/integration/test-database.ts`.

### Web

- **Style:** new `format/outings.ts` with its test; `index.ts`.
- **UI:** new `NamesField` (`NamesField.tsx`, `names-entry.ts`, styles, test); changed `charts/ProgressBar.tsx` and `charts.module.css` (a detail line per breakdown row), `TimeField/TimeField.tsx` (`onClear`), `RecordList/RecordList.module.css` (a detail that wraps), `index.ts`, and six test files.
- **Data:** `endpoints/endpoints.ts` (people, people seen), `queries/day-queries.ts`, `queries/query-keys.ts`, `queries/saved-day.ts`, `queries/learning-queries.ts`, `queries/vocabulary-queries.ts`, `index.ts`, two test files.
- **Features:**
  - `daily-entry/`: new `OutingsSection.tsx`, `outing-draft.ts` with its test; deleted `EveningSection.tsx`; changed `EntryPanel.tsx`, `day-draft.ts`, `field-errors.ts`, `use-day-entry.ts`, `entry-panel.module.css` and two test files;
  - `today/`: `day-cards.ts`, `hero.ts` and four test files;
  - `areas/`: `SocialPage.tsx`, `social-view.ts`, `areas.module.css` and two test files;
  - `goals/`: `GoalsPanel.tsx`, `goals-draft.ts`, `goals-summaries.ts`, `goals.test.tsx`;
  - `calendar/`: three test files (the calendar code takes the kind and the source name from the API);
  - `learning/learning-entry.test.tsx`; `style-guide/`: five sections with the new samples.
- **App and test helpers:** `app/routes.test.tsx`, `test/fake-api.ts`, `test/fake-calendar-api.ts`, `test/score-fixtures.ts`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts and evenings, spec, ADR-0023 and ADR-0024, progress file |
| 1 | Contracts and API domain |
| 2 | Schema, migration, conversion proof, repositories, migration test |
| 3 | Use cases, routes, demo data |
| 4 | Web style, data and ui |
| 5 | Entry card |
| 6 | Today, Social page, calendar, goals panel |
| 7 | Live run, one correction, screenshots, architecture and README, full checks, `lifeos` counts, report |

## Deviations

1. **`lifeos` holds no evening out**, against the Context of the spec. Reported in the plan and accepted; the conversion is proven by the migration test.
2. **The proof copy carries a marker**, not your data: see "Migration and conversion proof". All 262 day rows were copied, not only the three with an evening answer.
3. **A database driver warning appeared in the live run and is corrected.** Saving a day with outings made the driver warn about overlapping queries inside a transaction ("will be removed in pg@9.0"). The outing and its people are now written one statement at a time and the stored day is read after the transaction. The warning no longer appears; the tests and the live check were run again.
4. **Saving a day answers with the day as stored**, so that the answer carries the kept spelling of each name. The repository interface changed for that (`save` returns the day).
5. **A name being typed can be saved for a moment.** The card saves by itself, so "Élo" typed with a pause is stored as a person until the name is finished; it is then replaced and forgotten by the rule of plan answer 7. Nothing is left behind unless the unfinished name is left in the field.
6. **A saved outing whose description is emptied keeps its last description** until a new one is typed, as the evening did. Only a new outing without a description is not sent.
7. **Limits checked in the browser.** A name over 40 characters, or names after the twelfth, are held back with a message, so one bad name does not block the save of the day.
8. **`TimeField` gained an optional `onClear`**, so that the start or the end of an outing can be removed. Existing uses are unchanged.
9. **The hover detail sits under the label** of each criterion, not between label and value: it did not fit the 220 px panel in one line. Health rows have none.
10. **"Meanings", not "senses"**, in the hover panel, the goal summary and the goal field, as the vocabulary screens say. The field label is "New words and meanings a week".
11. **"No outing" is a plain line** on the Social day card, not the hatched state: a day without outings is a normal day. So an empty day shows seven hatched cards instead of eight.
12. **The Social pillar reads "Outings" twice**: as its description and as its only criterion.
13. **`RecordList` details can wrap** and are right-aligned on wide layouts, so that a long list of people cannot overflow. The same component lists "Recent runs" on Activity; I compared no image of that page.
14. **Every learning or vocabulary change reloads the score** in the browser, including status and cover changes.
15. **The `not_tracked` pillar state stays** in the contracts, the domain types and the web for future pillars, as planned. No pillar uses it; the style guide samples of that state are renamed "Gym" and "Sample pillar".
16. **Demo data.** Evenings keep their random sequence, so the earlier demo days are unchanged; daytime outings use a second sequence. The demo goals carry the four default targets. The summary printed by `db:seed` does not count outings.
17. **An outing starting after midnight** sits on the calendar date of its log day, as the evening did. The spec keeps the ADR-0009 rule and does not ask for more.
18. **A day whose only content was "stayed in" is no longer a logged day**, and the migration deletes such a row. `lifeos` has none.
19. **`eveningOut` sent in a day is refused** as an unknown field, with a 400 and no new error code.
20. **`OUTING_MAX_DURATION_MINUTES` is not in the contracts.** With the end derived from the start, a duration above 24 hours cannot be expressed; the database constraint remains.
21. **Extra screenshot** `social-390.png`, and outings added to the test database for the screenshots.
22. **Not verified live:** a goal target edited in the page with the score following (covered by the controller and domain tests); the "Suggested: N" hints (the demo goals are set; covered by tests); the Month, Day and Work week views of the calendar with outings; a device without hover for the pillar panel; the people field with a real keyboard by hand (driven through DevTools key events, and unit-tested).

## Proposals for later specs

- Rename or merge a person, and a page per person with their outings.
- Outings per week as a chart on the Social page, with the weekly target.
- "People seen" in columns on wide screens.
- Place an outing that starts after midnight on the next calendar day, as drink times do (05:00 rule).
- A count of outings and people in the summary printed by `db:seed`.
- Narrower repository reads for the score (reading marks and sense days by range) if the library grows large.
- Remove the `not_tracked` state once no pillar can be untracked.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api` (carried over).
- Split the bundle: it is 875 kB.

## Open questions

1. The interface says "meanings" ("30 meanings a week"), the spec and ADR-0023 say "senses". Keep "meanings", or use "senses" everywhere?
2. "No outing" on the Social day card is a plain line. Do you prefer the hatched state, like "Not logged"?
3. The Social pillar reads "Social · Outings" and its panel lists "Outings" again. Another description for the pillar?
4. "People seen" is one full-width row per person, 11 rows with the demo data. Keep it, or columns on wide screens?
5. A name being typed can be stored for a moment before it is finished (Deviations 5). Acceptable, or should the people field save only when it is left?
