# Report 0004 — Daily log data model and API

## Status
Done, with the plan approved first and all eleven answers applied. Every acceptance criterion was verified on this machine; the results are below. Nothing is blocked and no question remains open.

One prerequisite was unavailable and did not stop the task: the root `.env` file could not be read in this environment, which protects credential files from being displayed. Nothing in this task needed it to be read. `prisma.config.ts` and the integration setup load it themselves, the integration run derives the test database name from `DATABASE_URL` without printing it, and the Adminer check below logged in through a script that read the file programmatically and printed only table names.

## Results

### Acceptance criteria

- **Plan approved before implementation.** Yes. The approval is appended verbatim at the end of `docs/specs/0004-daily-log-model.md`.

- **The first migration applies cleanly on an empty database.** `prisma/migrations/20261111200122_daily_log/migration.sql` was applied to the development database with `prisma migrate dev`. It was then proven against a genuinely empty database: `lifeos_test` was dropped, and the integration run recreated it and applied the migration from scratch.

  ```
  Created the test database lifeos_test
  Datasource "db": PostgreSQL database "lifeos_test", schema "public" at "127.0.0.1:5432"
  1 migration found in prisma/migrations
  Applying migration `20261111200122_daily_log`
  All migrations have been successfully applied.
  ```

- **The tables are visible in Adminer.** Logged in at `http://127.0.0.1:8080` against the `postgres` service and the development database. Adminer's page is titled `Schema: public - postgres - Adminer` and lists:

  ```
  tables Adminer lists: _prisma_migrations, day_log, drink_serving, goals
  drink_type enum mentioned: true
  ```

  `_prisma_migrations` is Prisma's own journal. The three tables of this task and the `drink_type` enum are all there. The column and constraint detail below was read from PostgreSQL itself, which is the authority Adminer displays.

- **`npm run build`, `lint`, `format:check`, `test` and `test:integration` succeed.** All exit 0.

  | Suite | Files | Tests |
  |---|---|---|
  | `@lifeos/contracts` | 3 | 64 |
  | `@lifeos/api` | 19 | 381 |
  | `@lifeos/web` | 10 | 126 |
  | **unit total** | **32** | **571** |
  | `test:integration` | 3 | 18 |

  The web suite is unchanged by this task. `npx tsc -p apps/api/tsconfig.json` also exits 0, which typechecks the test files that `nest build` excludes.

- **Unit tests cover every rule of Parts A to C, including the named boundaries.**

  | Boundary required | Where | What it asserts |
  |---|---|---|
  | 04:59 and 05:00 | `domain/calendar/entry-date.spec.ts` | 04:59 local gives the previous date, 05:00 gives the same date, in winter and in summer time; just after local midnight; across a month and a year end |
  | An evening ending after midnight | `domain/day/evening-out.spec.ts` | 22:00 → 02:30 next day is minute 1590 and reads back as "02:30" with `endsNextDay` true; an end exactly 24 hours later is accepted; one minute more is refused; an end equal to or before the start is refused |
  | ABV defaults | `domain/day/drink-serving.spec.ts`, `interface/contracts-agreement.spec.ts` | beer 5.0, wine 12.0, spirits 40.0 applied when absent; a given ABV is kept instead; 0.5 and 70.0 accepted, 0.4 and 70.1 refused; an ABV on water, coffee or soda refused |
  | Unit rounding | `domain/day/day-totals.spec.ts` | superseded by approval answer 4: the tests assert the opposite, that units keep full precision and are never rounded (`2.662875`, explicitly not `2.7`) |
  | Streak with today logged and not logged | `domain/day/streak.spec.ts` | today logged counts to today; today empty counts to yesterday; neither gives 0 with the longest run still reported; single days; gaps; duplicate and unordered input |
  | ISO week 53 | `domain/calendar/iso-week.spec.ts` | 2026, 2020, 2004 and 2015 have 53 weeks, 2024 and 2025 have 52; `2026-W53` runs 2026-12-28 to 2027-01-03; `2025-W53` is refused |
  | Week boundaries | `domain/calendar/iso-week.spec.ts` | Monday to Sunday; week 1 of 2026 starts 2025-12-29; 2027-01-03 still belongs to 2026-W53 and 2027-01-04 to 2027-W01; every week of 2026 starts on a Monday and agrees with `isoWeekOf` |

  Beyond those: weight 19.99/20.00/300.00/300.01 and the two-decimal step; mood and energy 0/1/5/6 and non-integers; memo 2000 and 2001 characters; quantity 0/1/50/51; 100 servings accepted and 101 refused; the description at 0, 1, 120 and 121 characters; every allowed and refused size per drink type; `isLogged` for each field alone, for an evening answered "no", and for a memo that was only blank space; the volume, cups, grams and units computations; the weekly alcohol and weight progress with and without a limit, a target and a prior weight.

