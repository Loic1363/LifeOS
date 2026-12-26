# Report 0083 — Database address errors and CI hardening

## Status
Done. Parts A to D are implemented. No error raised while parsing `DATABASE_URL` shows the address or its password any more, and tests prove it. The CI installs without package scripts, and its database password is built from the run. Nothing stopped the work: every fact in the spec matched the code, and no dependency needs its install script.

`infra/Dockerfile`, the Prisma migrations, the root `postinstall` script and the interface are unchanged. There is no release and no version change.

## Results
| Check | Where | Result |
|---|---|---|
| `npm ci --ignore-scripts --no-audit --no-fund` | temporary copy | passed, 585 packages, 34 s |
| `npm run build` with `DATABASE_URL=postgresql://build:fictional-0083@localhost:5432/build` | temporary copy | passed (contracts, Prisma client generated, API, web) |
| `npm run lint` | temporary copy, then repository | passed |
| `npm run format:check` | temporary copy, then repository | passed |
| `npm run test` | temporary copy | 1 web failure (see below), everything else passed |
| `npm run test` | repository | passed: contracts 539, API 5,187 (+2 skipped), web 5,074, updater 202, release 23 |
| `npm run test:integration` | repository | passed: 42 files, 431 tests. Printed target: `host 127.0.0.1:5432, database lifeos_test` |
| Touched specs while working | repository | 7 files, 149 tests passed |

- **Web failure in the copy:** `studio-drinks-tabs.test.tsx > a failed answer > can be asked again` timed out waiting for an alert (1,223 ms; the whole file took 47 s). It passed when its file was run alone in the copy (53 of 53), and in the full run in the repository. No web code changed, so this is timing under load.
- **Install scripts:** with `--ignore-scripts`, `@prisma/engines` gets no schema engine at install. The Prisma CLI puts it in place by itself the first time it runs (`ensureNeededBinariesExist`, seen during `prisma generate` in the copy).
  - `@swc/core`'s postinstall only checks the native binding and falls back to wasm.
  - `prisma`'s preinstall only checks the environment.
  - `sharp` has no install script.
  - So no dependency needs its install script, and the CI steps keep their order: Build builds the contracts and the Prisma client before Lint and the tests.
- **Not run locally:** the workflow itself, on Linux. On the runner, the CLI will fetch the Linux schema engine the same way. The CI of the pull request is the final check.
- **No build in the repository:** the project lead's preview was running (API on 4000 served from `apps/api/dist`, web on 5173), and `npm run build` empties that folder. The build ran in the temporary copy, whose sources matched the repository file for file, except the progress file. The preview was still running at the end, with the same processes.

## Commands
- Temporary copy: made with `tar` from the repository root, leaving out `.git`, `node_modules`, `dist`, `coverage`, `.cache`, `.env`, the generated Prisma client, `*.tsbuildinfo`, `docs/private` and `infra/data`. It only had `.env.example` and `infra/.env.production.example`.
- In the copy: `npm ci --ignore-scripts --no-audit --no-fund`; `DATABASE_URL=… npm run build`; `npm run lint`; `npm run format:check`; `npm run test`; `npx vitest run src/app/studio-drinks-tabs.test.tsx` in `apps/web`. The copy was then deleted.
- In the repository: `npm run lint`, `npm run format:check`, `npm run test`, `npm run test:integration`. Also `npx vitest run` on the 7 touched specs, `npx tsc --noEmit -p apps/api/tsconfig.json`, and a plain `node` import of the changed modules without the source import hook. No script was run.

## Changes
- **`apps/api/src/infrastructure/database/utc-session.ts`:** adds `parseDatabaseUrl` and `INVALID_DATABASE_ADDRESS`.
  - It uses `URL.parse`, so no `TypeError` is ever created. On an invalid address it throws `new Error("DATABASE_URL is not a valid database address")`, with no cause, no input and no part of the address.
  - `withUtcSession` now uses it.
- **Callers:** these now use `parseDatabaseUrl`, with `.ts` imports as their neighbours have:
  - `apps/api/test/integration/test-database-url.ts`: `databaseNameOf` and `withDatabaseName`. The missing name error is now "DATABASE_URL does not name a database".
  - `apps/api/scripts/database-target.ts`: its own `parsedAddress` is removed.
  - `apps/api/scripts/operations/database-names.ts`
  - `apps/api/scripts/operations/postgres-client.ts`: both clients.
- **Search for other places:** every `new URL(` and `URL.parse` in `apps`, `packages` and `tools` was checked.
  - The five above were the only places of ours that parse `DATABASE_URL`.
  - `scripts/preview/preview-database.ts` catches the error and throws a fixed message without a cause: no leak, left unchanged, tests added.
  - `pg` parses the address itself in `operations/instant-correction.ts` (`unaskedSessionZone`). Its only caller, `settleInstants`, passes the address through `withUtcSession` first, so an invalid address is refused before `pg` sees it. Left unchanged.
  - The other `new URL(` calls take file paths or web addresses.
- **New `apps/api/test/database-address-leaks.ts`:** the fictional password `leaky-secret-0083`, an address without a database name, an address with port 99999, and `addressFreeFailureOf`. That function checks that neither the message nor `util.inspect` (with `showHidden`) contains the password or the address, and that the error has no `cause` and no `input`.
- **Tests:** added to `utc-session.spec.ts`, `test-database-url.spec.ts`, `database-target.spec.ts`, `operations/operations.spec.ts`, `database-reset.spec.ts`, `demo-seed.spec.ts` and `preview/preview-database.spec.ts`.
  - They test both bad addresses on every public function that parses one: the five modules above, plus `planDatabaseReset`, `planDemoSeed` and the three preview functions.
  - They also check that valid addresses keep their encoded characters, ports, options and default port.
- **`.github/workflows/ci.yml`:** `POSTGRES_PASSWORD` and the password in `DATABASE_URL` are now `ci-${{ github.run_id }}-${{ github.run_attempt }}`, and the install is `npm ci --ignore-scripts --no-audit --no-fund`. Nothing else changed, and no secret was created. `ci-throwaway` remains only in the copy of the spec and in this report.
- **`docs/operations/releases.md`:** step 1 of the checks gives the new install command and says what the Build step now does instead. The doc never described the CI password, so nothing was added about it.
- **`docs/ideas.md`:** under Technical, an entry on the focus of the `AppShell` navigation drawer. It says the point comes from reading the code and must still be confirmed in a browser. `AppShell` is unchanged.
- **`docs/specs/0083-database-address-and-ci-hardening.md`:** the spec, verbatim.

## Deviations
- **Extra tests:** the leak tests also cover `planDatabaseReset`, `planDemoSeed` and the preview functions, because they parse the address through the helpers above. None of their sources changed.
- **Accepted addresses:** `parseDatabaseUrl`, `withUtcSession`, `withDatabaseName` and the two PostgreSQL clients accept an address without a database name, as before: they don't need one. The tests check that they keep working with it, rather than expecting an error.

## Proposals for later specs
1. `npx tsc --noEmit -p apps/api/tsconfig.json` fails on a file this task didn't touch: `src/interface/statistics/statistics-readings.controller.spec.ts(59,7)`, where a `string` is given where `"en" | "fr"` is expected. Neither the build nor lint type-checks spec files, so the CI doesn't see it. Fix it, and consider a type-check step in the CI.
2. `studio-drinks-tabs.test.tsx > a failed answer > can be asked again` can time out under load. Give its wait for the alert more time.

## Open questions
None.
