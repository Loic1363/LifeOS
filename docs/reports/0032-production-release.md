# Report 0032 — Production release: images, versions, CI, backups, Pi runbook

## Status

Complete on the development side. The ten acceptance criteria are met on this PC: the images build for amd64 and arm64, the production stack ran from them on port 8090 with a scratch data folder, and every check passes. Nothing ran on the Raspberry Pi or on GitHub: the workflows were checked by running their steps in a clean Linux container, not on GitHub (Deviations 25). Read these first:

- **Before you start your API.** Nothing changes in `.env`, and there is no new migration. `npm install` must run once: the repository gained the workspace `tools/release` (no new dependency).
- **`lifeos` was only read.** Read for Part F only: counted read-only at 22:13, exported read-only, counted again at 22:13 and at 23:27, unchanged (43 tables, 1,944 rows). Its last migration is still `20261119200000_files_lock`: the migration of Task 0031 has not been applied to it. That is harmless for the move: on its first start the Pi will take a backup and then apply it.
- **Your processes.** Nothing listened on 4000, 4100, 5173, 5174 or 8090 when I started at 21:40, and nothing listens there now. Docker Desktop was stopped: I started it and ran `npm run db:up`.
- **Four corrections came from running things for real.** These are fixed, not open:
  - a refused rename lost the focus;
  - `docker compose restart` started the migrations before the database;
  - the Prisma CLI ended up in the API image;
  - the override folders could not be restored on a mounted folder.
- **Pre-existing tests failed on Linux.** Five web tests need the Brussels time zone: the CI job now sets it. Three Files tests assume a drive that ignores the case of names, like Windows; the Pi's drive does not. Those assertions now run only where the drive ignores case. This also raises a question about Quick access on the Pi (Open questions 1).
- **Correction A is proven.** Under emulation, the arm64 tools image ran `prisma migrate deploy` on a scratch database with the arm64 schema engine. The arm64 API image loaded sharp and made a thumbnail.

`docs/reports/0032-progress.md` was updated after each of the seven phases. It is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Monday 23 November 2026 between 23:24 and 23:27, after the last code change, with nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes (17 s) |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 22 files / 328 tests, api 217 / 3387 and 1 skipped, web 135 / 2800, release 1 / 18 |
| `npm run test:integration` | 25 files / 288 tests |

The skipped API test is the POSIX symbolic link test, which cannot run on Windows. On Linux it runs, and the two case-insensitive assertions are skipped instead.

| Moment | contracts | api | web | release | integration |
| --- | --- | --- | --- | --- | --- |
| Start of the task (Report 0031) | 21 / 320 | 206 / 3304 | 133 / 2765 | — | 24 / 286 |
| After Phase 1, 21:50 | not run | not run | 135 / 2796 | — | not run |
| After Phase 2, 21:54 | built | 216 / 3369 | unchanged | — | 1 new test run |
| After Phase 3, 22:03 | unchanged | unchanged | 135 / 2800 | — | unchanged |
| After Phase 4, 22:15 | unchanged | 217 / 3385 | unchanged | — | unchanged |
| After Phase 6, 23:24 | 22 / 328 | 217 / 3387 | 135 / 2800 | 1 / 18 | 25 / 287 and 1 skipped on Linux |
| End, 23:27 | 22 / 328 | 217 / 3387 | 135 / 2800 | 1 / 18 | 25 / 288 |

The web bundle is 1,207 kB (gzip 359 kB), as before.

### The CI steps in a clean Linux container

No workflow validator is installed here, and adding one would be a new dependency. Prettier's YAML parser accepts both workflows. To check the steps themselves, I ran them as `ci.yml` does, in `node:26.13.1-trixie-slim` against a `postgres:18.6-trixie` container. The copy of the repository had no `node_modules`, `.env` or build output.

| Step | Time | Result |
| --- | --- | --- |
| `npm ci` | 154 s | passes |
| `npm run build` | 52 s | passes, after the fix below |
| `npm run lint` | 91 s | passes, after the fix below |
| `npm run format:check` | 17 s | passes, after converting line endings |
| `npm run test` | 247 s | passes with `TZ=Europe/Brussels`: contracts 328, api 3386 and 2 skipped, web 2800, release 18 |
| `npm run test:integration` | 56 s | 25 files / 287 and 1 skipped |

Problems the run found, all fixed:

- `npm run build` stopped on `tools/release`, which has no build script: the root `build` now uses `--if-present`, like `test`.
- ESLint refused the Node globals of `infra/images/copy-dependency-closure.mjs`: `process` is now imported.
- Five web tests fail outside the Brussels time zone: the CI job sets `TZ: Europe/Brussels`.
- Three Files tests assume a case-insensitive drive: see Deviations 21.
- `ci.yml` had Windows line endings: see Deviations 27.

npm 11.20 no longer runs the install scripts of dependencies, so Prisma's schema engine is not downloaded by `npm ci`. Prisma fetched it at the first `migrate deploy` of the integration tests. The images download it explicitly (Deviations 4).

**Expected durations on GitHub's free runners:**