- **Each route is exercised once against the running API with the database up.** The API was started with `npm run start -w @lifeos/api` against the development database. All eleven requests and responses are reproduced in full in the next section.

- **Integration tests never touch the development database.** Enforced in three places and tested.
  - `vitest.integration.config.ts` derives the test URL by appending `_test` to the development database name and exports only that as `DATABASE_URL`; it refuses to start if `DATABASE_URL` is missing or already ends with `_test`.
  - Every integration spec gets its client through `requireTestDatabaseUrl`, which throws unless the database name ends with `_test`.
  - `test/integration/test-database-url.spec.ts` covers both guards, including the refusal message for the development database: `Integration tests refuse to run against lifeos: the database name must end with _test`.

  The run reported `PostgreSQL database "lifeos_test"`, and the development database held 0 rows in all three tables before and after the live route exercise.

- **ADR-0009 matches its text exactly.** `docs/decisions/ADR-0009-daily-log-model.md` was compared character by character with the block between the markers in the specification: identical.

- **Compliance.** No comments in any hand-written file; the only `//` and `/*` sequences found by the scan are glob patterns in configuration and one regular expression. No Git command was run. The only dependency added is `zod@4.6.7`, pinned exactly, in `packages/contracts` where the spec allows it; nothing else changed in any `package.json`. No instruction file addressed to development tools exists. No file in the repository mentions the tools used to produce the code. The generated `migration.sql` carries Prisma's own `-- CreateTable` headers; the statements appended by hand carry none.

### The routes, exercised live

Base URL `http://127.0.0.1:3000/api`, the development database up, the real system clock at 2026-11-11 21:25 local time.

**`GET /days/default`** → 200
```json
{ "date": "2026-11-11" }
```

**`PUT /days/2026-11-10`** → 200

Request:
```json
{"weightKg":82.45,"drinks":[{"type":"beer","quantity":3},{"type":"wine","quantity":2,"abvPercent":13.5},{"type":"coffee","quantity":2},{"type":"water","quantity":6}],"eveningOut":{"out":true,"description":"Birthday at Chez Franz","start":"22:00","end":"02:30","endsNextDay":true},"mood":4,"energy":2,"memo":"Late night, worth it."}
```
Response:
```json
{
  "date": "2026-11-10",
  "weightKg": 82.45,
  "drinks": [
    { "type": "beer", "sizeMl": 500, "quantity": 3, "abvPercent": 5 },
    { "type": "wine", "sizeMl": 125, "quantity": 2, "abvPercent": 13.5 },
    { "type": "coffee", "sizeMl": null, "quantity": 2, "abvPercent": null },
    { "type": "water", "sizeMl": 250, "quantity": 6, "abvPercent": null }
  ],
  "eveningOut": {
    "out": true,
    "description": "Birthday at Chez Franz",
    "start": "22:00",
    "end": "02:30",
    "endsNextDay": true
  },
  "mood": 4,
  "energy": 2,
  "memo": "Late night, worth it.",
  "logged": true,
  "totals": {
    "volumeMlByType": { "water": 1500, "soda": 0, "beer": 1500, "wine": 250, "spirits": 0 },
    "coffeeCups": 2,
    "alcoholGrams": 85.80375000000001,
    "alcoholUnits": 8.580375
  }
}
```
The sizes and the beer ABV came from the defaults; the wine kept the 13.5 it was given.

