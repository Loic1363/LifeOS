# Report 0002 — Technology stack and project skeleton

## Status
Done, including Correction 1 and the plan approval. Every acceptance criterion was verified on this machine. Two open questions remain; neither blocks the work.

## Results

### Prerequisites
| Tool | First check (Correction 1) | Check after approval, start of implementation | Final check, used for all verification below |
|---|---|---|---|
| Node.js | v24.11.1 | v24.11.1 | v26.13.1 |
| npm | 11.6.2 | 11.6.2 | 11.20.0 |
| Docker | missing | 29.9.3 (engine linux/x86_64) | 29.9.3 |
| Docker Compose | missing | v5.7.0 | v5.7.0 |

The Node.js 26 installation completed while the implementation was in progress: `C:\Program Files\nodejs\node.exe` reported v24.11.1 at the start and v26.13.1 later. To rule out any doubt, `node_modules`, every build output and the generated Prisma client were deleted, and `npm ci`, build, lint, format check, tests and integration tests were run again on Node.js v26.13.1. The results below come from that run.

### Versions
| Scope | Package or image | Version |
|---|---|---|
| Root | typescript | 6.0.3 |
| Root | @types/node | 26.6.6 |
| Root | eslint | 10.14.0 |
| Root | @eslint/js | 10.0.1 |
| Root | typescript-eslint | 8.72.2 |
| Root | prettier | 3.10.0 |
| Root | eslint-config-prettier | 10.1.8 |
| Root | vitest | 5.1.0 |
| API | @nestjs/core, @nestjs/common, @nestjs/platform-express, @nestjs/testing | 12.4.2 |
| API | @nestjs/cli | 12.0.12 |
| API | reflect-metadata | 0.2.2 |
| API | rxjs | 7.8.2 |
| API | prisma, @prisma/client, @prisma/adapter-pg | 7.10.1 |
| API | pg | 8.23.1 |
| API | supertest | 7.3.2 |
| API | @types/supertest | 7.2.1 |
| API | unplugin-swc | 2.0.0 |
| API | @swc/core | 1.16.22 |
| Web | react, react-dom | 19.3.1 |
| Web | @types/react, @types/react-dom | 19.3.0 |
| Web | vite | 8.3.8 |
| Web | @vitejs/plugin-react | 6.3.0 |
| Web | @testing-library/react | 16.3.3 |
| Web | @testing-library/dom | 10.4.2 |
| Web | @testing-library/jest-dom | 7.0.1 |
| Web | jsdom | 31.0.0 |
| Image | postgres | 18.6-trixie (arm64 build published) |
| Image | adminer | 6.3.0 (arm64 build published) |

Every version is pinned exactly in the manifests, and `package-lock.json` locks the rest. PostgreSQL 18 is the current stable major; 19 is only available as `19rc1`. Prisma 7 requires a driver adapter for PostgreSQL, so `@prisma/adapter-pg` and `pg` were added as the spec allows.

### Acceptance criteria
- **Prerequisites and plan.** Reported, then approved before any file was written.
- **Install, build, lint, test.** `npm ci` (from the lockfile), `npm run build`, `npm run lint` and `npm run test` all exit 0. `npm run format:check` reports "All matched files use Prettier code style!".
  - API: 3 test files, 7 tests passed.
    - `CheckHealth` with a fake probe: up and down (2 tests).
    - `loadApiConfiguration`: valid, missing variable, invalid port (3 tests).
    - `GET /api/health` with the probe replaced, through supertest: up and down (2 tests).
  - Web: 1 test file, 1 test passed. `App` renders "LifeOS" as a single text node.
- **Database services.** `npm run db:up` pulled the images and started both containers. It waits until both are healthy.
  - postgres: `127.0.0.1:5432->5432/tcp`, status healthy.
  - adminer: `127.0.0.1:8080->8080/tcp`.
  - The data lives in the named volume `lifeos_postgres-data`, which `db:down` keeps.
- **Adminer.** `http://localhost:8080` serves the login page (title "Login - Adminer") with the server field prefilled with `postgres`. A scripted login used system PostgreSQL, server `postgres`, and the user, password and database from `.env`; the password was never printed. Adminer answered `303` to `?pgsql=postgres&username=…&db=lifeos`, then `200` with the page title "Schema: public - postgres - Adminer", a logout control and no error.
- **Health check, database running**, against the built API:
  ```
  HTTP/1.1 200 OK
  Content-Type: application/json; charset=utf-8

  {"status":"ok","database":"up"}
  ```
- **Health check, database stopped with `npm run db:down`**, same API process. The answer came in 99 ms:
  ```
  HTTP/1.1 200 OK
  Content-Type: application/json; charset=utf-8

  {"status":"ok","database":"down"}
  ```
  After `npm run db:up`, the same process answered `{"status":"ok","database":"up"}` again without a restart. `npm run dev:api` (watch mode) was also started once: "Found 0 errors", then `{"status":"ok","database":"up"}`.
