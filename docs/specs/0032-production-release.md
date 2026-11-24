Task 0032 — Production release: images, versions, CI, backups, Pi runbook

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (images and their build, production compose and reverse proxy, configuration and paths, migrations at start, trusted proxy, versioning and release script, CI and release workflows, backups and restore, data transfer, runbook, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

Context
- Report 0031 (Files explorer) is accepted. Its answers, to apply in Part I: rename in place saves on a click elsewhere, as Windows does; the "Type" column uses Windows-like labels built from the extension ("JPG image", "PDF document"); Ctrl+V also pastes into the folder focused in the tree.
- LifeOS moves to production on the project lead's Raspberry Pi 5, while development continues on his Windows PC. This task prepares everything on the development side; it never connects to the Pi. Task 0033 will add the in-app update and rollback.
- The professional flow is: work on a branch, open a pull request to main where continuous integration runs the checks, merge, then create a release tag (vX.Y.Z) that builds the production images and publishes them to the GitHub Container Registry (private). The Pi pulls images; it never builds. The project lead runs every git command and configures GitHub himself.
- The Pi, as surveyed (record it in the runbook, without IP addresses or personal names): Ubuntu 26.04 LTS, arm64 (aarch64), 8 GB RAM; root file system on an SD card with about 15 GB free; an NVMe SSD mounted at /mnt/ssd. The folder /mnt/ssd/share-folder is a Samba share used by other things: LifeOS uses it as its Files root and must never change anything else about it. /mnt/ssd/lifeos is reserved for LifeOS data (database, backups, thumbnail cache, overrides). Docker 29 and Docker Compose 2.40 from the Ubuntu packages, held at their versions; no other container exists. Port 80 is free and is the LifeOS port. Other projects in the home folder must not be touched. The Pi must never need apt upgrades, a reinstall or global configuration changes for LifeOS.
- Allowed new dependencies: container base images only (Node, PostgreSQL 18.6, and one reverse proxy image of your choice, all pinned to exact versions and digests); no new npm dependency unless you justify it in the plan.
- Read: README.md, docs/architecture.md, every ADR (ADR-0003 on local hosting and ADR-0005 on the stack in particular), docs/reports/0029 to 0031, docs/ideas.md, infra/, the root and workspace package.json files, the Prisma setup, .env.example, the configuration modules of the API, apps/web/vite.config.ts, and the Files code that reads X-Forwarded-For.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it; reading it is allowed only for the data transfer test of Part F, read-only. Never query the project lead's API on port 4000. Never open or print .env.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Use your own ports and lifeos_test. If Docker Desktop is not running, start it and run npm run db:up.

Part A — Production images and stack (ADR-0032)
1. Multi-stage Dockerfiles for the API and the web app, building for linux/arm64 and linux/amd64: small runtime images, a non-root user, only production dependencies, sharp working on arm64, health checks. The web app is served as static files by the reverse proxy, which also forwards /api to the API.
2. A production compose file (for example infra/compose.prod.yaml): reverse proxy on port 80, API, PostgreSQL 18.6, and the backup job of Part E; restart unless-stopped; database not published on any host port; images referenced by version tag from the registry, never built on the server.
3. Host paths come from one production environment file (documented in infra/.env.production.example with empty or placeholder values): LIFEOS_DATA_DIR (default /mnt/ssd/lifeos, holding postgres/, backups/, cache/, artwork/, config/), FILES_ROOT on the host (mounted into the API), the image tag, the database password, the Garmin variables, and the other existing variables.
4. Database migrations run automatically and once at start of a new version, before the API serves requests, and stop the start-up cleanly on failure.
5. Trusted proxy: in production every request reaches the API through the reverse proxy, so the API must take the device address from X-Forwarded-For when, and only when, the connection comes from the configured proxy. Make it a setting (for example TRUSTED_PROXY), keep the development behaviour unchanged, and keep the Files rule "first password only from the server" meaningful: in production it is set with the reset command run on the Pi, as documented.
6. The user-editable files (config/achievements.json, config/missions.json, artwork/) can be overridden from LIFEOS_DATA_DIR without rebuilding; the images carry the defaults.

Part B — Versions
1. One application version, shown in Settings (an "About" section: version, release date, build commit) and in GET /api/health.
2. npm run release: asks or takes the next version (semantic versioning, pre-release allowed, first release 0.1.0), updates the version in every package.json, adds a dated section to CHANGELOG.md (new file) listing the task reports merged since the last release, then prints the exact git commands for the project lead to run (commit, tag vX.Y.Z, push with tags). It runs no git command itself.
3. Document the branch, pull request and release flow in docs/operations/releases.md.

Part C — Continuous integration and release workflows
1. .github/workflows/ci.yml: on every pull request to main and every push to main: install, build, lint, format check, unit tests, and integration tests against a PostgreSQL 18.6 service container.
2. .github/workflows/release.yml: on a tag vX.Y.Z: run the same checks, then build the multi-architecture images (arm64 and amd64) with Buildx and publish them to the GitHub Container Registry under the repository owner, tagged with the version and latest, and create the GitHub Release with the CHANGELOG section.
3. Use only official actions pinned to full commit SHAs, the built-in GITHUB_TOKEN with the least permissions, and no third-party secrets. Keep the build under a reasonable time on the free runners of a private repository (cache layers); report the expected duration.
4. docs/operations/github-setup.md: the exact steps the project lead does on GitHub (enable Actions, package visibility, branch protection for main requiring CI, creating a read-only token for the Pi to pull images), in plain numbered steps.
5. These workflows cannot be run from here: validate their syntax locally if a validator is available without a new dependency, and build the images locally with Docker Desktop for amd64 and, through Buildx emulation, for arm64; report times and image sizes.

Part D — Settings "About"
1. Settings gets an "About" section with the version, release date, build commit, database migration level and the server time zone.

Part E — Backups (ADR-0032)
1. A daily backup in production: a compressed PostgreSQL dump plus config/ and artwork/ overrides, written to LIFEOS_DATA_DIR/backups with a dated name; retention of 7 daily, 4 weekly and 12 monthly; a backup is also taken before every migration. Files on the share are not backed up by LifeOS.
2. npm run db:backup and npm run db:restore -- <file> <database> for development; the restore refuses any database name not ending with _test unless an explicit production flag is given, and asks for confirmation.
3. The production equivalents run inside the stack and are documented in the runbook (backup now, list, restore with confirmation).
4. Settings "About" shows the last backup date and size, or a warning when the last backup is older than 36 hours.
5. A restore test: a script that restores the latest backup into lifeos_test and checks the row counts against the dump, documented so the project lead can run it monthly.

Part F — Data transfer to the Pi
1. npm run data:export on Windows: a dump of the development database lifeos to a file the project lead copies to the Pi, read-only on lifeos.
2. The runbook's import step loads it into the production database on first install, after which the Pi is the reference and the development PC works on lifeos_test.
3. Test the export and import round trip from lifeos to a fresh _test database and compare row counts; lifeos stays read-only.

Part G — Runbook
1. docs/operations/raspberry-pi.md: first install on the Pi in numbered steps with exact commands: create folders under /mnt/ssd/lifeos, log in to the registry with the read-only token, write the production environment file, pull and start, set the Files password with the reset command, import the data, check health, open http://<pi-address>. Then daily operations: logs, restart, backup now, restore, disk usage, and how to stop LifeOS without touching anything else. Every command is safe for the other projects on the Pi; nothing uses apt.

Part H — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0032 ---
ADR-0032 — Production release and deployment

Status
Accepted. Extends ADR-0003 (local hosting) and ADR-0005 (stack).

Context
LifeOS is developed on a Windows PC and must run every day on a Raspberry Pi 5 that already serves other purposes and must not be reconfigured. The user wants a professional flow: tested changes, numbered versions, and a server that installs ready-made versions instead of building code.

Decision
Work happens on branches merged into main through pull requests, where continuous integration runs the build, the checks and the tests. A version is a tag vX.Y.Z created by the user after `npm run release` has updated the version and the changelog. A release workflow builds multi-architecture container images and publishes them to the private GitHub Container Registry. The Pi runs a production compose stack (reverse proxy on port 80, API, PostgreSQL, backups) from those images, with all data under one folder on its SSD and the Files root mounted from the existing share. Migrations run once at start of a new version, after a backup. Backups are taken daily and kept 7 daily, 4 weekly and 12 monthly. The development PC works on test data once the real data has moved to the Pi.

Consequences
The server never builds or needs development tools, and a version is exactly what passed the checks. The Pi's other uses are untouched. Backups make updates and rollbacks safe, which the in-app update of the next task relies on. The user keeps control of every git and GitHub action.
--- END ADR-0032 ---

Part I — Files follow-ups from Report 0031
1. Rename in place saves on a click elsewhere, as Windows does.
2. The "Type" column uses Windows-like labels from the extension ("JPG image", "PNG image", "PDF document", "Text document", "MP4 video", "Folder").
3. Ctrl+V pastes into the folder focused in the tree.

Acceptance criteria
1. The images build locally for amd64 and arm64; the production stack starts locally from them on a free port with a scratch data folder, serves the web app and the API through the proxy, runs migrations once, and survives a restart.
2. The trusted proxy rule is tested: forged headers from an untrusted source are ignored; the device address is correct through the proxy.
3. npm run release produces the version change, the changelog section and the printed git commands, and runs no git command.
4. ci.yml and release.yml exist, use pinned official actions and least permissions, and are documented; github-setup.md lists the project lead's steps.
5. Backups are created, rotated by the retention rule, taken before a migration, and restored into a _test database with matching row counts; the restore refuses a non-test database without the explicit flag.
6. The export and import round trip matches row counts; lifeos was only read.
7. Settings shows the About section with version, commit, migration level and last backup.
8. The runbook and release documents exist and contain no IP address, password or personal name.
9. The Part I follow-ups work and are tested.
10. Build, lint, format:check, test and test:integration pass; the report gives real counts, image sizes and build times.

Out of scope
- Any connection to the Pi, any change on it.
- The in-app update, version list and rollback (Task 0033).
- HTTPS, off-site backups, WireGuard.

Save this spec verbatim in docs/specs/0032-production-release.md, write the report in docs/reports/0032-production-release.md, and print the full report at the end.

Plan approved, with the answers and corrections below.

Answers
1. Yes, the third image lifeos-tools is accepted. It must carry everything migrate, backups, restore, import and files:reset-password need, and nothing else.
2. No Adminer on the Pi. Leave it out.
3. Yes: keep the 10 most recent pre-migration backups, outside the 7/4/12 rule.
4. Yes: the release commit goes through a pull request on release/vX.Y.Z, and the tag is created on main after the merge. Document it in releases.md.
5. Yes: pre-releases do not get latest. The Pi always runs an explicit LIFEOS_VERSION, never latest.
6. Yes to both: 03:30, plus a catch-up at start when the last backup is older than 24 h. The time zone comes from TZ in the production environment file, default Europe/Brussels, not hardcoded in the compose file.
7. No: backup:verify restores into a dedicated database named lifeos_verify_test, drops it after a successful check, and keeps it on failure for inspection. It never touches a database named lifeos_test.
8. Yes: the "Type" column and its sort only.

Corrections
A. Prisma on arm64: the arm64 dependencies are installed on an amd64 build machine, so Prisma's platform-specific engines (the schema engine used by migrate deploy, and any other native binary) may be the wrong architecture. Make sure the arm64 images carry arm64 binaries, and prove it: under emulation, run migrate deploy against a scratch database from the arm64 tools image, and load sharp from the arm64 API image. Report both results.
B. Restore safety: backup:restore and db:restore with --production first take a manual backup of the current database, then restore. Restoring is never possible without that backup succeeding.
C. "In one transaction": DROP DATABASE cannot run inside a transaction. Restore into a new database, check it, then swap it with the old one or drop and rename. Pick the most conservative approach and report it.
D. Network range: LIFEOS_NETWORK_SUBNET gets a default in a private range that is unlikely to collide (for example inside 172.30.0.0/16). The runbook's read-only check compares it with the Pi's addresses and routes, including the VPN interface, and explains how to pick another range.
E. Pinned actions: in the report, list each action with its full commit hash and the release tag that hash corresponds to, so it can be checked.
F. Docker storage stays where it is. Do not suggest moving Docker's data root or changing any global Docker setting. Keep the image cleanup commands in the runbook.
G. TRUSTED_PROXY empty means loopback only if that is exactly today's behaviour. If today's code treats it differently, keep today's behaviour and report it.

Proceed with the phases in the order you gave, updating the progress file after each phase.

Report 0032 is accepted. Apply these follow-ups in the same task, update docs/reports/0032-production-release.md with a short "Follow-ups" section, and print that section at the end. The standing rules apply.

Answers to the open questions
1. Quick access: the uniqueness of a pin follows the drive. Where the drive ignores case, keep today's rule; where it does not, pins are unique by exact path. Use the existing DRIVE_IGNORES_CASE probe or an equivalent runtime check of the Files root, add a migration only if the index must change, and test both cases.
2. The PC's lifeos database stays as a read-only archive. No change.
3. Manual backups are kept apart from the 7/4/12 rule, like pre-migration backups: the 10 most recent manual backups are kept. Daily backups alone follow 7/4/12. Update the retention rule, its tests and the runbook.
4. The tools image size is acceptable for now. Add "Trim the tools image (Prisma CLI, studio, pglite)" to docs/ideas.md.

Corrections
A. Line endings: add a .gitattributes that stores text files with LF endings (and marks images, fonts and archives as binary), so that the Windows checkout never breaks the images, the scripts or format:check. Convert docs/decisions/ADR-0007-design-system.md and docs/specs/0003-design-system.md to LF without changing their content. Document in docs/operations/releases.md the one-time command the project lead runs to renormalise the repository, printed only, never run.
B. Runbook, facts surveyed on the Pi (no addresses or names in the document):
   - Docker already keeps its data on the SSD (a data-root setting in the daemon configuration): images do not use the SD card. Keep the space checks, but measure Docker's root folder from docker info, and do not tell the reader the images fill the SD card.
   - Other Docker networks already exist on the Pi; the network check of step 5 must also list docker network inspect subnets, as it does, and the default range stays as it is.
   - Older, unrelated containers exist on the Pi, stopped. The runbook never starts, stops, removes or prunes containers, images, volumes or networks other than those of the lifeos-production project, and says so.
C. Device address check at first install: add a runbook step after the Files password is set. From two different devices on the local network, open LifeOS, then read the API log line or the lock state showing the device address seen for each. They must differ and be the devices' real addresses, not the Docker gateway. If they are the same, the runbook says to stop and report it, without changing any Docker setting.

Build, lint, format:check, test and test:integration must pass; give the real counts.