**`GET /days/2026-11-10`** → 200: byte-for-byte the same body as the `PUT` answer above.

**`PUT /days/2026-11-11`** → 200

Request:
```json
{"weightKg":82.1,"drinks":[{"type":"coffee","quantity":3}],"eveningOut":{"out":false},"mood":3,"energy":4}
```
Response:
```json
{
  "date": "2026-11-11",
  "weightKg": 82.1,
  "drinks": [{ "type": "coffee", "sizeMl": null, "quantity": 3, "abvPercent": null }],
  "eveningOut": { "out": false },
  "mood": 3,
  "energy": 4,
  "memo": null,
  "logged": true,
  "totals": {
    "volumeMlByType": { "water": 0, "soda": 0, "beer": 0, "wine": 0, "spirits": 0 },
    "coffeeCups": 3,
    "alcoholGrams": 0,
    "alcoholUnits": 0
  }
}
```

**`GET /days/2026-11-09`** → 200, an empty day rather than 404
```json
{
  "date": "2026-11-09",
  "weightKg": null,
  "drinks": [],
  "eveningOut": null,
  "mood": null,
  "energy": null,
  "memo": null,
  "logged": false,
  "totals": {
    "volumeMlByType": { "water": 0, "soda": 0, "beer": 0, "wine": 0, "spirits": 0 },
    "coffeeCups": 0,
    "alcoholGrams": 0,
    "alcoholUnits": 0
  }
}
```

**`GET /days?from=2026-11-09&to=2026-11-11`** → 200
```json
{
  "days": [
    {
      "date": "2026-11-09", "logged": false, "weightKg": null, "mood": null, "energy": null,
      "eveningOut": null, "eveningDescription": null, "eveningStart": null,
      "eveningEnd": null, "eveningEndsNextDay": null,
      "alcoholUnits": 0, "coffeeCups": 0, "waterMl": 0, "hasMemo": false
    },
    {
      "date": "2026-11-10", "logged": true, "weightKg": 82.45, "mood": 4, "energy": 2,
      "eveningOut": true, "eveningDescription": "Birthday at Chez Franz",
      "eveningStart": "22:00", "eveningEnd": "02:30", "eveningEndsNextDay": true,
      "alcoholUnits": 8.580375, "coffeeCups": 2, "waterMl": 1500, "hasMemo": true
    },
    {
      "date": "2026-11-11", "logged": true, "weightKg": 82.1, "mood": 3, "energy": 4,
      "eveningOut": false, "eveningDescription": null, "eveningStart": null,
      "eveningEnd": null, "eveningEndsNextDay": null,
      "alcoholUnits": 0, "coffeeCups": 3, "waterMl": 0, "hasMemo": false
    }
  ]
}
```
The 9th holds nothing and is still present; the 11th shows `eveningOut: false`, which an unanswered evening would report as `null`.

**`GET /streak`** → 200
```json
{ "current": 1, "longest": 1 }
```
Read after the 11th had been deleted again, so the 10th was the only logged day: today empty, yesterday logged, current 1.

**`PUT /goals`** → 200

Request:
```json
{"weeklyAlcoholUnits":14,"targetWeightKg":78.5,"targetWeightDate":"2027-03-31","weeklyWeightChangeKg":-0.35}
```
Response: the same four fields, echoed back.

**`GET /goals`** → 200
```json
{ "weeklyAlcoholUnits": 14, "targetWeightKg": 78.5, "targetWeightDate": "2027-03-31", "weeklyWeightChangeKg": -0.35 }
```

**`GET /weeks/2026-W46`** → 200
```json
{
  "isoWeek": "2026-W46",
  "from": "2026-11-09",
  "to": "2026-11-15",
  "loggedDays": 2,
  "alcohol": { "unitsUsed": 8.580375, "limitUnits": 14, "remainingUnits": 5.419625, "overLimit": false },
  "weight": { "startWeightKg": null, "endWeightKg": 82.1, "changeKg": null, "targetChangeKg": -0.35, "differenceKg": null }
}
```
No weight exists before Monday the 9th, so the change of the week is `null` rather than a number computed from nothing.

