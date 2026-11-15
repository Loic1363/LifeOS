# Report 0008 — Demo data

## Status

Complete. Every acceptance criterion is met. The development database `lifeos` now has the migration of Task 0007 and holds the demo data. The database containers are running.

## Results

### Checks

| Command                    | Result                                                   |
| -------------------------- | -------------------------------------------------------- |
| `npm run build`            | passes                                                   |
| `npm run lint`             | passes, no error and no warning                          |
| `npm run format:check`     | passes                                                   |
| `npm run test`             | contracts 4 files / 75 tests, api 32 / 569, web 29 / 538 |
| `npm run test:integration` | 3 files / 24 tests                                       |

Before the task: contracts 4 / 75, api 27 / 521, web 29 / 538, integration 3 / 24. The 48 new API tests are in five new files: `seeded-random.spec.ts` (7), `generate-demo-data.spec.ts` (25), `demo-data-summary.spec.ts` (3), `demo-data-seeding.spec.ts` (6) and `scripts/demo-seed.spec.ts` (7).

### Generator tests (`apps/api/src/application/demo/generate-demo-data.spec.ts`)

Each required test, with "today" 2026-11-13 and, where marked, also 2025-11-25, 2026-06-01 and 2027-02-28:

- Two runs for the same today give equal data, and the same JSON.
- First day 2025-10-20 at 111.5 kg; last day today at exactly 101 kg (all four todays).
- Each date once, in order, never after today (all four todays).
- The last 12 days are all logged (all four todays).
- Every day is accepted by `createDayLog` and the goals by `createGoals` (all four todays). `demo-data-seeding.spec.ts` also writes the whole data set through `ReplaceDay` and `ReplaceGoals`.
- Faster loss over the last five weeks: the weight five weeks ago is 3 to 4.2 kg above 101 kg, and the daily loss over those five weeks is more than three times the daily loss before.
- Weekend beer above weekday beer: the average beer volume on Friday and Saturday is more than three times the weekday average, and the weekday average is above zero.

Also tested: about 5 % of days unlogged, weighed on 5 days out of 7, every weight within 0.46 kg of the trend, water, coffee, soda, wine and spirits rules, beer sizes and quantities, alcohol falling over the year and lowest over the last five weeks, evenings out (about once a week, over 70 % on Friday or Saturday, start 19:00 to 22:00, after midnight 30 % to 70 % of the time), 90 % of days with mood and energy, lower energy after an evening over 4 units, higher mood on evenings out, memos on about 10 % of days, at least 15 descriptions and 15 memos, the goals, and refusing a today before 2025-11-25.

### db:seed against the development database

1. Before anything ran, the database held 3 days (2026-11-10 to 2026-11-12, 82.45 kg, "Birthday at Chez Franz") and a goals row (14 units, −0.35 kg/week). All of it had been written within 0.2 s on 2026-11-12, which matches an earlier scripted check. It was not real data (see Deviation 5). `prisma migrate status` listed `20261112145248_weight_plan_and_running_goal` as not applied.
2. `echo no | npm run db:seed`: the migration was applied, the script asked for the name, printed `Nothing was changed: the name did not match.` and exited with code 1. The row counts stayed the same: 3 days, 9 servings, 1 goals row.
3. `echo lifeos | npm run db:seed`: `No pending migrations to apply.`, the question, then:

   ```
   Demo data written to lifeos:
     Days written: 367, from 2025-10-20 to 2026-11-13
     First weight: 111.5 kg on 2025-10-20
     Last weight: 101 kg on 2026-11-13
     Goals: alcohol 14 units a week, running 20 km a week, weight change −0.4 kg a week
     Weight plan: 101 kg on 2026-11-13 to 80 kg on 2027-11-13
   ```

   The whole run, build included, took 8 s.
4. Removal and the empty case: `echo lifeos | npm run db:reset` printed `The database lifeos is empty and up to date.` A second `npm run db:seed` with no input did not ask anything and printed the same summary.

