# Task 0002 — Technology stack and project skeleton

## Mode
Plan first. Before writing any file, (1) report the versions of Node.js, npm and Docker (with Docker Compose) installed on this machine, and stop immediately if one is missing; (2) present your implementation plan: workspace layout, every package you will add with its version, configuration files, how lint rules enforce the layers, the health check flow through the layers, the tests, and the commands. Then stop and wait for approval.

## Standing rules
1. Never run any git command, never create Git hooks.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.

## Context
Report 0001 is accepted. Read docs/architecture.md, docs/decisions/ and docs/design/visual-reference.md first. This task records the technology stack and builds an empty but complete skeleton: workspace, database services, API with a health check, web app shell, tests and lint-enforced layers. There is no data model and no screen yet: the design system comes in its own task, and no screen exists before it.

## Allowed dependencies
Use the current stable versions and report them. Anything not listed requires stopping and asking.
- Root: typescript, @types/node, eslint, @eslint/js, typescript-eslint, prettier, eslint-config-prettier, vitest.
- API: @nestjs/core, @nestjs/common, @nestjs/platform-express, @nestjs/testing, @nestjs/cli, reflect-metadata, rxjs, prisma, @prisma/client, supertest, @types/supertest, unplugin-swc, @swc/core. If the current Prisma major version requires a driver adapter for PostgreSQL, also @prisma/adapter-pg and pg.
- Web: react, react-dom, @types/react, @types/react-dom, vite, @vitejs/plugin-react, @testing-library/react, @testing-library/jest-dom, jsdom.
- Container images: the official postgres image (current stable major, pinned) and the official adminer image. Both must support ARM64.

## Part A — Workspace
- npm workspaces at the root with apps/api, apps/web and packages/contracts.
- A shared strict TypeScript base configuration extended by each workspace.
- ESLint (flat config) and Prettier at the root. Layer boundaries from docs/architecture.md are enforced with ESLint's built-in no-restricted-imports rule, configured per folder.
- Root scripts: build, test, lint, format, dev (API and web together is not required; separate scripts are fine), and db:up / db:down for the database services.
- A .gitignore covering dependencies, build output, environment files and local database data.
- engines field set to the current Active LTS major of Node.js.

## Part B — Database services
- infra/compose.dev.yaml with two services: postgres and adminer. Ports bound to 127.0.0.1 only. Postgres data in a named volume.
- Credentials come from infra/.env, which is never committed. Provide infra/.env.example with placeholder values. Create a local infra/.env with a generated development password and never print the password.
- Adminer opens at http://localhost:8080 and connects to the postgres service.

## Part C — API (apps/api)
- NestJS application listening on a port from configuration, with the global prefix /api.
- Folders follow the API layers of docs/architecture.md: domain, application, infrastructure, interface.
- Prisma with a PostgreSQL datasource configured from the environment. No models and no migration yet.
- GET /api/health returns HTTP 200 with JSON { "status": "ok", "database": "up" } when the database answers a trivial query, and { "status": "ok", "database": "down" } when it does not. The flow is: controller (interface) → use case (application) → database probe interface defined in application → Prisma implementation (infrastructure).
- packages/contracts exports the TypeScript type of the health response, used by the API.
- Tests with Vitest: unit tests of the use case with a fake probe (up and down); an HTTP test of the endpoint with the probe replaced (no database needed); one integration test against the real database, run by a separate script test:integration.

## Part D — Web (apps/web)
- React with Vite and TypeScript, single-page application.
- Folders follow the web layers of docs/architecture.md: style, ui, data, features, app.
- The app renders a single unstyled text node "LifeOS". No styling, no font, no color: the design system task will build the first screen.
- One Vitest test with Testing Library checks that the app renders.

## Part E — Documentation
- Replace docs/architecture.md with exactly the content between the markers below.
- Update README.md: prerequisites (Node.js Active LTS, npm, Docker with Compose), and the commands to install, start the database services, run the API, run the web app, build, lint and test. Keep the existing description and documentation links.

--- BEGIN ARCHITECTURE ---
# LifeOS — architecture

## Constraints
- Runs on a Raspberry Pi 5 (ARM64 Linux), reachable only from the local network, including through the project lead's VPN (ADR-0003).
- Garmin data arrives through manual exports (ADR-0004).
- English only (ADR-0001).
- Technology stack in ADR-0005; database administration in ADR-0006.

## Repository layout
| Folder | Content |
|---|---|
| apps/api | HTTP API, NestJS |
| apps/web | Browser application, React |
| packages/contracts | Request and response types shared by the API and the web app |
| infra | Container definitions for the database services |

packages/contracts depends on nothing. apps/api and apps/web may depend on packages/contracts, never on each other.

## API layers
Bottom to top. A layer may only depend on layers below it.

| Layer | Location | Responsibility |
|---|---|---|
| Domain | apps/api/src/domain | Entities, value objects and rules in plain TypeScript. No framework, no database. |
| Application | apps/api/src/application | Use cases, and the interfaces they need from the outside (repositories, probes, importers). |
| Infrastructure | apps/api/src/infrastructure | Implementations of application interfaces: Prisma, files. |
| Interface | apps/api/src/interface | NestJS controllers and modules, HTTP mapping, wiring. |

## Web layers
Bottom to top. A layer may only depend on layers below it.