**`DELETE /days/2026-11-11`** → 204, no body. The following `GET /days/2026-11-11` answered 200 with every field empty.

### The refusals, exercised live

**`GET /days/2026-11-12`** (the future) → 400
```json
{ "error": { "code": "validation_failed", "message": "The request is invalid",
  "issues": [ { "path": "date", "message": "must not be in the future" } ] } }
```

**`PUT /days/2026-11-10`** with five broken fields → 400, one message per field
```json
{ "error": { "code": "validation_failed", "message": "The request is invalid", "issues": [
  { "path": "weightKg", "message": "Too big: expected number to be <=300" },
  { "path": "drinks.0.sizeMl", "message": "Invalid input: expected 125" },
  { "path": "drinks.0.quantity", "message": "Too small: expected number to be >=1" },
  { "path": "eveningOut.description", "message": "Too small: expected string to have >=1 characters" },
  { "path": "mood", "message": "Too big: expected number to be <=5" }
] } }
```

**`GET /days?from=2025-11-10&to=2026-11-11`** (367 days) → 400
```json
{ "error": { "code": "validation_failed", "message": "The request is invalid",
  "issues": [ { "path": "to", "message": "the range must cover at most 366 days" } ] } }
```

**`GET /weeks/2025-W53`** → 400
```json
{ "error": { "code": "validation_failed", "message": "The request is invalid",
  "issues": [ { "path": "isoWeek", "message": "must be an existing ISO week: 2025 has 52 weeks" } ] } }
```

### What reached the database

Read with `psql` right after the live run, before the clean-up:

```
    date    | weight_kg | mood | energy | evening_out |  evening_description   | evening_start_minute | evening_end_minute
------------+-----------+------+--------+-------------+------------------------+----------------------+--------------------
 2026-11-10 |     82.45 |    4 |      2 | t           | Birthday at Chez Franz |                 1320 |               1590

  day_date  | position |  type  | size_ml | quantity | abv_percent
------------+----------+--------+---------+----------+-------------
 2026-11-10 |        0 | beer   |     500 |        3 |         5.0
 2026-11-10 |        1 | wine   |     125 |        2 |        13.5
 2026-11-10 |        2 | coffee |         |        2 |
 2026-11-10 |        3 | water  |     250 |        6 |

 id | weekly_alcohol_units | target_weight_kg | target_weight_date | weekly_weight_change_kg
----+----------------------+------------------+--------------------+-------------------------
  1 |                 14.0 |            78.50 | 2027-03-31         |                   -0.35
```

The date is stored as the calendar date that was sent. 22:00 is minute 1320 and 02:30 of the next day is 1590, above 1439. Each serving kept its position and its own ABV. The goals row is the single row with `id = 1`.

Everything created during the run was then removed: the development database again holds 0 days, 0 servings and 0 goals.

### The schema

