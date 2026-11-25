Task 0033 — In-app updates: available version, release notes, update, rollback, status

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (updater service and its privileges, how the stack definition travels with each release, registry and release access, update sequence, health check and automatic rollback, manual rollback and data, the one-time upgrade to this version, API and contracts, user interface of each screen, tests).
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
- Report 0032 and its follow-ups are accepted. Version 0.1.0 was released through the release workflow and is installed on the Raspberry Pi following docs/operations/raspberry-pi.md: the stack lifeos-production runs from /mnt/ssd/lifeos, the real data was imported, and the device address check of step 12 passed (two devices, two real LAN addresses). Since the move, the development PC works on lifeos_test only; the PC's lifeos database is a read-only archive.
- Goal of this task, which becomes version 0.2.0: the project lead never types a command on the Pi again for an update. When a new release exists on GitHub, LifeOS shows it in the interface with its notes; the user updates, declines, or later goes back to an earlier version, all from the interface. The only manual step left is installing 0.2.0 itself, once, which must be as short as possible.
- Decisions taken with the project lead:
  1. A small updater service inside the stack, the only component with access to Docker, restricted as described in Part A.
  2. A second read-only GitHub token, limited to the LifeOS repository, to read releases and their notes. It is entered once in the interface, not by editing files on the Pi.
  3. Every update, rollback and change of the update settings requires the Files password.
  4. Automatic updates exist as an option, off by default.
  5. Going back over a version that migrated the database restores the backup taken before that update, after a clear warning naming the backup date and what will be lost.
- Facts about the Pi (see the runbook): Docker 29 and Compose 2.40 from Ubuntu packages, held; Docker keeps its data on the SSD; the registry login with a read-only packages token lives in the user's ~/.docker/config.json; port 80; other containers and networks of older uses exist, stopped, and must never be touched.
- Allowed new dependencies: one official Docker image providing the Docker CLI with the Compose plugin, for the updater, pinned to an exact version and digest, and only if the plan shows it is needed. No new npm dependency unless justified in the plan.
- Read: README.md, docs/architecture.md, every ADR (ADR-0032 in particular), docs/reports/0032-production-release.md with its follow-ups, docs/operations/raspberry-pi.md, releases.md, github-setup.md, infra/compose.prod.yaml, infra/.env.production.example, infra/Dockerfile, .github/workflows/release.yml, CHANGELOG.md, tools/release, the backup and migration scripts, the About section and the Settings page, the Files lock (password check), docs/design/ and the style guide.
- Processes and data: same rules as Task 0032. Never touch the lifeos database of the PC, never query port 4000, never open or print .env. Use your own ports and lifeos_test, and the local production stack test under a scratch project name and port, as in Task 0032.

Part A — Updater service (ADR-0033)
1. A new service in the production stack, for example "updater", the only one with access to the Docker socket. It accepts requests only from the API, on the internal network, authenticated with a secret generated at install and never shown in the interface. It performs only these fixed actions on the project lifeos-production: report the installed version and state; install version X (pull, back up, apply); roll back to version X. It never runs arbitrary commands, never acts on another project, container, image, volume or network, and never prunes.
2. The stack definition travels with each release: the compose file and any file it needs are carried by a release image, and the updater installs the definition of the target version into LIFEOS_DATA_DIR before applying it. A future change to the stack never requires copying a file to the Pi by hand. The installed version is kept in a small file of its own under LIFEOS_DATA_DIR, not by editing .env.production.
3. The updater must survive updating itself: describe in the plan how it replaces its own container without interrupting the update (for example a short-lived helper, or updating itself last).
4. Registry access: the updater pulls with the registry credentials already on the Pi (read-only packages token), mounted read-only; describe how.
5. Paths: compose run from inside a container must resolve the same host paths as on the Pi; describe how the plan guarantees it.

Part B — Update sequence, health check and automatic rollback
1. Installing version X: record the current version; take a backup of kind "pre-update" linked to the from and to versions (kept like pre-migration backups, the 10 most recent); pull every image of X; install its stack definition; apply; wait for the health of api and proxy and for migrate to succeed, within a time limit.
2. If X does not become healthy in time, roll back automatically to the previous version, restoring the pre-update backup when X migrated the database, and record the failure with its reason and logs.
3. Every update and rollback is recorded (time, from, to, result, duration, reason, the backup used) and shown in the interface.
4. Only one operation at a time; a second request is refused clearly. The interface shows the progress and reconnects by itself when the API restarts.

