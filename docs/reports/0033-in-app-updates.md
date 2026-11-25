# Report 0033 — In-app updates: available version, release notes, update, rollback, status

## Status

Complete on the development side. The ten acceptance criteria are met on this PC. The live check ran on a local production stack: project `lifeos-updatecheck` on port 8091, its data folder inside the Docker Desktop VM, one 0.1.0 and three locally tagged 0.2.0 check versions, and a fake GitHub releases server. Nothing ran on the Raspberry Pi or on GitHub. Read these first:

- **Before you start your API.**
  - Run `npm install` once: the repository gained the workspace `apps/updater`. No npm dependency was added.
  - Nothing changes in `.env`, and there is no new migration.
  - New settings are optional and in `.env.example`. Without them, development runs without an updater and without releases.
- **Your processes and data.**
  - When I started at 14:39, nothing listened on 4000, 4100, 5173, 5174, 8090 or 5432. Docker Desktop was stopped: I started it and ran `npm run db:up`. Both are still running.
  - `lifeos` was not touched. Port 4000 was never queried, and `.env` was never opened.
  - The check stack, its data folders, the test containers and networks, and the locally tagged images were removed at the end.
- **Five bugs were found by running things for real.** All are fixed and covered by tests (Deviations 1 to 5):
  - Compose leaves out the service with a profile, so every definition was refused.
  - The API image did not know its repository.
  - The helper that replaces the updater lost its program.
  - The one-time install left its operation open, and the new updater picked it up.
  - A version that Compose gave up on was reported with Compose's raw message.
- **Correction A was seen live, by accident.** Before the third fix, the helper failed. The old updater kept running. The update ended as "succeeded, but the updater stayed at its previous version", and the next updates worked.
- **The trigger `first-install` was renamed `command-line`.** The command-line fallback of the runbook installs a version with the same code as the interface: `lifeos run --rm updater install <version>`.

`docs/reports/0033-progress.md` was updated after each of the eight phases. It is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Wednesday 25 November 2026 between 16:33 and 16:36, after the last code change. Nothing listened on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes (19 s), including the typecheck of `apps/updater` |
| `npm run lint` | passes, no error and no warning (42 s). `apps/updater` is linted with `packages` and `tools` |
| `npm run format:check` | passes |
| `npm run test` (with `TZ=Europe/Brussels`, as in CI) | contracts 24 files / 365 tests, api 227 / 3504 and 2 skipped, web 140 / 2846, updater 7 / 133, release 1 / 18 |
| `npm run test:integration` | 26 files / 291 tests |

The two skipped API tests are the ones that cannot run on Windows (Report 0032).