- a pull request or a push to `main`: about 10 to 15 minutes;
- a release: about 20 to 25 minutes in all, made of the checks, about 5 to 10 minutes of images on a cold cache, and one minute for the GitHub Release.

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Images build for amd64 and arm64; the stack starts locally on a free port with a scratch data folder, serves the web app and the API through the proxy, runs migrations once, survives a restart | Met. Port 8090, project `lifeos-prodcheck`. Details under "The production stack, run locally". |
| 2 | Trusted proxy: forged headers from an untrusted source ignored; device address correct through the proxy | Met: unit and HTTP tests, and live through nginx and from another container. |
| 3 | `npm run release` changes the version, writes the changelog section, prints the git commands, runs no git command | Met on a scratch copy of the repository. A test also checks that no release source starts a process. |
| 4 | `ci.yml` and `release.yml` exist, use pinned official actions and least permissions, documented; `github-setup.md` lists your steps | Met. Run on GitHub: not possible from here. |
| 5 | Backups created, rotated by the retention rule, taken before a migration, restored into a `_test` database with matching row counts; restore refuses a non-test database without the flag | Met, in development and inside the stack. |
| 6 | Export and import round trip matches row counts; `lifeos` only read | Met. |
| 7 | Settings shows About with version, commit, migration level and last backup | Met, in development and from the production stack. |
| 8 | Runbook and release documents exist, with no IP address, password or personal name | Met. Checked by a search for addresses and secrets. |
| 9 | Part I works and is tested | Met, in tests and in a browser. |
| 10 | Build, lint, format:check, test, test:integration pass; real counts, image sizes and build times | Met. |

### Your answers and corrections, as built

| Point | What was built |
| --- | --- |
| Answer 1, tools image | `lifeos-tools` is `postgres:18.6-trixie` plus three things: the Node binary with the one library it lacks (`libatomic`); the dependency closure of `prisma` and `pg` only; the scripts and the API source modules they load. It runs `migrate`, `backup:service`, `backup:now`, `backup:list`, `backup:restore`, `backup:verify`, `data:import` and `files:reset-password`. |
| Answer 2 | No Adminer in `compose.prod.yaml`. |
| Answer 3 | The 10 newest `pre-migration` backups are kept apart from the 7/4/12 rule. |
| Answer 4 | `npm run release` prints the release-branch commands, the pull request step, then the tag on `main`. `releases.md` documents the flow. |
| Answer 5 | `latest` only for versions without a pre-release part. The environment file names `LIFEOS_VERSION`; the runbook says never `latest`. |
| Answer 6 | Daily at `BACKUP_TIME` (03:30), plus one at start when the last daily or manual backup is more than 24 hours old. The time zone is `TZ` from the environment file (`Europe/Brussels` by default), passed to every service. |
| Answer 7 | `backup:verify` uses `lifeos_verify_test`, drops it after a match, and keeps it on a mismatch. It never touches `lifeos_test`. |
| Answer 8 | Windows-like labels in the "Type" column and its sort only. |
| Correction A | Prisma's schema engine is downloaded for the target (`PRISMA_CLI_BINARY_TARGETS`) and the build fails if the file is missing. sharp's packages are installed for the target (`--os`, `--cpu`, `--libc`). Proof is under "Correction A". |
| Correction B | With `--production` (and always in `backup:restore` on the Pi, where `--production` is required), a manual backup of the current database comes first. A failure stops the restore; this was tested by pointing the backups at a file: "nothing was restored", and a marker row stayed. |
| Correction C | Load into `<database>_incoming`, compare every table's row count with the `COPY` blocks of the dump, then swap the names. Connections are refused and ended during the renames. The previous database is renamed `<database>_before_<UTC time>` and kept; the DROP statement is printed. It is dropped only for a `_test` target or when it held no table (the first import). A mismatch keeps `<database>_incoming` for inspection. |
| Correction D | `LIFEOS_NETWORK_SUBNET` defaults to `172.30.80.0/24`, with the proxy at `.10` (`LIFEOS_PROXY_ADDRESS`). Runbook step 5 reads the first three numbers from the environment file and searches the Pi's addresses, every routing table (the VPN's included) and the Docker networks. It explains how to choose another range; the document itself names no address. |
| Correction E | Table "Pinned actions" below. |
| Correction F | Nothing moves Docker's data or changes a Docker setting. The logs are capped per service in the compose file. The runbook removes old LifeOS images by name and forbids pruning. |
| Correction G | Today's rule trusts `X-Forwarded-For` when the connection comes from any loopback address. Empty `TRUSTED_PROXY` means exactly that, which a test checks. With `TRUSTED_PROXY` set, only the listed addresses are trusted, loopback included or not. |

### Pinned actions

Read from the GitHub API (`/releases/latest`, then `/commits/<tag>`) on 23 November 2026. Only GitHub's own actions are used; `docker buildx` and `gh` are run as commands, since both are installed on the runners.

| Action | Release tag | Full commit SHA | Runs on |
| --- | --- | --- | --- |
| `actions/checkout` | v7.0.1 (published 20 July 2026) | `3d3c42e5aac5ba805825da76410c181273ba90b1` | node24 |
| `actions/setup-node` | v7.1.0 (published 8 October 2026) | `949feb2413d6458794dcd2491c4babbbce0c15c1` | node24 |

Permissions are as follows.

| Job | Permissions |
| --- | --- |
| `ci.yml` | `contents: read` |
| `release.yml`, by default | `contents: read` |
| Image job | `packages: write` |
| GitHub Release job | `contents: write` |

Every checkout sets `persist-credentials: false`. The only secret is the built-in `GITHUB_TOKEN`.

### Images