367 of the 390 days are logged (23 gaps, 5.9 %).

### Live routes

A private API ran from `dist/main.js` on port 3100 against `lifeos`, then was stopped.

- `GET /api/goals` → 200 `{"weeklyAlcoholUnits":14,"weeklyRunningKm":20,"planStartDate":"2026-11-13","planStartWeightKg":101,"targetWeightKg":80,"targetWeightDate":"2027-11-13","weeklyWeightChangeKg":-0.4}`
- `GET /api/weight-plan` → 200. Journey 111.5 (2025-10-20) → 101 → 80 kg, progress 0.3333. Status "inside", pace needed −0.4027 kg/week.
- `GET /api/streak` → 200 `{"current":15,"longest":39}`
- `GET /api/weeks/2026-W46` → 200. 5 logged days, 3.91 of 14 units, weight 101.4 → 101 kg, 778 kcal from drinks. Compared with Mon–Fri of W45.
- Additional check, `GET /api/weeks?from=2025-W43&to=2026-W46` → 200, 56 weeks. Average units per week: 15.0 over the first 13 weeks, 10.5 over weeks 14 to 50, 5.9 over the last 5. 21 weeks are over the limit of 14, mostly early in the year.

### Refusals

- Unit tests (`scripts/demo-seed.spec.ts`): production, a `_test` database, and a missing or blank `DATABASE_URL`.
- Live: `NODE_ENV=production node scripts/seed-database.ts` → `Error: db:seed refuses to run when NODE_ENV is production`, exit 1. With `DATABASE_URL` set to `lifeos_test` → `Error: db:seed refuses to write demo data into lifeos_test: databases ending with _test belong to the tests`, exit 1. Both refused before any migration or write, and the row counts stayed the same.

### Other criteria

- No screenshots: this task changes no UI.
- No comments in the new or changed files: a scan for `//` and `/*` found none. No Git command was run. No dependency was added: the PRNG is a 20-line mulberry32. No instruction file addressed to development tools exists. No file mentions the tools used to produce the code.

## Commands

- `npm run build`, `lint`, `format:check`, `test`, `test:integration`; `npx prettier --write` on the new files; `npx tsc -p apps/api/tsconfig.json`.
- `npx prisma migrate status` in `apps/api`, plus read-only `SELECT count(*)` and `SELECT` queries through `pg`, to inspect `lifeos` before seeding.
- `npm run db:seed` three times (declined, confirmed, on an empty database), `npm run db:reset` once, and the two refusal runs of `node scripts/seed-database.ts`.
- `API_PORT=3100 node dist/main.js` in `apps/api`, curl for the routes, then the process was stopped. Nothing listens on 3100. Nothing was listening on 3000. The process on 5173 was not touched.
- The PostgreSQL and Adminer containers were running at the start and are still running.

## Changes

### Part A — Scripts (`apps/api/scripts`, next to db:reset)

- `demo-seed.ts`: pure planning, in the same style as `database-reset.ts`. `planDemoSeed` refuses production, a missing URL and a `_test` database. Also `replacementQuestion` and `formatDemoSummary`. Tests in `demo-seed.spec.ts`.
- `seed-database.ts`: the runner. Loads `.env`, plans, applies migrations, opens the compiled demo database module, asks for the name if data exists, generates the data for the clock's default entry date, writes it, prints the summary.
- `apply-migrations.ts` and `ask-for-database-name.ts`: taken out of `reset-database.ts` so both scripts share them. `reset-database.ts` now uses them and behaves as before (checked live in step 4).
- `apps/api/package.json`: `db:migrate` (`prisma migrate deploy`) and `db:seed` (`npm run build && node scripts/seed-database.ts`). Root `package.json`: `db:migrate` and `db:seed`, which call the API workspace.

### Part B — Generator (`apps/api/src/application/demo`)