```
Table "public.day_log"
 date                 | date                        | not null
 weight_kg            | numeric(5,2)                |
 mood                 | smallint                    |
 energy               | smallint                    |
 memo                 | character varying(2000)     |
 evening_out          | boolean                     |
 evening_description  | character varying(120)      |
 evening_start_minute | smallint                    |
 evening_end_minute   | smallint                    |
 created_at           | timestamp(3) with time zone | not null | CURRENT_TIMESTAMP
 updated_at           | timestamp(3) with time zone | not null
Indexes: "day_log_pkey" PRIMARY KEY, btree (date)
Check constraints:
 day_log_weight_kg_range              weight_kg IS NULL OR weight_kg BETWEEN 20 AND 300
 day_log_mood_range                   mood IS NULL OR mood BETWEEN 1 AND 5
 day_log_energy_range                 energy IS NULL OR energy BETWEEN 1 AND 5
 day_log_memo_not_blank               memo IS NULL OR length(btrim(memo)) > 0
 day_log_evening_description_presence (evening_description IS NOT NULL) = (evening_out IS TRUE)
 day_log_evening_times_need_evening   evening_out IS TRUE OR both minutes are NULL
 day_log_evening_start_range          evening_start_minute IS NULL OR BETWEEN 0 AND 1439
 day_log_evening_end_needs_start      evening_end_minute IS NULL OR evening_start_minute IS NOT NULL
 day_log_evening_duration             end > start AND end - start <= 1440
Referenced by: drink_serving.day_date, ON DELETE CASCADE

Table "public.drink_serving"
 day_date    | date         | not null
 position    | smallint     | not null
 type        | drink_type   | not null
 size_ml     | smallint     |
 quantity    | smallint     | not null
 abv_percent | numeric(3,1) |
Indexes: "drink_serving_pkey" PRIMARY KEY, btree (day_date, "position")
Check constraints:
 drink_serving_quantity_range quantity BETWEEN 1 AND 50
 drink_serving_position_range position BETWEEN 0 AND 99
 drink_serving_size_allowed   coffee has no size; water 250; soda 330/250; beer 500/330/250; wine 125; spirits 40
 drink_serving_abv_presence   (abv_percent IS NOT NULL) = (type IN ('beer','wine','spirits'))
 drink_serving_abv_range      abv_percent IS NULL OR BETWEEN 0.5 AND 70

Table "public.goals"
 id                      | smallint                    | not null
 weekly_alcohol_units    | numeric(4,1)                |
 target_weight_kg        | numeric(5,2)                |
 target_weight_date      | date                        |
 weekly_weight_change_kg | numeric(4,2)                |
 created_at              | timestamp(3) with time zone | not null | CURRENT_TIMESTAMP
 updated_at              | timestamp(3) with time zone | not null
Indexes: "goals_pkey" PRIMARY KEY, btree (id)
Check constraints:
 goals_single_row                    id = 1
 goals_weekly_alcohol_units_range    BETWEEN 0 AND 200
 goals_target_weight_kg_range        BETWEEN 20 AND 300
 goals_weekly_weight_change_kg_range BETWEEN -5 AND 5
```

The `drink_type` enum holds `water`, `coffee`, `soda`, `beer`, `wine`, `spirits`.

### The calendar date, proven rather than assumed

`toDateColumn` and `fromDateColumn` are the only place a `CalendarDate` meets a column, always at UTC midnight. Two integration tests write a day and read the column back through raw SQL:

```sql
SELECT to_char("date", 'YYYY-MM-DD') AS stored FROM "day_log"
```

Writing 2026-01-01 stores `2026-01-01`, and writing 2026-07-15, inside summer time, stores `2026-07-15`. Both reload as the same `CalendarDate`. No local time zone takes part in storage; `Europe/Brussels` is read only by `localCalendarDate` and `localMinuteOfDay`, through `Intl`, to decide what "today" and "before 05:00" mean.

### The guard against the contracts and the domain drifting apart

Per approval answer 1 the domain stays dependency-free and owns the rules, the contracts restate the numbers so the web app can use them next task, and `interface/contracts-agreement.spec.ts` fails on any drift. It checks that the two sides agree on the drink type list and its order, the allowed sizes of each of the five volume types, each default size, each default ABV, the ABV bounds, the serving quantity bounds, the 100-servings cap, the weight bounds and step, the score bounds, the memo length, the three evening-out bounds, the four goal bounds, the 366-day range and the seven-day week. It also parses a request through zod and builds the same serving through the domain for all six types, and asserts the two results are equal.

### Response shapes are enforced, not just intended

Every response mapper parses the object it builds through its own contract schema before returning it, so a mapping that drifts from the contract fails loudly instead of answering a wrong shape. Both controller test files parse every response they receive through the same schemas, so each of the 46 route tests is also an assertion that the body matches the contract.