| Moment | contracts | api | web | updater | release | integration |
| --- | --- | --- | --- | --- | --- | --- |
| Start of the task (Report 0032, last follow-up) | 22 / 328 | 220 / 3410 | 135 / 2800 | — | 1 / 18 | 26 / 291 |
| Phase 1, contracts, 14:46 | 24 / 365 | — | — | — | — | — |
| Phase 3, updater, 15:12 | — | — | — | 6 / 129 | — | — |
| Phase 4, API, 15:27 | — | 227 / 3504 | — | — | — | — |
| Phase 5, web, 16:10 | — | — | 140 / 2846 | — | — | — |
| End, 16:36 | 24 / 365 | 227 / 3504 | 140 / 2846 | 7 / 133 | 1 / 18 | 26 / 291 |

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Local stack with two check versions: the interface announces the newer one with its notes, installs it, About shows it | Met. Project `lifeos-updatecheck`. The dialog showed 0.2.0-check.2 with its date and notes. "Update now" with the Files password installed it in 21 s, and About shows 0.2.0-check.2. |
| 2 | An unhealthy version is rolled back automatically, its backup restored when it migrated, the failure shown with its reason | Met, three times. 0.2.0-check.3 migrates, then its API exits. The updater restored the backup it had just taken and went back. The reason is "The services api (restarting), proxy (created) did not become healthy." The logs are in the details. |
| 3 | A manual rollback over a migration warns with the backup date, restores it and runs the older version | Met. check.2 → check.1 showed the backup of 25 Nov 2026, 16:04. The restore removed check.2's table and the day entered under check.2; the day entered under 0.1.0 stayed. |
| 4 | The updater refuses requests without the secret, any project, image or action outside its list, and touches nothing outside the project | Met. 401 without or with a wrong secret. 403 from the proxy, even with the secret. 400 for a project, an image, a command or a version that is not one. 409 for a restore the plan did not choose. 404 or 405 for anything else. The two unrelated containers and the unrelated network kept their ids and states through every operation, then were removed. |
| 5 | Updates, rollbacks and update settings refused without the Files password | Met. 400 without it, 401 with a wrong one, for every route of install and settings. After five wrong passwords the device gets the waiting time of Files. Unit and HTTP tests cover the same. |
| 6 | Releases read with a token; the token never returned; without token or network the interface says so and the rest works | Met. No answer contains the token. Without a token: "Releases cannot be read: no releases token is set". With GitHub stopped: "GitHub cannot be reached…", while `/api/about`, `/api/goals` and the day answered 200. |
| 7 | A change of the stack definition reaches the data folder through the update | Met. check.2's definition adds a label to `api`. After the update, `stack/current/compose.prod.yaml` holds it and the container carries it. Going back to check.1 removed it. |
| 8 | Versions, System status, the dialog and the progress view follow the design system, are in the style guide in both themes, shown on desktop and phone | Met. The style guide has the section "Updates and status". 38 screenshots are listed below. |
| 9 | The one-time upgrade section is short; the runbook, `releases.md` and `github-setup.md` updated, with no address, password or name; `ideas.md` has the five entries | Met. The upgrade is one copy and one command. A search of the operations documents found no address and no name. |
| 10 | Build, lint, format:check, test and test:integration pass; the release workflow builds every image, the new one included; real counts, sizes and times | Met. See "Checks" and "Images". |

### The live check

The data folder sat inside the Docker Desktop VM (`/opt/lifeos-check`), at the same path for the "host shell" container and for the updater. That is the way it works on the Pi.

| Step | Result |
| --- | --- |
| 0.1.0 started from its own compose file; first Files password; a day entered | healthy |
| `bash install-updater.sh 0.2.0-check.1` from the host shell, as uid 1000 | 26 s. It created `stack/`, `updater/`, `updates/` and `updater-secret/secret` (64 hex characters, mode 600) and wrote `host.env`. It moved the 0.1.0 compose file to `stack/current`, took a `pre-update` backup with the tools of check.1, started check.1 and then its updater. The day entered under 0.1.0 was kept. |
| Versions without a token; token entered with the Files password | The releases appeared; GitHub's expiry header gave "Expires on 2027-11-25" |
| check.1 → check.2 from the dialog | 21 s. The progress showed "LifeOS is restarting. This page reconnects by itself." while the proxy restarted. The updater replaced itself with its check.2 image. The migration and the label are in place. |
| check.2 → check.3 | Rolled back by itself in 20 s. The restored backup is the one of this operation. The replaced database was dropped, and check.2's data was kept. |
| check.2 → check.1 with the warning | 30 s. Restore of the backup taken when LifeOS left check.1, then check.1 started healthy. |
| check.1 → check.3, then check.1 → check.2 and check.2 → check.3 again | Rolled back, installed, rolled back. The final screenshots come from these runs. |
| Registry token expiry set in the past | System status: "1 problem needs attention", the registry token first, with what to do |

The first attempts failed on the bugs listed above. The environment was then reset from 0.1.0: the project's own `down` and its folders, while the unrelated objects stayed.

### Your answers and corrections, as built