| Layer | Location | Responsibility |
|---|---|---|
| Style | apps/web/src/style | Design tokens and themes. The only place where colors, fonts and sizes are defined. |
| UI | apps/web/src/ui | Generic presentational components built on the tokens. |
| Data | apps/web/src/data | API client and data access, using packages/contracts. |
| Features | apps/web/src/features | Screens and feature components. |
| App | apps/web/src/app | Entry point, routing, providers. |

## Principles
- Layer boundaries are enforced by lint rules, so a violation fails the build.
- All visual styling lives in the style layer.
- The database schema changes only through versioned migrations.
- Every public behavior has tests.
--- END ARCHITECTURE ---

## ADRs to record verbatim

docs/decisions/ADR-0005-technology-stack.md:
--- BEGIN ADR-0005 ---
# ADR-0005 — Technology stack

Status: Accepted

## Context
LifeOS needs a fully custom interface, a typed and testable codebase built with mainstream professional tools, and must run on a Raspberry Pi 5. All-in-one dashboard tools impose their own look and are rejected.

## Decision
TypeScript everywhere, in strict mode. The browser application is a React single-page application built with Vite. The API runs on Node.js (Active LTS) with NestJS. The database is PostgreSQL, accessed through Prisma with versioned migrations. The repository is an npm workspaces monorepo with apps/web, apps/api and packages/contracts, where shared request and response types live. Tests use Vitest; linting and formatting use ESLint and Prettier; layer boundaries are enforced by lint rules. Services run in containers with Docker Compose.

## Consequences
One language across the product, with types shared between client and server. PostgreSQL requires a running database service, provided by Docker Compose on the development machine and on the Pi. Every package and container image must support ARM64. Garmin FIT files can be decoded with Garmin's official JavaScript SDK when the import is designed.
--- END ADR-0005 ---

docs/decisions/ADR-0006-database-administration.md:
--- BEGIN ADR-0006 ---
# ADR-0006 — Database administration through Adminer

Status: Accepted

## Context
The project lead wants to browse tables and run SQL from a web page. phpMyAdmin only supports MySQL and MariaDB.

## Decision
Adminer runs as a separate container next to PostgreSQL. It is bound to the local machine in development and reachable only from the local network or the VPN on the Pi. It is a maintenance tool: the application never depends on it.

## Consequences
Direct edits in the database bypass application rules and are the project lead's responsibility. Adminer requires a password; credentials come from environment files that are never committed.
--- END ADR-0006 ---

## Acceptance criteria
- [ ] Prerequisites reported and plan approved before implementation.
- [ ] npm install, npm run build, npm run lint and npm run test succeed, with test counts reported.
- [ ] npm run db:up starts postgres and adminer; Adminer at http://localhost:8080 connects to the database (reported).
- [ ] With the database running, GET /api/health returns database "up"; with it stopped, "down" (both reported with the real responses).
- [ ] npm run test:integration passes with the database running.
- [ ] A forbidden import between layers makes npm run lint fail: demonstrate it once with a temporary import, report the error, then remove it.
- [ ] The web app renders "LifeOS" with no styling.
- [ ] docs/architecture.md matches the dictated text; README.md documents prerequisites and commands; both ADRs match their text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Data model and migrations, design tokens and any styling, screens, Garmin import, deployment to the Pi, authentication, backups.

## Final instruction
Save this specification verbatim as docs/specs/0002-technology-stack.md and your report as docs/reports/0002-technology-stack.md (Report 0002 — Technology stack and project skeleton: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

# Task 0002 — Correction 1

The Mode section of Task 0002 is replaced by the following. Save Task 0002 verbatim with this correction appended, as standing rule 11 requires.

## Mode
Plan first. Docker Desktop and Node.js 26 LTS have now been installed. Report the versions of Node.js, npm, Docker and Docker Compose. A missing or unexpected prerequisite never stops the task: report it and continue.

Then present your plan and stop:
1. Your choices as a numbered list, one decision per item: workspace layout, every package with its version, configuration files, how lint rules enforce the layers, the health check flow through the layers, the tests, the commands.
2. Your questions as a separate numbered list.

Do not write any file before the plan is approved. The approval will answer your items and questions by number.

The engines field uses Node.js 26, the current Active LTS.

Plan approved with the following answers and changes.

Changes to the plan:
- Layer enforcement: api domain and api application must also not import @lifeos/contracts; contract types belong to the interface layer. Web style and web ui must also not import @lifeos/contracts.

Answers:
1. The project lead has rebooted and started Docker Desktop and Node.js 26. Check the prerequisites again first. Then implement. If anything is still missing at verification time, report the affected criteria as unverified with the exact error.
2. Yes, declare @testing-library/dom explicitly in the web workspace.
3. Confirmed: TypeScript 6.0.3 and Prisma 7.10.1. Record both under Deviations with the reasons you gave.
4. Yes, an empty .gitkeep in each empty layer folder.
5. Use a single .env at the repository root, with a committed .env.example. Compose reads it through --env-file in the db:up and db:down scripts; the API loads it with process.loadEnvFile from the root. Remove infra/.env and apps/api/.env from the plan. The password exists in one file only and is never printed.
6. Yes, use the installed Microsoft Edge in headless mode for the screenshots.

Proceed with the implementation, then verify, write the report, and print it in full.