- **Integration tests.** `npm run test:integration` with the database running: 1 test file, 2 tests passed. The probe reaches the database in `DATABASE_URL`, and reports a closed port as unreachable.
- **Lint demonstration.** Two temporary imports were added at the top of `apps/api/src/application/health/check-health.ts`: one of the infrastructure layer, and one of `@lifeos/contracts`, the restriction added at plan approval. `npm run lint` exited 1 with:
  ```
  apps\api\src\application\health\check-health.ts
    1:1  error  '../../infrastructure/database/prisma-database-probe.js' import is restricted from being used by a pattern. The application layer must not depend on the infrastructure layer  no-restricted-imports
    2:1  error  '@lifeos/contracts' import is restricted from being used by a pattern. The application layer must not depend on @lifeos/contracts                                              no-restricted-imports

  ✖ 2 problems (2 errors, 0 warnings)
  ```
  Both lines were removed, and `npm run lint` exits 0 again.
- **Web app.** In headless Microsoft Edge 157, the rendered DOM is `<div id="root">LifeOS</div>`, and the page has no `<style>`, stylesheet or `style` attribute. Screenshots:
  - Desktop, 1440×900: `docs/reports/0002-technology-stack/web-desktop.png`
  - Mobile, 390×844: `docs/reports/0002-technology-stack/web-mobile.png`
  
  Both show the single word "LifeOS" in the browser's default font, on the default white page.
- **Documentation.** `docs/architecture.md`, `ADR-0005` and `ADR-0006` were compared programmatically with the blocks in the spec: each matches exactly. The README documents prerequisites, setup and commands, keeps the description and the documentation links, and every link resolves.
- **Compliance.**
  - No comments: hand-written files were scanned for `//`, `/*`, `#` and `<!--`. The only hits were Markdown headings and glob strings such as `src/**/*.spec.ts`.
  - No Git: no Git command was run, and the folder has no `.git` and no hooks.
  - Dependencies: every manifest entry is on the allowed list or was approved (`@testing-library/dom`).
  - No instruction file addressed to development tools exists.
  - No file mentions the tools used to produce the code. The only search hit was random bytes inside the binary `life-goals.mp4`.
  - The generated password (48 characters) exists only in `.env`, in `POSTGRES_PASSWORD` and inside `DATABASE_URL`, and was never printed.

### Structure
- **API layers:**
  - `domain`: empty, with a `.gitkeep`.
  - `application/health`: `DatabaseProbe` interface and `DATABASE_PROBE` token, `HealthReport`, and the `CheckHealth` use case.
  - `infrastructure/database`: `createPrismaClient` (PrismaPg adapter, 2 s connection timeout) and `PrismaDatabaseProbe` (`SELECT 1`).
  - `interface`: configuration, database module, health module, controller and response mapping, `configureApp` (prefix `/api`).
  
  Application and infrastructure classes are plain TypeScript; the NestJS modules build them with factories.
- **Contract types:** `HealthResponse` and `DatabaseStatus` live in `packages/contracts` and are used only by the interface layer.
- **Web layers:** `app` holds `main.tsx` and `App.tsx`. `style`, `ui`, `data` and `features` are empty, each with a `.gitkeep`.
- **Lint boundaries.** One `no-restricted-imports` entry per folder:
  - domain may not import application, infrastructure or interface.
  - application may not import infrastructure or interface.
  - domain and application may not import `@nestjs`, `@prisma`, `pg` or `@lifeos/contracts`.
  - infrastructure may not import interface or `@nestjs`.
  - Web: each layer may not import the layers above it, and style and ui may not import `@lifeos/contracts`.
  - apps/api and apps/web may not import each other, and packages/contracts allows only relative imports.

## Commands
- `node --version`, `npm --version`, `docker --version`, `docker compose version`, `docker info`, plus a search of the disk and registry for other installs.
- `npm view <package> version|dist-tags|peerDependencies|peerDependenciesMeta|engines` and the Docker Hub tag API, to choose versions and check ARM64 support.
- `node -e …` with `node:crypto` to write `.env` from `.env.example` with a generated password, without printing it.
- `npm install`, then for the final run `npm ci` after deleting `node_modules`, `dist`, and the generated client.
- `npm run build`, `npm run lint`, `npm run format`, `npm run format:check`, `npm run test`, `npm run test:integration`.
- `npm run db:up`, `npm run db:down`, `docker compose … ps`, `docker volume ls`, `docker image inspect`.
- `npm run start -w @lifeos/api` and `npm run dev:api`, each with `curl -i http://localhost:3000/api/health`.
- A Node.js script outside the repository that logs in to Adminer through its login form.
- `npm run dev:web`, then `msedge.exe --headless=new --window-size=… --screenshot=…` and `--dump-dom`.
- `npm audit`, `npm ls`, `npm install-scripts ls`.
- `grep` and Node.js scripts for the compliance checks: comments, mentions, dependencies, verbatim documents, password location.