| Image | Base (pinned by digest) | Download (compressed) | On this PC, amd64 |
| --- | --- | --- | --- |
| `lifeos-api` | `node:26.13.1-trixie-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc` | 126 MB | 531 MB |
| `lifeos-web` | `nginx:1.30.7-alpine@sha256:caf4e1e032a20f9c3c5e28fc7f25ffd768ad8677b4975c54193075997b3a97e3` | 26 MB | 94 MB |
| `lifeos-tools` | `postgres:18.6-trixie@sha256:e3d24f6906d0760bf4da0dae872415391ededefad23fd471c47dc53b0ddf3c42` | 277 MB | 1,169 MB |

- **Download sizes** are the same for arm64.
- **"On this PC"** is Docker Desktop's figure for the containerd store, which holds the compressed layers and the unpacked image together.
- **`lifeos-tools` shares its base layers** with the `postgres` service.
- **What the tools image adds:** the Node binary (144 MB unpacked) and the closure of `prisma` and `pg` (246 MB unpacked, mostly the Prisma CLI: its studio and pglite come with it).
- **What the API image's `node_modules` holds:** 127 MB, of which Prisma's client runtime is 72 MB.
- **Users:** the API runs as `node`, overridden in the compose file by the owner of the share; the web image runs as `nginx` on port 8080; the tools image runs as `postgres`, also overridden by the owner of the share.

| Build on this PC | api | web | tools |
| --- | --- | --- | --- |
| amd64, first build | 60 s | 9 s | 11 s |
| amd64, after a code change | 25 s | — | 2 to 8 s |
| arm64 | 37 s | 7 s | 23 s |
| Both platforms in one build, `--no-cache` | 55 s | 27 s | 44 s |

The arm64 builds take no longer than amd64 because no build step runs on arm64: everything runs on the build machine and the final stages only copy files. The release workflow therefore needs no emulation.

### Correction A, under emulation

| Check | Result |
| --- | --- |
| arm64 API image: load sharp, make a thumbnail | `arch arm64`, sharp 0.35.5, libvips 8.18.7, a 64 × 48 PNG turned into a 32 × 24 WebP. `@img/sharp-linux-arm64` and `@img/sharp-libvips-linux-arm64` are installed; the ELF machine field of the native module is `0xb7` (AArch64). |
| arm64 tools image: `migrate` on a scratch database of the stack | 16 migrations applied with `schema-engine-linux-arm64-openssl-3.0.x`, ELF machine `0xb7`. `node` reports `arm64`, `pg_dump` 18.6. |

### The production stack, run locally

Project `lifeos-prodcheck` on port 8090, with `LIFEOS_DATA_DIR` and `FILES_ROOT` in the scratchpad and the amd64 images tagged locally.

| Check | Result |
| --- | --- |
| `up -d` | 20 s. `migrate` applied the 16 migrations to the empty database without a backup ("the database is empty"); `backup` took its catch-up backup; `api` and `proxy` healthy. |
| Through the proxy | `/` 200 `text/html`; the deep link `/files/Photos` 200; `/api/health` → `{"status":"ok","version":"0.1.0-check","database":"up"}`; `/api/about` with release date, commit, 16 migrations, Europe/Brussels and the backup; an unknown `/api/…` 404. `index.html` is sent with `Cache-Control: no-cache`; the server token is hidden. |
| Restart | `docker compose restart` restarts everything at once, ignoring the health conditions. `migrate` failed the first time, because the database was not ready yet; the API was not affected. Fixed: `migrate` and the backup service now wait up to 60 s for the database. After the fix, `migrate` exits 0. `down` then `up -d`: data kept, Files password still set. |
| Migrations once | Each later start logs "up to date" and takes no backup. With the table and the record of the last migration removed, the next `up -d` took `lifeos-…-pre-migration` and then applied the migration once. |
| Files through the proxy | Unlock with the password; a folder; a WebP thumbnail (sharp in the image, cache written under `cache/`); a range request answered 206; a 200 MB upload in 1.4 s (no body limit, no buffering), then trashed and the trash emptied. |
| Override | `config/missions.json` placed in the data folder: the API logs "Using the override /overrides/config/missions.json". |
| Backup service | `docker compose stop backup` ends it in 0.6 s ("The backup service stopped."). |

### Trusted proxy

| Check | Result |
| --- | --- |
| Domain | `client-device.spec.ts`: empty setting = loopback; a list of addresses, normalised; refusal of a name or a range; a trusted proxy's last entry is read; a forged header from any other peer is ignored, loopback peers included once a list is set. |
| HTTP | `files-lock.controller.spec.ts`: with a configured proxy that is not the connection, a forged `X-Forwarded-For: 10.8.0.2` is ignored. With the connection listed, the header is read, and wrong passwords are counted per device behind it. |
| Configuration | `TRUSTED_PROXY=proxy` stops the start-up with a message naming the entry. |
| Live, from this PC through nginx, with `X-Forwarded-For: 127.0.0.1` | `firstPasswordAllowed: false`: nginx overwrites the header with the address it sees. |
| Live, from another container straight to the API, with `X-Forwarded-For: 127.0.0.1` | `firstPasswordAllowed: false`: that peer is not the proxy, so the header is ignored. |
| Live: the device address through the proxy | Five wrong passwords from this PC, each with a different forged header, locked one device. The access log shows `172.30.80.1`, Docker Desktop's address for this PC. A second client through the same proxy (`172.30.80.5`) was not locked. |
| First password in production | No browser is the machine itself behind the proxy. `docker compose run --rm tools files:reset-password` set it, as the runbook says. |

### Backups, restore and retention