Part C — Releases and notes
1. The API reads the releases of the repository with the releases token: version, date, title, notes (the CHANGELOG section), pre-release or not. It checks on start, every 6 hours, and when the user opens the Versions page. Without network or token, everything else keeps working and the interface says why releases cannot be read.
2. The releases token is entered once in Settings (protected by the Files password), stored on the Pi outside the database and outside the backups, readable by the API only, and never sent back to the browser. docs/operations/github-setup.md gets the exact steps to create it (fine-grained token, LifeOS repository only, the minimum read permission for releases, expiry in one year).
3. Pre-releases are hidden unless the user shows them.

Part D — Interface (follow the design system; no generic template look)
1. Update available: when a newer full release than the installed one exists, a dialog shows the version, its date and its notes, rendered readably, with "Update now", "Later" (asked again the next day) and "Skip this version". It appears once per session at most, never during an operation.
2. Settings → Versions: the installed version, then the list of releases with date, notes, and an action to install any of them, newer or older. Going back shows the warning of decision 5 before confirmation. The automatic update option lives here (off by default; when on, it installs new full releases at night after the daily backup). The releases token is entered here.
3. Settings → System status: one clear page that says whether everything is fine and, if not, what is wrong and what to do: each service and its health, the database, the last backup and its age, the last update or rollback and its result, free space of LIFEOS_DATA_DIR and of the share, the updater reachable, the releases readable, and the registry and releases tokens' expiry when known. Problems come first.
4. The progress view during an update or rollback: steps, current step, elapsed time, then the result, with a link to the details.
5. Each new component appears in the style guide in both themes. Desktop and phone screenshots of every screen and state, including an available update, an update in progress, a success, an automatic rollback after a failure, and the system status with a problem.

Part E — The one-time upgrade to 0.2.0 and the runbook
1. The upgrade from 0.1.0 to 0.2.0 on the Pi must be as short as possible: ideally one copy from the PC and one command on the Pi, documented in a new section of docs/operations/raspberry-pi.md, which also explains how the updater's secret is created without the project lead typing it.
2. The runbook's "Install a new version" and "go back" sections now point to the interface, and keep the command-line way only as a fallback when the interface is unreachable.
3. docs/operations/releases.md explains how a release reaches the Pi from now on.

Part F — Ideas backlog
Add these entries to docs/ideas.md, in its existing format:
1. Recurring home tasks: tidy the room about every 1.5 weeks, vacuum every 2 to 3 weeks, change the sheets monthly; a recurrence with a tolerance window, the next date counted from the day it was really done, one tap to mark done from Today or the calendar. Coins for each task done on time. A new Health component "Home upkeep", full when every task is up to date and decreasing with the delay; it requires sharing Health's 400 points among six components (an ADR decision). Shown in the calendar as a source that can be switched on. Later: a streak achievement, more tasks (plants, laundry, bins).
2. Files on desktop: bring it to the quality of the phone layout (for example the free space shown at the bottom).
3. Files time limits: audit every operation raced by the 5-second limit (rename, move, trash, empty trash) to make sure a late completion is never followed by a destructive clean-up, as was fixed for uploads in Task 0032.
4. Dependency review: npm reports 12 vulnerabilities (9 moderate, 3 high); review them without npm audit fix --force, and plan Prisma 8 when it leaves release candidate.
5. Lint memory margin: the web workspace lint peaks at about 1.4 GB of the 2 GB of CI; revisit with the per-page bundle split.

Part G — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0033 ---
ADR-0033 — In-app updates and rollback

Status
Accepted. Extends ADR-0032 (production release and deployment).

Context
LifeOS runs on a Raspberry Pi from images published by the release workflow. Installing a version required commands on the Pi. The user wants new versions announced in the interface with their notes, installed or declined from there, and the ability to go back to an earlier version, without ever using the Pi's command line.