| Point | What was built |
| --- | --- |
| Answer 1 | 0.1.0 is listed with "Version 0.1.0 has no updater, so going back to it is done from the command line". The plan refuses it (`no-updater`). The runbook keeps the command-line way. |
| Answer 2 | "Later" and "Skip this version" ask nothing. Install, go back, automatic updates, both tokens and the expiry date ask for the Files password. |
| Answer 3 | "Registry token expires on", with the password, in Versions → Tokens. System status warns 30 days before both expiries, and shows a problem once expired. A pull refused as unauthorized ends the operation as "not applied" with "the registry token on the server must be renewed (docs/operations/raspberry-pi.md, "The registry token")". System status then marks the registry token as a problem, and Versions links to the runbook section on GitHub. |
| Answer 4 | The replaced database is dropped by `database:drop-replaced` only after the version runs healthy, in both directions. It is kept on any failure. The step "Remove the database kept aside" shows it. |
| Answer 5 | `github-setup.md` step 8 says plainly why it is "Contents: Read-only" and what that permission allows. |
| Answer 6 | Pull limit 30 minutes; health limit 10 minutes. A service seen stopping three polls in a row fails at once, and a Compose refusal is explained. |
| Answer 7 | Pull policy "missing" for the definition's images, and the updater image is pulled only when it is absent. `releases.md` says a published version is never rebuilt or re-tagged. |
| Answer 8 | Report links resolve against `https://github.com/<repository>/blob/<tag>/`. Any other link stays plain text. |
| Answer 9 | The plan refuses an install under 3 GB free on the disk of the data folder. System status shows "Updates are refused below 3 GB free. Remove the images of old versions". |
| Answer 10 | Tabs General, Versions and System status at `/settings`, `/settings/versions` and `/settings/status`. |
| Correction A | The helper recreates the updater and waits up to 3 minutes for it to be healthy. Otherwise it records the failure and starts the previous updater image again from `stack/previous`. The old updater, still waiting, ends the operation as "succeeded, the updater stayed at its previous version" when the helper does not answer. This was seen live; the restart of the previous image is covered by a unit test. |
| Correction B | The next visit shows once "LifeOS was updated to X overnight" with the notes, or "Version X failed and LifeOS went back to W" with the reason and "Details". This covers every automatic operation, and every rollback or failure. "OK", "Details" or closing the progress view marks it seen for all devices. |
| Correction C | `backup:restore --confirm <database>` is refused unless it names the database replaced. The updater's allow-list accepts it only as `backup:restore <a pre-update backup name> --production --confirm lifeos --json`. The backup comes from the updater's own plan; the request only confirms it, and a different name is refused (409). Tests cover the script, the allow-list (a daily backup, a path, another database, another target), the service, the HTTP route, and the live stack. |
| Correction D | Below, under "Images". |

### Images