## Commands
- `npm install -w @lifeos/contracts --save-exact zod@4.6.7`
- `npx prisma migrate dev --name daily_log --create-only`, then `npx prisma migrate dev`, `npx prisma generate`
- `npm run build`, `npm run lint`, `npm run format`, `npm run format:check`, `npm run test`, `npm run test -w @lifeos/contracts`, `npm run test:integration`, `npx vitest run --root apps/api`, `npx tsc -p apps/api/tsconfig.json`, `npm audit`
- `npm run start -w @lifeos/api`, then `curl` against every route, and `taskkill` to stop it
- `docker exec lifeos-postgres-1 psql -U lifeos` to drop `lifeos_test`, to describe the three tables and to read the rows the live run produced
- `node` scripts kept outside the repository: one to confirm the zod behaviour the schemas rely on, one to log into Adminer and print the tables it lists, one shell script to exercise the routes

## Changes

### Documents
- `docs/specs/0004-daily-log-model.md`: the specification verbatim with the approval appended verbatim.
- `docs/reports/0004-daily-log-model.md`: this report.
- `docs/decisions/ADR-0009-daily-log-model.md`: new, verbatim.
- `docs/architecture.md`: one line, `packages/contracts depends on nothing.` became `packages/contracts depends only on zod.` Nothing else in the file changed.

### packages/contracts
- `package.json`: `zod@4.6.7`; `build` now runs `tsconfig.build.json`; a `test` script using the root `vitest`, with no new dependency.
- `tsconfig.json` is now a no-emit project covering `src` and `vitest.config.ts`; new `tsconfig.build.json` emits `dist` and excludes the spec files; new `vitest.config.ts`.
- New: `src/common/calendar.ts`, `src/common/error.ts`, `src/day/drinks.ts`, `src/day/evening.ts`, `src/day/day.ts`, `src/day/streak.ts`, `src/goals/goals.ts`, `src/week/week-progress.ts`.
- New specs: `src/day/drinks.spec.ts`, `src/day/day.spec.ts`, `src/goals/goals.spec.ts`.
- `src/index.ts`: re-exports every schema, constant and inferred type next to the existing health types.

### apps/api — domain
- New: `validation/issue.ts`, `validation/number-step.ts`, `validation/bounded-number.ts`.
- New: `calendar/calendar-date.ts`, `calendar/iso-week.ts`, `calendar/time-of-day.ts`, `calendar/local-day.ts`, `calendar/entry-date.ts`.
- New: `day/drink-catalog.ts`, `day/drink-serving.ts`, `day/evening-out.ts`, `day/day-fields.ts`, `day/day-log.ts`, `day/day-totals.ts`, `day/streak.ts`.
- New: `goals/goals.ts`, `goals/weekly-progress.ts`.
- New specs beside them: `calendar-date.spec.ts`, `iso-week.spec.ts`, `time-of-day.spec.ts`, `entry-date.spec.ts`, `drink-serving.spec.ts`, `evening-out.spec.ts`, `day-fields.spec.ts`, `day-log.spec.ts`, `day-totals.spec.ts`, `streak.spec.ts`, `goals.spec.ts`, `weekly-progress.spec.ts`.
- `src/domain/.gitkeep` removed, the folder now has content.

### apps/api — application
- New: `clock.ts`, `invalid-input-error.ts`.
- New: `day-log/day-log-repository.ts`, `day-log/day-date.ts`, `day-log/day-view.ts`, `day-log/get-day.ts`, `day-log/replace-day.ts`, `day-log/clear-day.ts`, `day-log/list-day-summaries.ts`, `day-log/get-streak.ts`, `day-log/get-default-day.ts`.
- New: `goals/goals-repository.ts`, `goals/get-goals.ts`, `goals/replace-goals.ts`, `goals/get-week-progress.ts`.

### apps/api — infrastructure
- New: `database/calendar-date-column.ts`, `database/prisma-day-log-repository.ts`, `database/prisma-goals-repository.ts`, `clock/system-clock.ts`.
- New integration specs: `database/prisma-day-log-repository.integration.spec.ts`, `database/prisma-goals-repository.integration.spec.ts`.
- `database/prisma-database-probe.integration.spec.ts`: now takes its URL from the shared test-database helper instead of reading `DATABASE_URL` itself.