| Check | Result |
| --- | --- |
| `npm run db:backup -- lifeos_test` | 101 kB in 1.5 s: `database.sql.gz` and `manifest.json` (version, migration level, sizes). |
| `npm run backup:verify` | 44 tables, 4,359 rows, each equal to the dump; `lifeos_verify_test` dropped. |
| `npm run db:restore -- <backup> lifeos` | Refused, exit 1, before any connection: "its name does not end with _test. Add --production…". |
| Wrong confirmation | "Nothing was changed". |
| Restore into `lifeos_test` | 44 tables, 4,359 rows equal; the replaced test database dropped. |
| `--production` on a test database | A manual backup first, then the restore. |
| `--production` with backups that cannot be written | "The backup of lifeos_test failed, so nothing was restored", exit 1, marker row kept. |
| Retention over 413 made-up folders (400 days of daily backups, 12 pre-migration, one unfinished) | 383 removed, 30 kept: 7 days, 4 weeks, 12 months (the last day of each), 10 pre-migration. The unfinished folder is left to the backup service, which removes such folders at start. |
| Inside the stack | `backup:now` (with `overrides.tar.gz`), `backup:list`, `backup:verify` (44 tables, 30 rows). `backup:restore … --production` with `api`, `proxy` and `backup` stopped: backup first, marker row gone, `lifeos_before_…` kept, the override file put back. `data:import` refused on a database with tables. |

### Part F, the data transfer

| Moment | Result |
| --- | --- |
| 22:13:37 | `lifeos` counted read-only (`default_transaction_read_only=on`): 43 tables, 1,944 rows, last migration `20261119200000_files_lock`. |
| 22:13:46 | `npm run data:export` (read-only transaction): 187 kB in 1 s, 43 tables, 1,944 rows. |
| 22:13:50 | Imported into a fresh `lifeos_transfer_test`: every row count equal to the export. A second import was refused ("already holds tables"). |
| 22:13:58 | Per-table counts and the last migration of `lifeos_transfer_test` identical to `lifeos`; `lifeos` counted again, unchanged. `lifeos_transfer_test` dropped and the export file deleted. |
| 23:27:02 | `lifeos` counted again, unchanged. |

### Part I, in the browser

Edge 157, headless, on my API (4100, `lifeos_test`) and Vite (5174), with a scratch drive.

| Step | Result |
| --- | --- |
| Type column | Documents: "Folder", "XLSX spreadsheet", "PDF document", "MD file", "DOCX document", "PPTX presentation"; Photos: "JPG image". |
| Rename, then a click on the status bar | Saved: "Groceries.txt" on the drive, the field closed. |
| A taken name, then a click elsewhere | "A file or folder named "Music" already exists here", the field kept. **Bug found here:** a second click elsewhere did nothing, because the field had lost the focus. Fixed: a refusal takes the focus back and selects the name, as Windows does; the second click then gives up. The test was rewritten to move real focus, and fails without the fix. |
| Escape after typing | Nothing saved. |
| Ctrl+C on a file, focus on "Documents" in the tree, Ctrl+V | The file copied into Documents; the address unchanged. |
| Console errors | None. |

### Screenshots

In `docs/reports/0032-production-release/`:

| File | What |
| --- | --- |
| `settings-about-1920.png` | About in development: version 0.0.0, "Development build", migration level, time zone, the last backup |
| `settings-about-stale-1920.png` | The warning when the last backup is more than 36 hours old |
| `settings-about-390.png` | Phone, with the warning |
| `settings-about-fresh-390.png` | Phone, without the warning |
| `production-settings-about-1920.png`, `production-settings-about-390.png` | About served by the production stack: version, release date, commit `0123456`, a manual backup |
| `files-type-column-1920.png` | The Type column in Documents |
| `files-rename-refused-1920.png` | A refused name kept in the field, with the focus |
| `files-tree-paste-1920.png` | After Ctrl+V on a tree folder |

### What was built

| Part | Where |
| --- | --- |
| A, images and stack | `infra/Dockerfile` (targets `api`, `web`, `tools`), `infra/images/nginx.conf`, `infra/images/copy-dependency-closure.mjs`, `.dockerignore`, `infra/compose.prod.yaml`, `infra/.env.production.example`. `TRUSTED_PROXY` in `domain/files/client-device` and `files-configuration`; `OVERRIDES_PATH` in `milestones-configuration`. |
| A4, migrations at start | `apps/api/scripts/migrate-on-start.ts` with `operations/migration-plan.ts`: compares the migration folders with `_prisma_migrations`, backs up when a migration is pending and the database holds tables, then runs `prisma migrate deploy`. The `api` service starts only after `migrate` succeeds. |
| B, versions | `tools/release` (`npm run release`), `CHANGELOG.md`, `docs/operations/releases.md`. `build-configuration`; `version` in `GET /api/health`. |
| C, workflows | `.github/workflows/ci.yml`, `release.yml`, `docs/operations/github-setup.md`. |
| D, About | `GET /api/about`, `application/about`, `infrastructure/backups/folder-backup-catalog`, `prisma-migration-level-probe`, `contracts/about`, `useAbout`, the About section and `about-view`. |
| E, backups | `domain/backups`; `apps/api/scripts/{backup-now,list-backups,restore-backup,verify-backup,backup-service}.ts` and `scripts/operations`; `npm run db:backup`, `db:restore`, `backup:verify`. |
| F, transfer | `apps/api/scripts/export-data.ts` (`npm run data:export`), `import-data.ts` (`data:import` in the tools image). |
| G, runbook | `docs/operations/raspberry-pi.md`. |
| H, ADR | `docs/decisions/ADR-0032-production-release-and-deployment.md`, verbatim, with the headings of ADR-0019. |
| I, Files | `type-labels`, `name-leaving`, `InlineNameField`, `use-name-editing`, `treeCommandOfKey`, `TreeView.onRowKeyDown`, `NavigationPane`. |