- `seeded-random.ts`: mulberry32 with `next`, `chance`, `integer`, `between`, `pick`.
- `demo-timeline.ts`: the days from 2025-10-20 to today, Friday and Saturday nights, the 12-day tail that is always logged, and the alcohol level (1 → 0.55 over the year, then 0.35 over the last five weeks).
- `demo-weight.ts`: the trend (linear with a gentle wave of 0.5 kg until five weeks ago, then −3.5 kg in a straight line), noise of ±0.4 kg, values rounded to 0.1 kg, about 5 days out of 7, exact on the first and last day.
- `demo-drinks.ts`, `demo-evening.ts`, `demo-wellbeing.ts`, `demo-texts.ts` (18 evening descriptions, 17 memos).
- `generate-demo-data.ts`: `generateDemoData(today)` returns `ReplaceDayInput[]` and a `GoalsDraft`. Also `demoGoals` and `oneYearAfter`. The fixed seed is 20251020.
- `demo-data-summary.ts`: days written, range, first and last weight, goals.
- `demo-data-seeding.ts`: `DemoDataSeeding` with `holdsData()` (any logged day or any goal set) and `replaceEverythingWith(demo)`. The latter clears, with `ClearDay`, every logged day the demo data does not hold, then writes each day with `ReplaceDay` and the goals with `ReplaceGoals`. No SQL.

### Wiring

- `apps/api/src/interface/demo/demo-data-database.ts`: builds the Prisma client, the repositories, the system clock and `DemoDataSeeding` for a URL. It re-exports the generator, the summary and `defaultEntryDate` for the script.

### Part C — Documentation

- README: rows for `db:migrate` and `db:seed` in the command table, and a "Demo data" section.
- `docs/specs/0008-demo-data.md` (verbatim) and this report.

## Deviations

1. **The seed script runs the compiled API.** Node's built-in TypeScript support only strips types. It cannot run `src` directly, because the source uses constructor parameter properties and `.js` import specifiers. So `db:seed` builds the API first and loads `dist/interface/demo/demo-data-database.js`. The import is typed against the source module, so the script is still type-checked. `nest build` deletes `dist` first (`deleteOutDir`), so an API started from `dist` keeps running but a watch-mode API may restart.
2. **Migrations run before the confirmation.** The check for existing data reads the goals through the current schema, so pending migrations are applied first. If you decline, no day or goal changes, but the migrations stay applied, as `db:migrate` would leave them.
3. **"Everything will be replaced" includes days outside the demo.** Any logged day the demo data does not hold, including gap days and days before 2025-10-20, is cleared through `ClearDay` before the demo days are written.
4. **Choices not set by the spec:**
   - The generator needs a today after 2025-11-24, so that the five-week fast phase fits.
   - Weights have one decimal, like a bathroom scale.
   - ABVs are left to the defaults (beer 5 %, wine 12 %, spirits 40 %).
   - Days without an evening out have no evening answer, rather than "stayed in".
   - Mood and energy are always given together.
   - On weekend nights the most beers allowed falls from 5 at the start to 3 over the last five weeks. A weekday evening out always has 1 or 2 beers.
   - The target date is the same day one year later; 29 February maps to 28 February.
   - Before 05:00 the default entry date, and so the last demo day, is yesterday.
5. **The development database held data from an earlier check, and it was replaced.** These were the 3 days and the goals row described in Results, written by a script on 2026-11-12. They were not your real entries (82.45 kg, against your 101 kg). The spec asks for `db:seed` against this database, so I confirmed with its name after checking the decline path first.
6. **No progress file.** The task ran in one session without a context reset. I did not create `docs/reports/0008-progress.md` between parts.

## Proposals for later specs

1. Round derived values in API responses: `changeKg` reads `-0.4000000000000057` and `differenceKg` `-5.66e-15` for the demo week. The web app formats them, but the raw values are noisy.
2. Let the seed script run without a full build, for example with a small composition entry point in the API build, so the build does not touch `dist` while a dev API is running.
3. Demo Garmin data (runs matching the weekly 20 km goal) once Garmin import exists.
4. A `db:status` script that wraps `prisma migrate status`.

## Open questions

None.