| Item | Value |
| --- | --- |
| Pinned Docker CLI image | `docker:29.10.1-cli@sha256:6e26c5a09acc481245d6b50836f1f713c609e51ebc88735c08f5aa4b3c91e15a` (multi-platform index; amd64 manifest `sha256:2e7e18e61525a6ea49792681dfcdcb0676a10c25ce66b876ff0ba47bd44dd102`). Used only as a build stage: the updater copies its static `docker` (29.10.1) and `docker-compose` (v5.8.0) binaries. |
| `lifeos-updater` download, amd64 | 106 MB (OCI export of a build without cache) |
| `lifeos-updater` download, arm64 | 104 MB |
| `lifeos-updater` in the local store, amd64 | 456 MB (Docker Desktop's figure, compressed and unpacked layers together) |
| Build without cache, one platform | updater 34 s (amd64), 38 s (arm64) |
| Build without cache, both platforms in one build, as the release workflow does | api 52 s, web 26 s, tools 37 s, updater 45 s |
| Check versions, rebuilt after a code change | 1 to 10 s per image |

The other images are unchanged in size: `lifeos-api` 532 MB, `lifeos-web` 95 MB and `lifeos-tools` 1.17 GB in the local store.

### Screenshots

In `docs/reports/0033-in-app-updates/`, each at 1920 and 390 px unless noted:

| File | What |
| --- | --- |
| `settings-tabs` | Settings → General with the three tabs |
| `versions-no-token` | Versions without a releases token |
| `versions-releases` | Versions with the releases, notes, actions, the automatic option, history and tokens |
| `versions-unreachable` | Versions when GitHub cannot be reached (viewport) |
| `update-available` | The dialog of a new version over Today |
| `progress-0.2.0-check.2`, `progress-reconnecting-0.2.0-check.2` (1920) | An update in progress, then while LifeOS restarts |
| `result-0.2.0-check.2` | A success, with "Reload LifeOS" |
| `progress-0.2.0-check.3`, `progress-reconnecting-0.2.0-check.3` (1920) | The update to the broken version |
| `result-0.2.0-check.3` | The automatic rollback after the failure, with the reason and the steps of both directions |
| `notice-rolled-back` | The rollback shown once on the next visit |
| `details-rolled-back` | The details of that operation, with the logs |
| `rollback-warning` | Going back over a migration: the warning with the backup date and the password |
| `progress-back-0.2.0-check.1`, `result-back-0.2.0-check.1` (1920) | The manual rollback in progress and done |
| `versions-history` | The history of every operation |
| `status-problem` | System status with a problem first |
| `settings-about` | About showing 0.2.0-check.2 |
| `style-guide-default`, `style-guide-default-dark` | The style guide section in both themes |

`progress-back` and `result-back` were taken before the last change of the progress view, which now shows "LifeOS runs … again." in place of the reason under the title. The other results were taken after it.

### What was built

| Part | Where |
| --- | --- |
| A, updater | `apps/updater`: domain `docker-commands` (builders and the allow-list), `images`, `stack-manifest`, `update-plan`, `operation-record`, `health-verdict`; application `operation-run`, `updater-service`, `ports`; infrastructure `docker-runner` (clean environment, refusal before any process), `docker-stack`, `file-operation-store`, `host-probes`; interface `configuration`, `server`; `main.ts` (`serve`, `handover`, `install`). `infra/stack.json`; the `updater` target of `infra/Dockerfile`; the `updater` service in `infra/compose.prod.yaml` (socket, read-only, no capability, `no-new-privileges`, same-path mounts, registry login read-only); `infra/updater/install-updater.sh`. |
| B, sequence | `operation-run`: steps, health watch, automatic rollback with restore, records and logs, recovery after a restart, handover. Tools: `migration:level`, `database:drop-replaced`, `backup:now --kind pre-update --from --to --json`, `backup:restore --confirm --json`; backup kind `pre-update` (10 kept). |
| C, releases | API `domain/updates`, `application/updates`, `infrastructure/updates`, `interface/updates`. `LIFEOS_RELEASES_REPOSITORY` is set by `release.yml`. |
| D, interface | `ui/{Dialog,SectionTabs,StepList,StatusList}`, `color.status` in both themes, `features/updates`, `features/settings/SettingsTabs`, routes, the "Updates and status" section of the style guide. |
| E, runbook | `raspberry-pi.md` ("Upgrade to 0.2.0, once", every day, install and go back from the interface with a fallback, registry token, disk space), `releases.md` ("How a release reaches the Pi"), `github-setup.md` (step 8). |
| F, ideas | `docs/ideas.md`: three entries in "Technical", Files on desktop in "Later", and a new subsection "Home upkeep" for the recurring tasks. |
| G, ADR | `docs/decisions/ADR-0033-in-app-updates-and-rollback.md`, verbatim, with the headings of ADR-0019. |

## Deviations

**Found by the live check, fixed**

1. **Compose leaves profiled services out of `compose config`,** so `tools` was missing and the definition check refused every version. The check (`servicesMissingFrom`) no longer asks for the tools service. Its image is the one of `migrate`, which is checked.
2. **The API image lacked `LIFEOS_RELEASES_REPOSITORY`.** An early scripted edit of the Dockerfile matched nothing, and the variable was never set. I added it, and checked every other scripted edit of the task.
3. **The helper lost its program.** `compose run updater handover <id>` replaces the command of the image, so Node ran `handover` as a file. The updater image now has `ENTRYPOINT ["node","apps/updater/src/main.ts"]` and `CMD ["serve"]`.
4. **The command-line install left its operation open** when it started the updater service, and the new service "resumed" it. It now closes its record before starting the service, then rewrites it with the result of the updater's start. A test fails without the fix.
5. **A version that Compose gave up on** was reported with Compose's raw text. The failure is now "unhealthy" and names the services and their states (`notHealthyReason`); Compose's text goes into the log.

**Choices not spelled out by the spec**

6. **The updater shares the `lifeos` network** and checks that the caller has the address of `api` (Docker's DNS) on top of the secret. A second network would have needed a second subnet on the Pi. The secret is created by the upgrade script into `updater-secret/secret`, which `api` mounts read-only.
7. **The installed version is `stack/current/version.env`,** passed as the last environment file; the old `LIFEOS_VERSION` line of `.env.production` no longer matters. Two facts of the Pi are kept in `stack/host.env`: the group of the Docker socket and the folder of the registry login.
8. **Releases are read from the API image's repository name,** set by the release workflow, so nothing is typed. The GitHub address can be overridden (`LIFEOS_RELEASES_API_URL`), which the check used for the fake server.
9. **"Show pre-releases" is a view setting kept per browser,** not a setting of the installation, so it asks no password. Pre-releases are never offered by the dialog nor installed automatically.
10. **The update settings and the token are files** in `updates/` (mode 0600), not database rows. A restore would otherwise rewind them, and they must stay out of the backups.
11. **The API domain has its own semantic-version module.** Its domain may not import the contracts (lint rule). A test keeps it equal to the contracts one, with the limits and the backup kinds.
12. **A restore by the updater also takes the manual backup of the restore script** (Correction B of Task 0032), besides the `pre-update` backup of the operation. That makes two dumps of the same data; I kept the safety of the script unchanged.
13. **A failed automatic update is never tried again by itself.** Every version that ended "rolled back", "failed" or "not applied" is excluded from the night run; it can still be installed by hand.
14. **The night run waits for that day's daily backup** and runs 30 minutes after `BACKUP_TIME`, which the API now also receives.
15. **The progress view polls outside the query cache.** The restart of the API would otherwise show the page "LifeOS cannot reach its server", which `AppLayout` now holds back while an operation is watched.
16. **The style guide's colour test lists the new token groups** (`--color-status-`, `--size-release-notes`, `--size-version-column`), as Tasks 0030 and 0031 did. The route tests list the new section.
17. **`npm run release` writes six `package.json` files** (with `apps/updater`); `releases.md` and its test were updated.
18. **My own slips:**
    - shell heredocs swallowed backslashes four times (`\n` and Dockerfile line continuations), and Python on Windows read a file as cp1252 once; every changed file was then checked for UTF-8 and LF;
    - five test expectations of mine were wrong;
    - a browser step opened a page during a restart.

**Not verified**

19. These were not verified:
    - Anything on the Raspberry Pi: the upgrade script there, the gid of its Docker socket, the registry login in your `~/.docker/config.json`, real pulls from `ghcr.io` with it, the arm64 updater on real hardware, Compose v5.8 against the Pi's Docker 29 engine, and the free space of its SSD.
    - The release workflow on GitHub, and the fine-grained token against the real GitHub API. The fake server answered like the API, including the expiry header.
    - Under emulation, the arm64 updater image crashes in V8's WebAssembly trap handler, which Node uses to strip types. It runs normally with `--disable-wasm-trap-handler`. This comes from QEMU: the 0.1.0 tools image already runs TypeScript on the real Pi. Its binaries (`docker`, `compose`, `node`) report arm64.
    - The restart of the previous updater image by a failing helper (Correction A) is covered by a unit test only. Live, the helper failed before reaching that point (Deviation 3), and the old updater was kept.
    - The automatic night update. Its notice is shown in the style guide and by an app test.

## Open questions

1. **Images of old versions.** Each version adds about 1 GB of images on the SSD, and the updater refuses below 3 GB free. Should the updater be allowed to remove LifeOS images older than the previous version, by full name, as a fixed action?
2. **The manual backup of a restore** (Deviation 12) doubles the dump when the updater restores. Keep it, or let `--confirm` skip it since the `pre-update` backup of the same moment exists?
3. **The first install of a new Pi** goes through 0.1.0 and then the upgrade script (runbook, "First install"). Acceptable, or should the script also handle a fresh folder directly?

## Proposals for later specs

1. A fixed action to remove LifeOS images older than the previous version (Open questions 1).
2. Compile the updater to JavaScript in its image, so that it does not need Node's type stripping at run time (and runs under emulation).
3. A test registry in CI to exercise pulls with credentials.
4. Carried over: separate bundles per page, HTTPS with a `Secure` cookie, off-site copies of the backups.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0033-in-app-updates.md`, `docs/decisions/ADR-0033-in-app-updates-and-rollback.md`, `docs/operations/{raspberry-pi,releases,github-setup}.md`, `docs/architecture.md`, `docs/ideas.md`, `README.md`, this report and its 38 screenshots |
| Repository | `package.json` (workspace, lint), `package-lock.json`, `eslint.config.mjs` (updater layers), `.env.example` |
| Infra | `infra/Dockerfile` (CLI stage, `updater` target, API repository variable), `infra/compose.prod.yaml`, `infra/stack.json`, `infra/updater/install-updater.sh` |
| Workflows | `.github/workflows/release.yml` (fourth image, repository build argument) |
| Release | `tools/release/src/package-versions.ts`, `release.spec.ts` |
| Contracts | New `src/updates/{semantic-version,operations,updater-protocol,updates,system-status}.ts`, `semantic-version.spec.ts`, `updates.spec.ts`. Edited `about/about.ts`, `common/error.ts`, `index.ts` |
| Updater | New workspace `apps/updater`: `package.json`, `tsconfig.json`, `vitest.config.ts`, `src/main.ts`, `src/domain/*` (6 modules, 4 specs), `src/application/*` (3 modules, 1 spec), `src/infrastructure/*` (4 modules, 1 spec), `src/interface/*` (2 modules, 1 spec), `test/fakes.ts` |
| API | New `domain/updates/{semantic-version,releases,update-schedule,system-checks}.ts` and 2 specs; `application/updates/{updates-ports,releases-watch,manage-updates,get-system-status,updates-error}.ts` and 1 spec; `infrastructure/updates/{github-releases-source,file-update-stores,http-updater-client}.ts` and 1 spec; `interface/configuration/updates-configuration.ts` and spec; `interface/updates/{updates.module,updates.controller,system-status.controller,updates-response,updates-schedulers}.ts` and `updates.controller.spec.ts`; `interface/updates-contracts-agreement.spec.ts`; `scripts/{migration-level,drop-replaced-database}.ts`; `test/fake-updates.ts`. Edited `domain/backups/{backup-name,backup-retention,backup-freshness}.ts` and specs, `application/files/{files-error,files-lock}.ts`, `interface/files/files.module.ts`, `interface/validation/{api-exception.filter,contract-pipes}.ts`, `interface/configuration/configuration.module.ts`, `interface/app.module.ts`, `scripts/{backup-now,restore-backup,tools}.ts`, `scripts/operations/{command-line,backup-store,database-names,operations.spec}.ts`, `test/start-test-api.ts` |
| Web | New `ui/{Dialog,SectionTabs,StepList,StatusList}`, `ui/updates-controls.test.tsx`; `style/format/updates.ts` and test; `data/endpoints/updates-endpoints.ts`, `data/queries/updates-queries.ts`; `features/updates/*` (17 files and 2 tests); `features/settings/SettingsTabs.tsx`; `features/style-guide/UpdatesSection.tsx`; `app/updates.test.tsx`; `test/fake-updates-api.ts`. Edited `style/tokens/{theme,scale}.ts`, `style/themes/{default,default-dark}.ts`, `style/theme-contrast.ts`, `style/themes.test.ts`, `style/index.ts`, `test/themes/test-contrast.ts`, `ui/index.ts`, `data/index.ts`, `data/queries/query-keys.ts`, `features/settings/{SettingsPage.tsx,about-view.ts}`, `features/rewards/RewardsProvider.tsx`, `features/style-guide/{guide-sections,ColorSection}.tsx`, `app/{AppLayout,SettingsRoute,routes}.tsx`, `app/paths.ts`, `app/routes.test.tsx`, `app/style-guide-themes.test.tsx`, `test/fake-api.ts` |

The only new image is the build stage `docker:29.10.1-cli`, pinned by digest. No npm dependency was added: the updater uses `zod` and `@lifeos/contracts`, already in the lockfile.

## Follow-ups

Applied on Wednesday 25 November 2026 after the report was accepted. Nothing changes for your API: no migration, no new setting.

| Point | What was done |
| --- | --- |
| Answer 1 | `docs/ideas.md`, "Technical": "A fixed updater action that removes LifeOS images older than the previous version, by full name, after a successful update." |
| Answer 2 | No change: the restore keeps its manual backup, also when the updater restores. |
| Answer 3 | No change: a first install goes through 0.1.0, then the upgrade script. |
| Correction A | `infra/updater/install-updater.sh` now fails safely. It downloads the updater image before touching anything. From the moment it moves `compose.prod.yaml`, any exit (an error, a failure of the updater, the updater killed, an interruption) runs one step that puts 0.1.0 back: the compose file returns to its original path and the slots `stack/current`, `stack/previous`, `stack/incoming` are removed. An operation the updater left open is kept aside as `updater/interrupted-<time>.json`, so that it does not block the next run. Last, 0.1.0 is started again, up to three times, but only if `api` and `proxy` are not running healthy on their 0.1.0 images. The script also puts back a compose file that an earlier run had left in `stack/current`. Proven live below. |
| Correction B | `docs/operations/raspberry-pi.md`, "Upgrade to 0.2.0, once" → "If the upgrade fails": what the last line says, what the script has put back, `lifeos ps` and `curl -s http://localhost/api/health` to check 0.1.0, that nothing else needs doing before reporting, running it again once fixed, and the one case to report with `lifeos up -d`. |
| Correction C | Every run ends with one `Result:` line: `LifeOS <version> is installed and runs with its updater…`, or `the upgrade to <version> failed; 0.1.0 is still running.` That second line is printed only after checking that `api` and `proxy` are running healthy on 0.1.0 images (up to 2 minutes). Otherwise the line says 0.1.0 does not run normally, or that Docker did not answer. A run after a success says "already runs with its updater; nothing was done". |

### The live proof

A scratch 0.1.0 stack: project `lifeos-updatecheck`, the data folder inside the Docker Desktop VM, a day entered. Two images: `0.2.0-check.1`, built from this code, and `0.2.0-fail.1`, the check.1 updater with an entrypoint that exits 1 at once. The containers were compared by name, id, image, state and start time; the compose file by its SHA-256.

| Run | Printed | State afterwards |
| --- | --- | --- |
| 1. Updater fails at start (`0.2.0-fail.1`) | "this updater fails at start on purpose", "The stack of 0.1.0 is back at …/compose.prod.yaml.", `Result: the upgrade to 0.2.0-fail.1 failed; 0.1.0 is still running.` Exit 1 | The five containers are identical: same ids, states and start times; none was stopped or recreated. `compose.prod.yaml` is back at its path with the same SHA-256. Only `stack/host.env` and the empty `updater/` remain. Health `0.1.0`. |
| 2. Updater killed while it started check.1 (`docker kill` of its container as soon as a check.1 container existed) | "Starting 0.1.0 again (attempt 1 of 3)…", then attempt 2, then `Result: … failed; 0.1.0 is still running.` 20 s in all | Here 0.1.0 had to be recreated, since check.1 had begun replacing it. Every container runs a 0.1.0 image again; PostgreSQL was never restarted. The compose file is back, identical. The open operation is set aside as `updater/interrupted-….json`. The day entered under 0.1.0 is there. |
| 3. Run again with check.1 | `Result: LifeOS 0.2.0-check.1 is installed and runs with its updater.` 26 s | check.1 and its updater run; a further run says "nothing was done" |
| 4. Back to 0.1.0 by the runbook's command-line way, then runs 1 and 2 again with the final script | Same lines as above | Run 1: containers and files identical again. Run 2: 0.1.0 running in 20 s. The script also put back the compose file the runbook's way had left in `stack/current`. Then a last run with check.1 succeeded. |

Three faults of the script were found and fixed by these runs:
- the download of the updater image came after the compose file was moved, so a failed download would have left it moved;
- the first restart of 0.1.0 after a kill can leave the proxy stopped, because Compose had been interrupted while replacing it, hence the three attempts;
- `compose ps` without `--all` hides a stopped proxy, which made the first attempt wait its full 2 minutes before the second.

**Not verified:** the script on the Pi itself (its Compose 2.40, `sudo`, the real registry), and the arm64 updater on real hardware. The proof above stands whatever stops the updater, at start or later.

### Checks

Run between 16:56 and 16:59, after the last change, with nothing listening on port 4000:

| Command | Result |
| --- | --- |
| `npm run build` | passes (16 s) |
| `npm run lint` | passes, no error and no warning (41 s) |
| `npm run format:check` | passes |
| `npm run test` | contracts 24 files / 365, api 227 / 3504 and 2 skipped, web 140 / 2846, updater 7 / 133, release 1 / 18 |
| `npm run test:integration` | 26 files / 291 |

The scratch stack, its folders and the locally tagged images were removed again. Docker Desktop and the development database still run.

Files touched by the follow-ups: `infra/updater/install-updater.sh`, `docs/operations/raspberry-pi.md`, `docs/ideas.md`, this report.