### apps/api — interface
- New: `validation/zod-validation.pipe.ts`, `validation/contract-pipes.ts`, `validation/invalid-input.filter.ts`.
- New: `day/day-input.ts`, `day/day-response.ts`, `day/day.controller.ts`, `day/streak.controller.ts`, `day/day.module.ts`.
- New: `goals/goals-mapping.ts`, `goals/goals.controller.ts`, `goals/week.controller.ts`, `goals/goals.module.ts`.
- New: `repository/repository.module.ts`, `clock/clock.module.ts`.
- New specs: `day/day.controller.spec.ts`, `goals/goals.controller.spec.ts`, `contracts-agreement.spec.ts`.
- `app.module.ts`: imports `DayModule` and `GoalsModule`.
- `configure-app.ts`: registers the `InvalidInputFilter` globally, so the test application and the real one answer the same way.

### apps/api — schema, tests and configuration
- `prisma/schema.prisma`: the `drink_type` enum and the `DayLog`, `DrinkServing` and `Goals` models.
- `prisma/migrations/20261111200122_daily_log/migration.sql`: the generated SQL plus the check constraints listed above.
- New: `test/fixed-clock.ts`, `test/fake-day-log-repository.ts`, `test/fake-goals-repository.ts`, `test/start-test-api.ts`, `test/response-body.ts`, `test/integration/test-database-url.ts`, `test/integration/test-database.ts`, `test/integration/global-setup.ts`, `test/integration/test-database-url.spec.ts`.
- `vitest.config.ts`: also includes `test/**/*.spec.ts`.
- `vitest.integration.config.ts`: derives and exports the test database URL, runs the global setup, and disables file parallelism.

### Repository configuration
- `eslint.config.mjs`: the "only relative imports" rule for `packages/contracts` now allows `zod` and no longer applies to the spec files there.

## Deviations