## Deviations

**Images and stack**

1. **One Dockerfile with three targets** (`infra/Dockerfile`: `api`, `web`, `tools`), not one file per image, so that the three share their install and build stages.
2. **No emulation in the builds.** Every build step runs on the build machine, and the target's packages are installed with `--os`, `--cpu` and `--libc`. Docker Desktop's emulation was used only to run the arm64 images (Correction A).
3. **Production dependencies by closure.** `npm ci --omit=dev` kept the whole Prisma CLI in the API image, because it is an optional peer of `@prisma/client` (the image was 859 MB). Both images now copy the exact dependency closure out of the lockfile with `copy-dependency-closure.mjs`: the API's production dependencies and `zod` for the API, `prisma` and `pg` for the tools. `@lifeos/contracts` is copied into the API image's `node_modules` as a folder (its `package.json` and `dist`).
4. **Prisma's engine in the tools image.** npm 11.20 does not run the install scripts of dependencies. The build runs Prisma's postinstall itself with `PRISMA_CLI_BINARY_TARGETS` for the target, and checks that the file exists.
5. **Node in the PostgreSQL image** needed `libatomic.so.1`, copied from the Node image; `libstdc++` and `libgcc` were already there.
6. **The tools run as the owner of the share,** like the API (`LIFEOS_UID`/`LIFEOS_GID` in the compose file), so that backups, cache and overrides belong to one account. `HOME=/tmp` in the image.
7. **nginx re-resolves the API** (`resolve` on the upstream, Docker's resolver), so a recreated API container is found without restarting the proxy. It listens on 8080 inside, published on `LIFEOS_HTTP_PORT`. `/healthz` answers 204 for its health check.
8. **The migrations and the backup service wait up to 60 s for the database.** `docker compose restart` ignores the health conditions, and the first run showed `migrate` exiting 1.
9. **A dispatcher, `scripts/tools.ts`,** is the entry point of the tools image. Each command module now exports `run` and runs alone under `import.meta.main`; `reset-files-password.ts` changed the same way, with the same behaviour.
10. **The scripts run from TypeScript sources.** `scripts/source-imports.ts` registers a Node resolve hook that loads `x.ts` when a relative `x.js` does not exist, so that the scripts can use API source modules both on Windows and in the image. Node's type stripping refuses parameter properties, so `FolderBackupCatalog` declares its field instead.

**Backups and restore**

11. **A backup is a folder,** named after its UTC second and its kind, with a plain SQL dump compressed by gzip, `overrides.tar.gz` when there are overrides, and `manifest.json`. A plain dump lets the restore check compare row counts with the dump itself.
12. **Daily and manual backups share the 7/4/12 rule.** A manual backup taken later on a day therefore replaces that day's daily backup, as happened live (Open questions 3).
13. **Override archives hold files only,** not their folders, so that putting them back never changes the mode of the mounted folders. That was the error on the first restore. Putting them back overwrites files of the same name and deletes nothing.
14. **The development backups and export run `pg_dump` and `psql` inside the development database container,** since this PC has no PostgreSQL client. A `BACKUPS_PATH` or `EXPORTS_PATH` setting moves their folder; by default they are `backups/` and `exports/`, both now in `.gitignore` and `.prettierignore`.
15. **`data:import` swaps a fresh database in** with the same row check as a restore, and drops the empty database it replaces.

**Versions and workflows**

16. **The changelog lists the reports whose number is above the highest one already listed.** A report merged later with a lower number would not appear. The first release lists 0001 to 0032. `CHANGELOG.md` was created with its header only; its release date is the date of the PC when `npm run release` runs.
17. **`npm run release` also writes `tools/release/package.json`** (five `package.json` files), the internal dependency `@lifeos/contracts`, and the workspace entries of `package-lock.json`. `npm ci --dry-run` accepts the result.
18. **Registry cache as `:buildcache` tags** of each image. They appear among the package versions; the Pi never pulls them.
19. **Root `build` gained `--if-present`** for the new workspace.

**Tests and other files**

20. **`TZ: Europe/Brussels` in the CI job.** Four web tests of Tasks 0030/0031 and my About test format local times. They passed here only because this PC is in Brussels time.
21. **Three Files tests of Tasks 0030/0031 changed.** They assumed a drive that ignores case: `photos` for `Photos`, a pin of `documents` for `Documents`, in `changing-a-drive.spec.ts`, `quick-access-of-a-drive.spec.ts` and `prisma-quick-access-repository.integration.spec.ts`. Those assertions now sit in their own tests under `it.runIf(DRIVE_IGNORES_CASE)`, a probe in `test/files-folders.ts`, like the existing POSIX test. The rest of each test is unchanged.
22. **`domain/calendar/local-day` takes an optional time zone** (Brussels by default, every caller unchanged), for the backup schedule and the retention rule.
23. **`.env.example`** gained `TRUSTED_PROXY`, `BACKUPS_PATH` and `OVERRIDES_PATH`.
24. **`README.md` and `docs/architecture.md` were edited** for the new commands, settings, routes, folders and the three Files rules.

**Not verified**

25. These were not verified:
    - anything on the Raspberry Pi: real arm64 hardware, ext4 and the Samba share, its permissions, the VPN routes, port 80;
    - the workflows on GitHub, pushing to the registry, `gh release create`, package visibility and the access token;
    - the address of a LAN device through Docker's port publishing on Linux. On Docker Desktop this PC appears as the network's gateway; on the Pi I expect the real address of each device.

**The task itself**

26. **My own slips:**
    - Shell heredocs dropped a backslash three times: the end-of-data mark of a dump (`\.`) and two `\n`. The first was caught by its test, the others by lint and the restore run.
    - Three of my test expectations were wrong (two of retention, one of the changelog).
    - A test I first wrote for the refocus did not exercise it.
27. **Line endings.** Files I wrote with Python on Windows got CRLF endings: `ci.yml`, `.gitignore`, `.prettierignore`, the Dockerfile and the progress file. They were converted to LF. `docs/decisions/ADR-0007-design-system.md` and `docs/specs/0003-design-system.md` already had CRLF endings and are left as they were.

## Open questions

1. **Quick access on the Pi's drive.** Pins are unique per path "whatever the case" (the index on `md5(lower(path))` of Task 0031). On the Pi's ext4 disk, `Photos` and `photos` can be two different folders, and only one of them could be pinned. Keep the rule, or make it follow the case sensitivity of the drive?
2. **The PC's copy of `lifeos`** stays after the move, as an archive that nothing writes to. Keep it, or should a later task offer to drop it?
3. **A manual backup replaces that day's daily backup** under the 7/4/12 rule. Acceptable, or should manual backups be kept apart like the pre-migration ones?
4. **The tools image downloads 277 MB,** mostly the Prisma CLI with its studio and its pglite, only to run `migrate deploy`. Acceptable, or worth a later task to trim it?

## Proposals for later specs

1. A `npm run dev:api:test` that starts the API against `lifeos_test` without typing the connection.
2. Native arm64 runners for the release if GitHub offers them to private repositories, to replace emulation-free cross-builds with real arm64 builds and tests.
3. A check that the Pi's clock, time zone and disk space are sound, shown in Settings → About.
4. A smaller tools image (see Open questions 4).
5. Carried over: separate bundles per page (1,207 kB), HTTPS with a `Secure` cookie, off-site copies of the backups.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0032-production-release.md`, `docs/decisions/ADR-0032-production-release-and-deployment.md`, `docs/operations/releases.md`, `docs/operations/github-setup.md`, `docs/operations/raspberry-pi.md`, `docs/architecture.md`, `README.md`, `CHANGELOG.md`, this report and its 9 screenshots |
| Repository | `package.json`, `package-lock.json`, `.gitignore`, `.prettierignore`, `.dockerignore`, `.env.example` |
| Infra | `infra/Dockerfile`, `infra/images/nginx.conf`, `infra/images/copy-dependency-closure.mjs`, `infra/compose.prod.yaml`, `infra/.env.production.example` |
| Workflows | `.github/workflows/ci.yml`, `.github/workflows/release.yml` |
| Release | `tools/release/package.json`, `tsconfig.json`, `src/{semantic-version,changelog,package-versions,git-commands,release,changelog-section}.ts`, `src/release.spec.ts` |
| Contracts | `src/about/about.ts` and its spec, `src/health.ts`, `src/index.ts` |
| API, domain | New: `domain/backups/{backup-name,backup-retention,backup-freshness,daily-run}.ts` and their specs, `domain/files/client-device.spec.ts`. Edited: `domain/files/client-device.ts`, `domain/calendar/local-day.ts` |
| API, application | `application/about/{about-ports,get-about}.ts` |
| API, infrastructure | `infrastructure/backups/folder-backup-catalog.ts` and its spec, `infrastructure/database/prisma-migration-level-probe.ts` and its integration spec |
| API, interface | New: `interface/about/{about.controller,about.module,about-response}.ts` and the controller spec, `interface/about-contracts-agreement.spec.ts`, `interface/configuration/{build-configuration,backups-configuration}.ts` and their specs. Edited: `app.module.ts`, `configuration/configuration.module.ts`, `files-configuration.ts` and spec, `milestones-configuration.ts` and spec, `files/request-device.ts`, `files/files-lock.controller.ts` and spec, `health/health.controller.ts`, `health-response.ts` and spec |
| API, scripts | New: `scripts/{source-imports,backup-now,list-backups,restore-backup,verify-backup,export-data,import-data,migrate-on-start,backup-service,tools}.ts`, `scripts/operations/{operations-environment,database-names,postgres-client,processes,dump-rows,database-admin,backup-store,restore-database,migration-plan,command-line}.ts`, `scripts/operations/operations.spec.ts`. Edited: `scripts/reset-files-password.ts` |
| API, tests | New: `test/fake-about.ts`. Edited: `test/start-test-api.ts`, `test/files-folders.ts`, `infrastructure/files/changing-a-drive.spec.ts`, `quick-access-of-a-drive.spec.ts`, `infrastructure/database/prisma-quick-access-repository.integration.spec.ts` |
| Web, ui | `TreeView/TreeView.tsx`, `explorer-controls.test.tsx` |
| Web, data | New: `endpoints/about-endpoints.ts`, `queries/about-queries.ts`. Edited: `queries/query-keys.ts`, `index.ts` |
| Web, features | New: `files/type-labels.ts` and test, `files/name-leaving.ts` and test, `settings/about-view.ts`. Edited: `files/InlineNameField.tsx`, `use-name-editing.ts`, `use-explorer.ts`, `entry-order.ts`, `FileTable.tsx`, `NavigationPane.tsx`, `DesktopExplorer.tsx`, `entries-interaction.ts`, `selection.test.ts`, `settings/SettingsPage.tsx` |
| Web, tests | `app/files.test.tsx`, `app/settings-and-profile.test.tsx`, `test/fake-api.ts` |

No npm dependency was added. The new container base images are `node:26.13.1-trixie-slim` and `nginx:1.30.7-alpine`, pinned by digest; `postgres:18.6-trixie`, already used in development, is now pinned by digest in production.

## Follow-ups

Applied on Monday 23 November 2026 after the report was accepted. **Before you start your API, run `npm run db:migrate`:** one new migration, `20261123230000_files_quick_access_exact_path`.

| Point | What was done |
| --- | --- |
| Answer 1, Quick access and case | The rule now follows the drive. The file store probes it once, from the Files root (`NodeFileStore.nameCase`): it takes a name with a letter, swaps its case, and checks whether the swapped name opens an entry that is not listed. If the root holds no such name, it probes the folder above it; failing that, it falls back on the platform. Where the drive ignores case, Quick access keeps one pin per folder whatever the case, as before. Where it does not, pins are unique by exact path, and a move only carries the pins of its own folder. **The index had to change:** `md5(lower(path))` would have refused `Photos` beside `photos`. The new migration replaces it with `md5(path)` and keeps every pin. **Tests for both cases:** the domain (`quick-access.spec.ts`, `name-case.spec.ts`); `ManageQuickAccess` with a drive of each kind (`manage-quick-access.spec.ts`); the probe on a real folder; a pin of both cases that runs where the drive respects case, which is Linux and the Pi; the migration and the repository. Live on this Windows drive, `documents` after `Documents` stays one pin. |
| Answer 2 | No change. |
| Answer 3, manual backups | Only daily backups follow 7/4/12. The 10 most recent manual backups are kept apart, like the 10 pre-migration ones. Tests updated. Rerun over 425 made-up folders: 384 removed; kept 21 daily, 10 manual, 10 pre-migration. The runbook, README and architecture say so. |
| Answer 4 | `docs/ideas.md`: "Trim the tools image (Prisma CLI, studio, pglite)." |
| Correction A, line endings | `.gitattributes`: `* text=auto eol=lf`, and binary for pictures, fonts, sounds, videos, PDF files and archives. `ADR-0007-design-system.md` (12 carriage returns) and `0003-design-system.md` (211) converted to LF; each is identical to before once the carriage returns are removed. `releases.md`, "Line endings", prints the one-time `git add --renormalize .` sequence on a branch; nothing ran it. |
| Correction B, runbook facts | Docker keeps its data on the SSD: Disk space now measures `docker info --format '{{.DockerRootDir}}'` with `df` and `du`, and no longer says images fill the SD card. Step 5 notes the Docker networks of other uses; its check already lists them, and the default range is unchanged. The rules now say that nothing starts, stops, removes or prunes a container, image, volume or network outside the project `lifeos-production` and the LifeOS images named in full, and list the prune commands never to run. "Remove LifeOS" removes `postgres:18.6-trixie` only after checking that no other container uses it. |
| Correction C, device addresses | The API now logs "Files unlocked from <address>" and "Files refused a password from <address>: <refusal>" with the address it uses for the device, never the password (an HTTP test checks both lines and the absence of the password). New runbook step 12: unlock Files from two devices, note each device's own address, then run `lifeos logs api \| grep "Files unlocked from"`. The two lines must show two different real addresses. If they show the same address, or one in the LifeOS range, the reader stops and reports it, without changing any Docker setting. The later steps are renumbered 13 and 14. |

Checks, run between 23:43 and 23:45 with nothing listening on port 4000:

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 22 files / 328, api 219 / 3404 and 2 skipped, web 135 / 2800, release 1 / 18 |
| `npm run test:integration` | 26 files / 291 |

The two skipped API tests cannot run on Windows: the POSIX symbolic link test, and the pin of two folders whose names differ by their case only. Both run on Linux.

A note on the scope of answer 1: elsewhere Files still compares paths without case, for instance when it refuses to move a folder into itself. On a case-sensitive drive that can only refuse a move it could have made, never allow a wrong one; it was left as it is.

Files touched by the follow-ups:

- new: `.gitattributes`, `apps/api/prisma/migrations/20261123230000_files_quick_access_exact_path/migration.sql`, `domain/files/name-case.ts` and its spec, `application/files/manage-quick-access.spec.ts`, `infrastructure/database/files-quick-access-exact-path-migration.integration.spec.ts`;
- edited: `domain/files/relative-path.ts`, `quick-access.ts` and its spec, `application/files/file-store.ts`, `manage-quick-access.ts`, `infrastructure/files/node-file-store.ts`, `unconfigured-file-store.ts`, `quick-access-of-a-drive.spec.ts`, `prisma-quick-access-repository.integration.spec.ts`, `interface/files/files-lock.controller.ts` and its spec, `domain/backups/backup-retention.ts` and its spec, `scripts/backup-now.ts`, `docs/operations/raspberry-pi.md`, `releases.md`, `docs/architecture.md`, `README.md`, `docs/ideas.md`;
- line endings only: `docs/decisions/ADR-0007-design-system.md`, `docs/specs/0003-design-system.md`.

**Ignore patterns, 24 November 2026.** The patterns `backups/` and `exports/` that Task 0032 added to `.gitignore` and `.prettierignore` matched folders of that name at every depth. They hid the ten source files of `apps/api/src/domain/backups` and `apps/api/src/infrastructure/backups` from git, which is why CI failed, and from the format check. Both patterns are now anchored to the repository root (`/backups/`, `/exports/`), and the root-level patterns of `.dockerignore` carry a leading `/`. Prettier now checks those files: they were already formatted. Checks, 12:43 to 12:46: build, lint and format:check pass; test: contracts 22 / 328, api 219 / 3404 and 2 skipped, web 135 / 2800, release 1 / 18; test:integration 26 / 291.

**Lint memory, 24 November 2026.** On GitHub, `eslint .` ran out of its default heap of about 2 GB. Reproduced in `node:26.13.1-trixie-slim` after `npm run build` with `--max-old-space-size=2048`: abort after 135 s at 2,312 MB RSS; with 4 GB it passes in 87 s at a peak heap of 2,718 MB (RSS 3,073 MB). The cause is not the configuration. ESLint lints only the 1,446 source, test and script files (no `dist`, `coverage` or generated client), and typed linting builds one program per tsconfig, once (api 1,819 files with the Prisma client its sources import, web 1,178, contracts 431, release 231); an explicit `parserOptions.project` list used as much. It is the four typed programs held together in one process. The ESLint configuration is therefore unchanged. Instead, `npm run lint` now lints `apps/api`, `apps/web`, then `packages` and `tools`, then `.` with those four ignored, each in its own process. It lints exactly the same 1,446 files (compared file by file), with the same rules, and needs no larger heap in CI. Its largest pass is the web workspace: 1,348 to 1,437 MB of heap, 1.7 GB RSS. Under 2 GB it takes 132 s; 39 s on this PC. Checks, 13:25 to 13:27: build, lint and format:check pass; test: contracts 22 / 328, api 219 / 3404 and 2 skipped, web 135 / 2800, release 1 / 18; test:integration 26 / 291.

**Large upload on GitHub, 24 November 2026 — cause not found yet.** On CI, `files-large-upload.integration.spec.ts` got an error body instead of an entry. I could not reproduce it in `node:26.13.1-trixie-slim` with the documented private-repository runner (2 CPUs, 8 GB RAM, 14 GB SSD; GitHub states no free-space figure and no fixed work or temp path, and the test writes to `os.tmpdir()`, `/tmp`). The test passed with 2 CPUs and 7 or 8 GB, with writes throttled to 50 and 20 MB/s, on a 2.5 GB tmpfs `/tmp` and on a 3 GB ext4 `/tmp`: 1.5 to 5 s, at most +70 MiB of memory. The CI symptoms (an error body received, uploads folder empty, no `large.bin`) point to a refusal at the end of streaming or at the final rename, after the uploads folder was created and before the file was placed. A free-space or size refusal would have come before that folder existed, and a 5 s timeout would have left the part behind. The test now stops writing when the server answers early (which otherwise surfaced as `EPIPE`). On a refusal it reports the status, the body, the elapsed time, the folder, the free space before and after, and the memory growth (checked by forcing one: "answered 500 … internal_error"). `ci.yml` gained "Show the resources of the runner" (CPUs, memory, free space of the workspace, `RUNNER_TEMP` and Node's temp folder, its file system, the process limits) before the tests. Nothing in the API changed and nothing in the test was relaxed or skipped; the next CI log will name the cause. Checks, 14:11 to 14:13: build, lint and format:check pass; test: contracts 22 / 328, api 219 / 3404 and 2 skipped, web 135 / 2800, release 1 / 18; test:integration 26 / 291.

**Large upload, cause and fix, 24 November 2026.** CI then printed the cause: 503 `files_unreachable` after 12,121 ms, with 10,644 MiB free. Confirmed with an injected delay: `rename` is mocked to complete at once and answer 300 ms later, under a 100 ms limit. The call that timed out is the rename of the part into place, raced by the 5 s limit of ordinary calls. Because the rename was not cancelled, the clean-up of the reserved name then deleted the file that had just been placed. The earlier code under that mock left exactly the CI state: refused, no `large.bin`, no part. That was data loss, and it could also hit an ordinary rename on a slow drive. Fix, in the file store:
- `placeUpload` (the rename into place and the reading of the placed file) runs under `FINISHING_LIMIT_MS`, 10 minutes, through one method, `finishingAnUpload`; every other call keeps the 5 s limit;
- a final step slower than 5 s is logged as "Placing the upload "<name>" took <n> ms";
- the reserved name is removed only when the drive refused the rename, never after a time limit.

Tests (`finishing-an-upload.spec.ts`, 6): a final step slower than the short limit still places the file and is reported with its name and duration; a quick one is not reported; the final step still gives up after its own limit and deletes nothing; an ordinary rename on a drive that stops answering is still refused within the short limit; an item whose rename finished after the limit is never deleted. Undoing either fix makes its tests fail. The large upload integration test is unchanged in what it proves. Checks, 14:29 to 14:32: build, lint and format:check pass; test: contracts 22 / 328, api 220 / 3410 and 2 skipped, web 135 / 2800, release 1 / 18; test:integration 26 / 291.