## Changes
- `package.json`, `package-lock.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierignore`, `.gitignore`, `.env.example`
- `.env`: local only, ignored, never to be committed
- `infra/compose.dev.yaml`
- `packages/contracts/`: `package.json`, `tsconfig.json`, `src/index.ts`, `src/health.ts`
- `apps/api/`:
  - Configuration: `package.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `prisma.config.ts`, `prisma/schema.prisma`, `vitest.config.ts`, `vitest.integration.config.ts`
  - Source and tests: `src/main.ts`, `src/domain/.gitkeep`, `src/application/health/*`, `src/infrastructure/database/*`, `src/interface/**`, `test/fake-database-probe.ts`
- `apps/web/`:
  - Configuration: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`
  - Source and tests: `src/app/main.tsx`, `src/app/App.tsx`, `src/app/App.test.tsx`, `test/setup.ts`, plus `.gitkeep` in `src/style`, `src/ui`, `src/data` and `src/features`
- `README.md`
- `docs/architecture.md`
- `docs/decisions/ADR-0005-technology-stack.md`
- `docs/decisions/ADR-0006-database-administration.md`
- `docs/specs/0002-technology-stack.md`
- `docs/reports/0002-technology-stack.md`
- `docs/reports/0002-technology-stack/web-desktop.png` and `web-mobile.png`

Generated and ignored, not hand-written: `node_modules/`, `dist/` folders, `apps/api/src/infrastructure/database/generated/`.

## Deviations
1. **TypeScript 6.0.3 instead of 7.0.2, the current stable release** (confirmed at approval). typescript-eslint 8.72.2, including its canary build, declares `typescript >=4.8.4 <6.1.0` as a peer dependency, and @nestjs/cli 12.0.12 bundles `typescript ~6.0.2`.
2. **Prisma 7.10.1 instead of 8.0.0-rc.33** (confirmed at approval). The `latest` tag of `prisma` points to a release candidate. 7.10.1 is the newest stable release, and it is also `latest` for `@prisma/client`.
3. **A single root `.env` instead of `infra/.env`** (approval, answer 5). Compose reads it through `--env-file` in `db:up` and `db:down`. The API, `prisma.config.ts` and the integration test config load it with `process.loadEnvFile`. `infra/.env` and `infra/.env.example` do not exist.
4. **`@testing-library/dom` 10.4.2 is declared in the web workspace** (approval, answer 2). It is a required peer dependency of `@testing-library/react` and `@testing-library/jest-dom`.
5. **What the spec file contains.** `docs/specs/0002-technology-stack.md` holds the original task, then Correction 1, then the plan approval, each verbatim. The approval is included because it changes requirements: the root `.env` and the extra import restrictions.
6. **README "Status" section replaced.** It said the stack and commands would be documented later; it is now replaced by "Prerequisites", "Setup" and "Commands". The description and the documentation links are unchanged.
7. **Two integration tests instead of one**, as listed in the approved plan: the second checks that an unreachable server is reported as such.
8. **`.env` must exist before `npm install`.** The `postinstall` script runs `prisma generate`, and Prisma 7 refuses to load `prisma.config.ts` without `DATABASE_URL`. Without `.env`, it fails with `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL`. The README puts the `.env` step first.
9. **API network binding.** The API listens on all interfaces, which is the NestJS default; the spec only defines the port. The database ports are bound to 127.0.0.1 as required.
10. **Prettier defaults.** No Prettier config file; Prettier's defaults (double quotes, 80 columns) were applied to every file. `docs/` is excluded so that specs, reports and ADRs stay verbatim.
11. **`db:up` waits for health.** It uses `--wait`, so it returns only when PostgreSQL and Adminer are healthy.
12. **Screenshot location.** The screenshots are stored next to the report, in `docs/reports/0002-technology-stack/`.

## Proposals for later specs
1. A configurable listening host for the API (for example `API_HOST`), decided together with the deployment to the Pi.
2. A Vite development proxy from `/api` to the API, when the data layer gets its first client.
3. Make `prisma generate` independent of `DATABASE_URL` (for example by reading it only for migration commands), so a fresh clone can run `npm install` before `.env` exists.
4. Re-evaluate TypeScript 7 once typescript-eslint supports it, and Prisma 8 once it is stable.
5. Resolve the `minimatch` advisory (see open question 2) once ESLint and typescript-eslint ship a fixed dependency, or with an `overrides` entry if you prefer it sooner.

## Open questions
1. **Blocked install scripts.** npm 11.20 did not run the install scripts of three packages, because they are not covered by an `allowScripts` setting:
   - `@swc/core@1.16.22`: postinstall
   - `prisma@7.10.1`: preinstall
   - `@prisma/engines@7.10.1`: postinstall
   
   Everything in this report works without them. Do you want them approved (`npm install-scripts approve`), denied explicitly, or left as they are?
2. **`npm audit` findings.** It reports 10 moderate vulnerabilities. All of them come from one advisory: `minimatch` >=7.0.0 <11.0.1, a denial of service through glob expansion. It is reached only through `eslint`, `@eslint/js` and `typescript-eslint`, which are development lint tools that never run in the application. Do you accept this until upstream releases a fix, or do you want an `overrides` entry now?