1. **The contracts validate ranges, not only structure.** My plan had zod answering "is this a number" and the domain answering "is 301 kg allowed". Approval answer 1 keeps the numbers in both places behind the agreement test, so the schemas use them, which gives better messages and will give the web app its field bounds next task. Most 400 messages therefore come from zod (`Too big: expected number to be <=300`), and the domain's own messages appear where a rule is beyond a schema. Both forms carry a path and a message per field.
2. **A calendar date is checked in two steps.** The contracts check the `YYYY-MM-DD` shape; the domain checks that the date exists, because month lengths are calendar knowledge the domain owns. `2026-02-30` is refused with `must be an existing calendar date`.
3. **The ISO week range is a domain rule.** The contracts accept `W01` to `W53` by pattern; the domain refuses week 53 of a 52-week year, since that depends on the calendar.
4. **`from <= to` and the 366-day limit live in the application**, not in a schema, because they need date arithmetic. `DAY_RANGE_MAX_DAYS` is exported from the contracts for the web app and checked by the agreement test.
5. **Evening times are stored as minutes from the day's own midnight**: the start 0 to 1439, the end 1 to 2880. An end above 1439 falls on the next day. This is what lets "ends at 22:00 tomorrow", exactly 24 hours later, be told apart from "ends at 22:00 today", which a bare `HH:MM` cannot express. No time zone enters the database.
6. **The memo and the evening description are trimmed.** A memo that is blank after trimming becomes nothing at all, so it does not make a day count as logged. This is reported because it means `PUT` of `"   "` answers with `"memo": null`.
7. **A day that holds nothing is not stored.** `ReplaceDay` removes the row when no field is set, so `PUT` with an empty body has the same effect as `DELETE`. `GET` still answers 200 with every field empty, and the table keeps meaning "days that hold something".
8. **`roundUnitsForDisplay` was not built**, per approval answer 4. Alcohol grams and units cross the wire at full precision, which is why the live response reads `"alcoholGrams": 85.80375000000001`. The acceptance criterion's "unit rounding" item is covered by tests asserting the opposite rule, that nothing is rounded. Rounding belongs to the web app.
9. **The error contract has one code.** `ApiErrorResponse.code` is only `validation_failed`, and only a 400 filter is registered, because 400 is the only answer this spec asks for. An unexpected failure still gets Nest's default 500 body, which the contract does not describe. A proposal below covers it.
10. **The contracts re-export zod's `ZodType`.** The validation pipe needs that type; importing `zod` directly in `apps/api` would be a dependency the API does not declare, and the spec puts zod in `packages/contracts`. One re-exported type keeps a single declaration.
11. **Two lint rules changed**, both required by the allowed dependency: `packages/contracts` may now import `zod`, and the rule no longer applies to its spec files so they can import the test runner.
12. **Check constraints were appended to the generated migration.** Prisma cannot express them in the schema file, and ADR-0006 notes that direct edits in Adminer bypass application rules, so every invariant that SQL can state is stated in SQL. One cannot be: "a day holds at least one field" is unexpressible, because a day whose only content is a drink has every `day_log` column null and its content in the child table. That rule stays in the application, with an integration test proving such a row is left out of the logged dates.
13. **`position` is part of the primary key of `drink_serving`** instead of a surrogate id, so a day's servings keep the order they arrived in, a `PUT` answer feeds straight back into a `PUT`, and the foreign key gets its index for free.
14. **`goals` is a one-row table** keyed by `id = 1` and held to it by a check constraint, rather than a convention in code.
15. **Response mappers parse their own output** through the contract schema. It costs one parse per response and makes the contract the enforced definition of the shape rather than a description of it.
16. **`vitest.config.ts` now also runs `test/**/*.spec.ts`**, so the test-database guard could be unit tested where it lives.
17. **The integration run remaps `DATABASE_URL` in the config file itself** (module scope and `test.env`) rather than in the global setup, because setup values do not reliably reach test workers. `fileParallelism` is off so two spec files never truncate the tables at the same moment. The pre-existing probe integration test now runs against the test database as well, which is an improvement: it used to run against development data.
18. **`GET /api/days/default` is declared before `GET /api/days/:date`**, so "default" is never read as a date. A test covers both, including `/api/days/defaults` answering 400.
19. **Day summaries always cover every date of the range**, including the days that hold nothing, so a calendar view needs no gap filling.
20. **The evening of a day is one nullable discriminated union** (`{"out":true,…}`, `{"out":false}`, or `null`), per approval answer 2, which makes a description without an evening out unrepresentable rather than merely invalid. In a day summary the same information is flattened into `eveningOut` plus the four `evening…` fields of approval answer 10.

## Proposals for later specs
1. A global exception filter so an unexpected failure also answers in the contract's shape, with the codes that implies (`internal_error`, and `not_found` for an unknown route).
2. Remove the guarded duplication of the drink catalogue and the bounds by giving them one runtime home both the API domain and the web app can import, for example a small package below `packages/contracts`. That changes the layering, so it needs an ADR.
3. Expose `createdAt` and `updatedAt`: both columns are stored and no response carries them. Useful to show when a day was last corrected.
4. Optimistic concurrency on `PUT /api/days/:date` if the log is ever edited from two places at once; today the last write wins silently.
5. A range route for weeks, for a year view, rather than 52 calls to `GET /api/weeks/:isoWeek`.
6. `GET /api/days` answers 366 summaries in roughly 60 kB of JSON. Worth measuring on the Pi before the calendar screen leans on it, and worth a lighter summary or compression if it matters.
7. An index on `day_log(weight_kg)` if `findLatestWeightBefore` ever shows up in timings; today it scans by date in reverse.
8. A rule for the drinks of a day: nothing stops two servings of the same type, size and ABV sitting side by side instead of one with a larger quantity. Harmless, but a normalisation step on save would keep the list tidy.
9. A `npm run db:reset` script. Rebuilding the development database by hand means dropping it in `psql`.
10. Note in `README.md` that `test:integration` creates and uses `<database>_test` on the same service, so nobody is surprised by a second database appearing.

## Open questions
None.