Decision
A small updater service in the production stack is the only component allowed to control Docker. It accepts authenticated requests from the API only, performs only fixed actions on the LifeOS project (install a given version, roll back to a given version), and never acts on anything else on the Pi. Each release carries its own stack definition, which the updater installs before applying the version. Before every update the updater takes a backup linked to the versions involved; if the new version does not become healthy within a time limit, it rolls back automatically, restoring that backup when the database was migrated. The API reads the published releases and their notes with a read-only token limited to the repository, entered once in the interface. Updates, rollbacks and update settings require the Files password. Automatic updates are an option, off by default.

Consequences
After this version, no update needs the Pi's command line. Access to Docker is concentrated in one small, restricted service, which is the most sensitive part of the stack and is reviewed as such. Every update can be undone, with a clear warning when going back loses data entered since. Installing this version itself is the last manual installation.
--- END ADR-0033 ---

Acceptance criteria
1. On the local production stack (scratch project, scratch data folder, two locally tagged versions built from this code, for example 0.2.0-check.1 and 0.2.0-check.2 with a migration in the second), the interface announces the newer version with its notes, installs it, and Settings → About shows it.
2. A version made deliberately unhealthy is rolled back automatically, with its database backup restored when it had migrated, and the failure is shown with its reason.
3. A manual rollback over a migration shows the warning with the backup date, restores that backup, and runs the older version.
4. The updater refuses requests without the secret, refuses any project, image or action outside its fixed list, and never touches containers, images, volumes or networks outside the project (tested against unrelated containers and networks created for the test, then removed).
5. Updates, rollbacks and update settings are refused without the Files password.
6. Releases are read with a token and the API never returns the token; without a token or network, the interface says so and the rest of LifeOS works.
7. A change of the stack definition between the two test versions reaches the data folder through the update, with no manual copy.
8. Settings → Versions, Settings → System status, the update dialog and the progress view follow the design system, appear in the style guide in both themes, and are shown on desktop and phone in every listed state.
9. The one-time upgrade section exists and is as short as described; the runbook, releases.md and github-setup.md are updated and contain no IP address, password or personal name; ideas.md has the five entries of Part F.
10. Build, lint, format:check, test and test:integration pass; the release workflow still builds every image, including any new one; the report gives real counts, image sizes and build times.

Out of scope
- Any connection to the Pi, any change on it.
- HTTPS, off-site backups, WireGuard.
- Notifications outside the interface (mail, phone).

Save this spec verbatim in docs/specs/0033-in-app-updates.md, write the report in docs/reports/0033-in-app-updates.md, and print the full report at the end.

Plan approved, with the answers and corrections below.

Answers
1. Yes: going back to 0.1.0 is refused in the interface (it has no updater); the runbook keeps the command-line fallback.
2. Yes: "Later" and "Skip this version" need no password. Installing, rolling back and every setting do.
3. Add an optional "Registry token expires on" date in Versions, protected by the password. System status warns 30 days before it and 30 days before the releases token's expiry. When a pull is refused as unauthorized, say clearly that the registry token must be renewed and link to the runbook step.
4. After a successful rollback, drop the replaced database: the manual backup taken just before the restore holds the same data. Drop it only once the rolled-back version is healthy; keep it on any failure.
5. Yes: "Contents: read-only" on the LifeOS repository only is acceptable. Say so plainly in github-setup.md, with the reason.
6. Pull limit 30 minutes. Health limit 10 minutes instead of 5, so that a long migration on the Pi is not taken for a failure.
7. Yes: pull policy "missing", since version tags never move. releases.md must state that a published version is never rebuilt or re-tagged.
8. Report links open the report on GitHub at the version's tag.
9. Yes: refuse an install under 3 GB free on the disk of LIFEOS_DATA_DIR, which also holds Docker's data, with a clear message on System status.
10. Yes: three tabs at /settings, /settings/versions and /settings/status.

Corrections
A. Handover safety: if the new updater does not become healthy, the helper starts the previous updater image again and records the failure. The stack must never be left without a working updater.
B. After an automatic update at night, or an automatic rollback, the next visit shows it once: "LifeOS was updated to X overnight" with the notes, or "Version X failed and LifeOS went back to W" with the reason and a link to the details.
C. The restore option used by the updater (--confirm) can only be reached through the updater's fixed actions, never with a backup name or database chosen by a request. Test it.
D. In the report, list the pinned Docker CLI image with its exact version and digest, and the size of the lifeos-updater image for both platforms.

Proceed with the phases, updating the progress file after each one.
