# LifeOS — architecture

![The architecture of LifeOS](images/architecture.svg)

The Docker stack on the Raspberry Pi, the layers of the web app and the API, and the outside services they call.

## Constraints
- Runs on a Raspberry Pi 5 (ARM64 Linux), reachable only from the local network, including through the project lead's VPN (ADR-0003).
- Garmin data arrives through the Personal API (ADR-0015).
- English only (ADR-0001).
- Technology stack in ADR-0005; database administration in ADR-0006.

## Repository layout
| Folder | Content |
|---|---|
| apps/api | HTTP API, NestJS |
| apps/web | Browser application, React |
| apps/updater | The updater of the production stack: installs and undoes versions on request of the API (ADR-0033) |
| packages/contracts | Request and response types shared by the API and the web app |
| tools/release | `npm run release` and the changelog reader of the release workflow |
| infra | Container definitions: the development database services, the production images (`Dockerfile`, `images/`) and the production stack (`compose.prod.yaml`) |
| .github/workflows | Continuous integration and the release workflow |

packages/contracts depends only on zod. apps/api, apps/web and apps/updater may depend on packages/contracts, never on each other.

## API layers
Bottom to top. A layer may only depend on layers below it.

| Layer | Location | Responsibility |
|---|---|---|
| Domain | apps/api/src/domain | Entities, value objects and rules in plain TypeScript. No framework, no database. |
| Application | apps/api/src/application | Use cases, and the interfaces they need from the outside (repositories, probes, importers). |
| Infrastructure | apps/api/src/infrastructure | Implementations of application interfaces: Prisma, files, Garmin HTTP. |
| Interface | apps/api/src/interface | NestJS controllers and modules, HTTP mapping, wiring. |

## Web layers
Bottom to top. A layer may only depend on layers below it.

| Layer | Location | Responsibility |
|---|---|---|
| Style | apps/web/src/style | Design tokens and themes. The only place where colors, fonts and sizes are defined. A theme is one file of `style/themes` (ADR-0030). |
| UI | apps/web/src/ui | Generic presentational components built on the tokens. |
| Data | apps/web/src/data | API client and data access, using packages/contracts. |
| Features | apps/web/src/features | Screens and feature components. |
| App | apps/web/src/app | Entry point, routing, providers. |

Page layout: the shell (`ui/AppShell`) gives its pages two custom properties for its width class, `--page-gutter` (one of the `--gutter-*` tokens) and `--sticky-top` (one of the `--sticky-top-*` tokens, which `stickyTopsPx` of `style/tokens/scale` computes as the top bar height plus the gutter). An element that sticks while the window scrolls uses `top: var(--sticky-top)`, so it stays one gutter below the top bar. `app/sticky-elements.test.ts` lists every sticky rule of the application; the stylesheet guard accepts these two properties besides the theme tokens.

## Themes, settings and profile
ADR-0030. How to add a theme is in `docs/design/themes.md`.

| Layer | Content |
|---|---|
| Database | `app_settings` (one row: the id of the theme of the installation, `default` at first, and the id of its style, `classic` at first), `profile` (one row: display name, birth date, height in centimetres between 50 and 260, the photo) and `profile_photo` (media type and bytes, as `learning_cover`). Check constraints keep one row in each of the two first tables. The migration writes both rows; `db:seed` puts them back to their first state. |
| Domain | `apps/api/src/domain/settings` (a theme id is a slug of at most 40 characters; the API does not know the list of themes), `domain/profile` (`profile`: the rules of the name, the birth date between 1900 and today and the height; `birthday`: the month and day of a birth date, a 29 February counting as 28 February in a year without it, and the age in whole years; `profile-photo`) and `domain/pictures/picture-file` (the signature check of an uploaded picture and its 2 MB limit, shared with the book covers). |
| Application | `application/settings` (`GetSettings`, `ChangeSettings`, the port `SettingsRepository`) and `application/profile` (`GetProfile`, `ChangeProfile`, `ChangeProfilePhoto`, `RemoveProfilePhoto`, `GetProfilePhoto`, the port `ProfileRepository`). `loadLifeHistory` reads the birthday for the achievements. |
| Infrastructure | `prisma-settings-repository`, `prisma-profile-repository`. `milestones/folder-artwork-store` also lists the five contract folders inside each folder named after a theme id. |
| Interface | `interface/settings` and `interface/profile`. An uploaded photo arrives as a raw body, like a cover. A successful change of the profile is a change request, so the milestones engine runs after it. |
| Contracts | `packages/contracts/src/settings/settings.ts` and `profile/profile.ts`; `garminStatusResponseSchema` carries `syncIntervalMinutes`. |
| Web, style | `tokens/theme.ts` is the type of a theme: colours with the pixel palette, hatch, chart, gym figure tokens, shadows, the scale (`tokens/scale.ts`, shared by both shipped themes as `defaultScale`) and the two variants. `themes/default.ts` and `themes/default-dark.ts` are the two themes; `registered-themes.ts` registers every file of `themes/` by a glob and `theme-registry.ts` validates the ids; `custom-properties.ts` turns a theme into custom properties and applies it; `first-paint.ts` keeps the local copy; `theme-contrast.ts` lists the pairs whose contrast the tests check for every theme. |
| Web, ui | `ui/theme` (`ThemeProvider`, `useTheme`, `useThemeRegistry`, `useThemeMediaQueries`, and `ThemeScope`, which applies a theme to one container). What TypeScript computes reads the theme: chart geometry (`charts/chart-geometry`, `ChartStyle`), the calendar grid, the breakpoints, the sprite and chest timings, the size of a gym figure, and the canvas of the pixel drawings, which paints with `color.pixel` and repaints when the theme changes. `pixel/themed-artwork` looks a file up in the folder of the theme, then in the shared one. `ui/UserMenu` is the menu of the user chip. |
| Web, data | `useSettings`, `useSaveSettings`, `settingsWithin` (the answer within a delay, for the first paint), `useProfile`, `useSaveProfile`, `useChangeProfilePhoto`, `useRemoveProfilePhoto`. Saving the profile reloads the milestones. |
| Web, features | `features/settings`: `ThemeChoiceProvider` (the choice, its save, the local copy, the API winning over the copy, the earlier theme put back when a save fails), `SettingsPage` (Appearance with a preview of each theme drawn in a `ThemeScope`, Profile, Goals as summaries with "Edit goals", Garmin as configured with "Sync now"). `features/profile`: the profile panel, which saves by itself, and `square-photo` (the centre of the picture, 512 px at most). `features/images/shrink-image` is shared with the book covers. `features/style-guide`: one section per address, a theme selector that previews inside the guide only, and "Compare" in two themes side by side. |
| Web, app | `first-theme.ts` chooses the theme before the first render (the local copy, otherwise the settings answer within 1.5 s, otherwise Default) and `main.tsx` applies it; the page itself sets its background from the local copy in `index.html`, before the bundle loads. `AccountMenu` is the top bar menu ("Edit profile", "Settings", one row per theme); `SettingsRoute` at `/settings`; `StyleGuideRoutes` at `/style-guide/:section` with `?theme=` and `?compare=`; a section that moved is sent to its new address with the same parameters (`movedGuideSection`: `/style-guide/colours` to `/style-guide/colors`), an unknown one to the first section. A section chosen from the list opens at its top (`features/style-guide/section-top`). |

| Route | Purpose |
|---|---|
| `GET`, `PUT /api/settings` | The theme and the style of the installation, `{ themeId, styleId }`; `PUT` takes either or both and keeps the other |
| `GET`, `PUT /api/profile` | Display name, birth date, height; the answer adds the age and the address of the photo |
| `PUT`, `DELETE /api/profile/photo` | Replace the photo with an uploaded picture, or remove it; both answer the profile |
| `GET /api/profile/photos/:id` | A stored photo; a new upload has a new address |

The achievement parameter `around` of the family `alcohol-free-periods` accepts `"birthday"`: the week is then the one that holds the birthday of the profile, and the achievement stays locked while no birth date is set.

## Styles
ADR-0036. A theme changes the colors; a style changes the arrangement of the interface. Classic is the default style and the reference of every component; Source overrides the top block of Today only. Theme and style are chosen independently.

| Layer | Content |
|---|---|
| Database | `app_settings.style_id` (40 characters at most, `classic` by default; the migration `interface_style` puts every existing installation on Classic). |
| Domain and application | `domain/settings`: a style id follows the rule of a theme id, and the API does not know the list of styles; `changedSettings` merges a change of the theme, of the style or of both into the stored settings. `ChangeSettings` loads, merges, validates and saves. |
| Contracts | `settingsSchema` answers `{ themeId, styleId }`; `settingsInputSchema` takes either or both and refuses an empty change. |
| Web, style | `style/interface-styles/*.ts`, one file per style (`{ id, label }`), registered by a glob in `registered-interface-styles.ts` and validated by `interface-style-registry.ts` (Classic first and the fallback for an unknown id). `first-paint.ts` keeps the style under its own key, `lifeos.first-style`, next to the theme. |
| Web, ui | `ui/interface-style`: `InterfaceStyleProvider` (the active style and the overrides of every style), `useInterfaceStyleId`, `defineOverridable(name, Classic)` (a component that renders the override of the active style, otherwise its Classic version) and `overrideOf(slot, component)`, typed so that an override takes exactly the props of its Classic version. `ui/ChoiceCards` (the cards of Settings → Appearance, `compact` in the profile menu). `UserMenu` has the rows "Theme" and "Style", each opening its chooser in place. |
| Web, features | `features/settings`: `use-setting-choice` (the choice, its save, the API winning over the local copy, the earlier value put back when a save fails), shared by `ThemeChoiceProvider` and `StyleChoiceProvider`; `StylePreview`; `appearance-choosers` (the theme and style choosers of the menu and of Settings). `features/today/TodayHero` is the overridable top block of Today (`ClassicTodayHero`); `features/today/source` holds its Source version. |
| Web, app | `first-appearance.ts` chooses the theme and the style before the first render (the local copies, otherwise the settings answer within 1.5 s, otherwise Default and Classic); `style-overrides.ts` lists the overrides of each style. |

To add a style: add a file to `apps/web/src/style/interface-styles/` exporting `interfaceStyle` with an id and a label, then list its overrides in `apps/web/src/app/style-overrides.ts` with `overrideOf(<overridable component>, <its version>)`. A component becomes overridable with `defineOverridable` in the layer that owns it; every component a style does not override stays Classic.

### The Source hero
`features/today/source`: `source-hero` (the view: the score with its change and the pillar that rose the most, the rings in the order Health, Social, Learning, the layers of the weekly history, the key figures of an area, drawn by `KpiCard` at its `compact` density inside a surface that hugs each figure, and `heroSpanAt`, the layout from the hero's own width: `--size-hero-wide` and `--size-hero-narrow`), `source-records` (six records, the most recent first and a same-day tie in the order Longest run, Best sleep, 30 nights, Lowest weight, Most steps in a day, Best running week, Gym sessions, best week, labels short enough for one line; never the logging streak or the alcohol-free stretch, which the hero shows already, nor the lowest weight on the day it is set, which repeats the Weight key figure, nor a weak record: a best gym week under 3 sessions or a best running week under 5 km, the two thresholds of `WEAKEST_RECORDS_SHOWN`, the next record taking the freed row; in two columns as many as the space under the milestone holds, in one column the two most recent), `PillarRings` (focus or hover isolates the pillar in the chart and opens its criteria), `SourceTodayHero`. It uses `ui/RingGauge` (the arc is the SVG attribute `stroke-dashoffset`, computed from the share; while the first display of the day waits for its data, the fill is held at its start, so it plays once), `ui/charts/StackedAreaChart` with its model `stacked-area-model` (room above the plot for the end total only, no headroom above the highest total, round steps of at most three gridlines, month labels, the current total at the end, a reader week by week for the pointer and the keyboard), `MilestoneCard` with `highlightsFit="space"` and `ui/fitting` (the records block takes the space left with `contain: size`, so it never makes the column taller; the rows that do not fit entirely are hidden, measured in a layout effect and again by a `ResizeObserver` before paint; with no row, the block and its heading are hidden), `ui/motion/use-count-up` (the theme's `--motion-count-up` and `--ease-decelerate`, nothing under reduced motion), `MarkerShapeProvider` (round markers) and the `thick` track of `MilestoneCard`. The count-up and the ring fill play with the entrance of Today, on the first display of the day. The style guide shows both heroes at `/style-guide/today-hero`.

## Production, versions and backups
ADR-0032. How to release and operate is in `docs/operations/`.

| Layer | Content |
| --- | --- |
| Domain | `apps/api/src/domain/backups`: `backup-name` (a backup is named after its UTC second and its kind: `daily`, `manual`, `pre-migration` or `pre-update`), `backup-retention` (the newest daily backup of each of the last 7 days, 4 ISO weeks and 12 months that have one, counted in a time zone; the 10 newest manual, pre-migration and pre-update backups of each kind apart), `backup-freshness` (stale after 36 hours, a catch-up after 24) and `daily-run` (the next run at a time of day in a time zone). `domain/calendar/local-day` takes a time zone, Europe/Brussels by default. `domain/files/client-device` reads `X-Forwarded-For` only from a trusted proxy: loopback when no proxy is configured, otherwise the listed addresses only. |
| Application | `application/about`: `GetAbout` and its ports `MigrationLevelProbe` and `BackupCatalog`, with the build information. |
| Infrastructure | `infrastructure/backups/folder-backup-catalog` (the complete backups of a folder and their sizes) and `infrastructure/database/prisma-migration-level-probe` (the latest finished migration and how many). |
| Interface | `interface/about` (`GET /api/about`). `interface/configuration`: `build-configuration` (`LIFEOS_VERSION`, `LIFEOS_RELEASE_DATE`, `LIFEOS_COMMIT`, the version of `package.json` otherwise), `backups-configuration` (`BACKUPS_PATH`, the time zone of the server), `TRUSTED_PROXY` in `files-configuration`, `OVERRIDES_PATH` in `milestones-configuration`. `GET /api/health` carries the version. |
| Contracts | `packages/contracts/src/about/about.ts`; `HealthResponse` gains `version`. |
| Web | `data`: `useAbout`. `features/settings`: the "About" section and `about-view` (the rows, and the warning shown with `AlertBanner` when the last backup is older than 36 hours or missing). |
| Operations | `apps/api/scripts`: `backup-now`, `list-backups`, `restore-backup`, `verify-backup`, `export-data`, `import-data`, `migrate-on-start`, `backup-service`, and `tools`, the command dispatcher of the tools image; their parts are in `scripts/operations` (the PostgreSQL client, inside the development container or direct in the image; dumps, row counts of a dump, restore into a new database and swap, migration plan). They run from TypeScript with Node; `scripts/source-imports.ts` lets them load API source modules. |
| Images and stack | `infra/Dockerfile` builds `api`, `web`, `tools` and `updater` for amd64 and arm64 without emulation: every build step runs on the build machine, dependencies of the target are installed with `--os`, `--cpu` and `--libc`, and `infra/images/copy-dependency-closure.mjs` copies the exact production closure out of the lockfile. `infra/images/nginx.conf` is the reverse proxy. `infra/compose.prod.yaml` runs them with all data under `LIFEOS_DATA_DIR`. |

| Route | Purpose |
| --- | --- |
| `GET /api/about` | Version, release date, build commit, migration level, time zone of the server, the last backup and whether it is older than 36 hours |

## In-app updates
ADR-0033. How a release reaches the Pi is in `docs/operations/releases.md`; the runbook keeps the command line as a fallback.

### The updater
`apps/updater` is a small Node program run from its TypeScript sources, with no framework, and the only part of LifeOS with access to Docker. Its image is the Node image plus the static `docker` and `docker-compose` binaries of `docker:29.10.1-cli` (pinned by digest), and it carries the stack definition of its version in `/lifeos-stack/` (`infra/compose.prod.yaml`, `infra/stack.json`). Its entry point is `node apps/updater/src/main.ts` with the commands `serve` (the service), `handover <operation>` (the helper that replaces the service) and `install <version> [--restore <backup>]` (the command line).

| Layer | Content |
|---|---|
| Domain | `docker-commands` (the builders of every Docker command and `dockerCommandRefusal`, the allow-list that refuses anything else: Compose only with `-p <project>`, the project folder and its three environment files, and a fixed shape per subcommand; `run` of the tools only for `migration:level`, `backup:now --kind pre-update`, `backup:restore <pre-update backup> --production --confirm lifeos --json` and `database:drop-replaced lifeos_before_<stamp>`; `pull`, `create`, `cp` and `rm` only for `<registry>/lifeos-updater:<version>` and its definition container; never `down`, `rm` of a service, `exec` or `prune`), `images` (a service image is a LifeOS image of the version from the registry, or pinned by digest), `stack-manifest`, `update-plan` (refusals: busy, already installed, no updater below 0.2.0, under 3 GB free, no backup; going back restores the newest `pre-update` backup taken when LifeOS left that version when the migration level changed since), `operation-record` (the steps of an operation and its states), `health-verdict` (migrations ended, `api` and `proxy` healthy, the API answering the version; a service seen stopping three polls in a row fails at once; 10 minutes at most; a refused download is told apart), `leftovers` (the containers as they were when a start began: while the start runs, a service is judged only once it was started again, that is once its container was replaced or changed its state or exit code, so that a `migrate` that failed or an `api` that kept stopping in the attempt before cannot end a start or a rollback; the container identity stays inside the updater and is not part of its protocol) |
| Application | `UpdaterService` (one operation at a time, the plan, install, recovery at start, handover, the command line) and `OperationRun` (download, back up, stop and restore when going back over a migration, install the definition, start and watch, drop the database kept aside, update the updater; on failure the logs, then back to the previous definition, a restore of the backup of this operation when the migration level moved, start and watch again). Ports: `Stack`, `OperationStore`, `BackupShelf`, `Disk`, `ApiHealth` |
| Infrastructure | `DockerCli` (runs the allowed commands only, with an environment of `PATH`, `DOCKER_CONFIG`, `DOCKER_HOST`, `TZ` and `HOME` so that no variable of the updater changes the stack), `DockerStack` (the slots `stack/current`, `stack/previous`, `stack/incoming` of the LifeOS folder, the definition read from the image with `docker cp`, `compose ps` and `compose config` read as JSON), `FileOperationStore` (`updater/operation.json`, `history/`, `logs/`, `handover.json`; 100 operations kept), `FolderBackupShelf`, `StatfsDisk`, `HttpApiHealth` |
| Interface | `configuration` (`LIFEOS_DATA_DIR`, `LIFEOS_PROJECT`, `LIFEOS_REGISTRY`, `UPDATER_PORT`, `UPDATER_SECRET_FILE`, `UPDATER_VERSION`), `server` (`GET /health` from inside its container only; every other request must come from the address of `api` and carry `Authorization: Bearer <secret>`, compared in constant time; `GET /state`, `GET /plan?version=`, `POST /operations`, `GET /operations`, `GET /operations/:id`; bodies of 4 kB at most, checked by the contracts) |

The service runs as the owner of the share with the group of the Docker socket, a read-only file system, no capability and `no-new-privileges`, and publishes no port. It mounts the LifeOS folder read-only at its own path, `stack/` and `updater/` read-write at their paths, and the registry login of the account read-only, so that Compose run inside it resolves the same paths as on the Pi and pulls with the same credentials. It updates itself last: a one-off container of the new image runs `handover`, which recreates the service and waits for it to be healthy, and starts the previous image again if it is not. An operation is saved after every step; after a restart the updater finishes it or rolls it back.

### The API
| Layer | Content |
|---|---|
| Domain | `domain/updates`: `semantic-version` (as in the contracts, which the domain may not import; a test keeps both equal), `releases` (a version from a tag, the list with what can be installed, the newest full release above a version), `update-schedule` (the offer: none during an operation, after "Later" until the next local day, nor for a skipped version; the night run half an hour after `BACKUP_TIME`; a version that failed is never tried again by itself; days until an expiry) and `system-checks` (the state of each check of System status, and the operation shown once). `domain/backups` gains the kind `pre-update`, 10 kept, and the kind `pre-reset`, 5 kept (ADR-0034) |
| Application | `application/updates`: `ReleasesWatch` (reads the releases with the stored token; at most once a minute on request; keeps the last list when GitHub cannot be reached), `ManageUpdates` (overview, check, plan, install, settings, Later, Skip, notice seen, the night run) and `GetSystemStatus`. Ports `UpdaterClient`, `ReleasesSource`, `ReleasesTokenStore`, `UpdatePreferencesStore`, `PasswordCheck` (`FilesLock.confirmPassword`, with the waiting times of Files), `DiskProbe`. Errors `UpdatesError` |
| Infrastructure | `infrastructure/updates`: `GithubReleasesSource` (`/repos/<repository>/releases`, the expiry header of the token, drafts and tags that are not versions left out), `HttpUpdaterClient` (the secret read from its file at each call), `FileReleasesTokenStore` and `FileUpdatePreferencesStore` (files of mode 0600 in `UPDATES_PATH`, outside the database and the backups), `StatfsDiskProbe` |
| Interface | `interface/updates`: `UpdatesController`, `SystemStatusController`, `UpdatesSchedulers` (releases at start and every six hours; the night run). `updates-configuration`: `UPDATER_URL`, `UPDATER_SECRET_FILE`, `UPDATES_PATH`, `LIFEOS_RELEASES_REPOSITORY` (set in the image by the release workflow), `LIFEOS_RELEASES_API_URL`, `BACKUP_TIME` |

| Route | Purpose |
|---|---|
| `GET /api/updates`, `POST /api/updates/check` | The installed version, the releases with their notes and what can be installed, why releases cannot be read, the offer, the settings, whether a token is set and when it expires (never the token), the operation in progress, the last one and the one to show once |
| `GET /api/updates/plan/:version` | What installing a version involves: the backup it restores, or why it is refused |
| `POST /api/updates/install` | Install a version, with the Files password and the backup accepted |
| `GET /api/updates/operation`, `/history`, `/history/:id` | The progress, the history, one operation with its log |
| `PUT /api/updates/preferences`, `/registry-token-expiry`, `PUT`, `DELETE /api/updates/releases-token` | The settings, each with the Files password |
| `POST /api/updates/remind-later`, `/skip`, `/notice-seen` | The answers of the dialogs, without a password |
| `GET /api/system-status` | Every check of System status with its state |

### Tools and contracts
The tools image gains `migration:level`, `database:drop-replaced <name>`, `backup:now --kind pre-update --from --to --json` and `backup:restore --confirm <database> --json`; the confirmation must name the database the restore replaces. Contracts: `packages/contracts/src/updates/{semantic-version,operations,updater-protocol,updates,system-status}.ts`; the error codes `password_not_set`, `update_in_progress`, `updater_unavailable`, `update_refused`, `releases_unavailable`.

### The web app
| Layer | Content |
|---|---|
| Style | `color.status` (ok, warning, problem, unknown: text and surface, in every theme), the sizes `releaseNotes` and `versionColumn`, `format/updates` |
| UI | `Dialog` (modal, or inline for the style guide), `SectionTabs`, `StepList`, `StatusList` with `StatusMark`; all on the style guide page "Updates and status" |
| Data | `endpoints/updates-endpoints`, `queries/updates-queries` (`useUpdates`, `useUpdateActions`, `useOperationHistory`, `useOperationDetail`, `useSystemStatus`, and `useOperationPolling`, kept outside the query cache so that the restart of the API does not show the page "server unreachable") |
| Features | `features/updates`: `UpdatesProvider` (mounted in `AppLayout`: the progress of a running operation on every device, the notice of an automatic update or of a rollback once, the offer once per session after the reward chest, never during an operation), `UpdateDialog`, `NoticeDialog`, `OperationProgress`, `InstallDialog` (the plan and the warning of a restore), `OperationDetailDialog`, `VersionsPage`, `SystemStatusPage`; the models `release-notes` (Markdown of the changelog to blocks, links only to `https://github.com`), `updates-view`, `system-status-view`. `features/settings/SettingsTabs` |
| App | `/settings`, `/settings/versions` (`?operation=` opens one operation) and `/settings/status` in `SettingsRoute`; `AppLayout` holds back the page "server unreachable" while an operation is watched |

## Instants and the database session
Every instant is a `timestamptz` column holding the true moment; calendar days are `date` columns and local wall times of Garmin are `timestamp` columns, and neither depends on a time zone. The Prisma adapter sends an instant as UTC wall-clock text without an offset and reads it back by replacing the offset PostgreSQL prints, so both directions are only right in a session whose time zone is UTC. Every session of LifeOS therefore asks for UTC itself, whatever the server or the database is set to.

| Session | How it asks for UTC |
|---|---|
| The API, the demo seeding, the integration tests | `infrastructure/database/utc-session`: `withUtcSession` adds `options=-c TimeZone=UTC` to the database address, in `create-prisma-client` |
| Prisma migrate (`db:migrate`, the `migrate` service, the test set-up) | The same address, in `prisma.config.ts` |
| The scripts that connect with `pg` (`files:reset-password`, `db:reset`, the creation of a test database, the instants step) | `withUtcSession` |
| `psql` and `pg_dump` of the operations (backups, restores, imports, exports, the migration level) | `PGTZ=UTC`, in `scripts/operations/postgres-client` |

Times are shown as before: the API and the browser turn instants into Europe/Brussels days and times themselves.

Up to version 0.2.1 the sessions ran in the time zone of the server, Europe/Brussels in the production stack: an instant was stored one hour early in winter time and two in summer time, and read back as sent. Version 0.2.2 corrects them once. `scripts/operations/instant-correction` runs in the `migrate` service after the migrations, at every start, before the API:

| Step | Rule |
|---|---|
| Already decided | The table `instant_correction` holds one row at most (when, `corrected` or `not_needed`, the zone found, the counts per column, the default zone given to the database, the sessions ended). A row means nothing to do. The row travels with every backup. |
| Created by this version | A database that held no table before the migrations is recorded as `not_needed`. |
| The decision | One session opened without asking for a time zone, as the earlier versions did, tells the zone they ran in. UTC (`UTC`, `Etc/UTC`, `GMT` and their synonyms): `not_needed`, nothing changes. `Europe/Brussels`: the correction. Anything else stops. |
| The inventory | `scripts/operations/instant-columns` gives a rule to each of the 73 `timestamptz` columns: 66 corrected as read, 3 rebuilt from the Garmin payload, 4 untouched (`_prisma_migrations`, `instant_correction`). A column of the database without a rule, or a rule without its column, stops. |
| As read | `(value AT TIME ZONE 'Europe/Brussels') AT TIME ZONE 'UTC'`: the value becomes what the earlier versions read. A value written through a Brussels session becomes exact; a value that was exact in the database (imported from a UTC database, or written by the database clock) keeps the one or two hours it was read late. |
| Garmin payload | `garmin_sleep.start_utc`, `garmin_sleep.end_utc` and `garmin_activity.start_utc` are set to what the payload of the row says, with the mapping of the sync (`sleepStartUtc`, `sleepEndUtc`, `activityStartUtc`), whatever wrote the row. A difference other than 0, 1 or 2 hours later stops; a row without the field is corrected as read. |
| Cross-check | `fresh_start.backup_created_at` must equal the second written in `backup_name` once corrected, and before any change on a UTC database, where the Garmin instants must equal their payload too. |
| One transaction | The record row first, so that a second run fails on its key; the corrected tables locked against writers; the changes; `ALTER DATABASE … SET timezone TO 'UTC'` for this database only; the other sessions of this database ended before the commit and once more after it, so that a version still running reconnects in UTC. |

A doubt (`InstantsDoubt`) rolls the transaction back, and `migrate` prints the reason and ends normally, leaving no row. The API then refuses to start: in the production image (`NODE_ENV=production`), `interface/instants/instants-guard` runs before anything else in `main.ts` and stops the process when it read that `instant_correction` holds no decision (`application/instants/settled-instants`, `infrastructure/database/prisma-instants-settlement-probe`). When the database cannot be reached, the API starts and reports the database as down, as before. During an update the updater sees `api` keep stopping, goes back to the version before and restores its backup. The doubt is signalled through the health of `api` and not through the exit code of `migrate`, because the updater of 0.2.1, which performs the update to 0.2.2, fails its own rollback after a `migrate` that ended with an error (Report 0035, Finding 1; the updater of 0.2.2 no longer does). A backup taken before the correction has no row: once restored, it is corrected at the start that follows, and `backup:restore` says so.

## Fresh start and tracking start date
ADR-0034. A fresh start deletes the chosen categories of manual statistics, restarts the milestones, sets the tracking start date to the day it runs and completes the missing weight days. What it keeps, what it deletes and how it is undone are in `docs/operations/raspberry-pi.md`, "Fresh start".

| Layer | Content |
|---|---|
| Database | `tracking_start` (one row: the start date and the moment of the reset, both empty until the first reset), `fresh_start` (one row per reset: its time, start date, categories, the name and time of its backup, today's weight, the number of estimated days) and the column `day_log.weight_estimated`, which a check constraint only allows beside a weight. `infrastructure/database/fresh-start-tables` gives every table its fate (kept, emptied by a category, restarted, mixed, written); an integration test fails when a table of the database has none. |
| Domain | `domain/fresh-start`: `reset-categories` (the six categories and the date each was last reset; `plans` empties `plan_occurrence` and keeps `plan`), `counted-history` (the cut of every counted source at the start date: days, Garmin records, workouts, viewings, senses first met since then, books as pages read since then; an empty start date changes nothing), `undo-window` (7 days, and whether the backup the updater would restore is the one of the reset), `score-build-up` (the day reached among the 30 of the score window) and `fresh-start-record` (`milestonesStartAfter`: milestones restarted by a fresh start count from the day after it, so that nothing the day already holds is granted; milestones that were kept count from the start date). `domain/weight/weight-completion` gives every day between the last real weight and today a weight on the straight path between them, with the noise of the demo generator (`weight-fluctuation`, `numbers/seeded-random`, seeded by `numbers/fnv1a` of the two weights and dates), tapered to nothing at both ends. `domain/day/day-log`: a day that only holds an estimated weight is stored (`holdsAnything`) but is not a logged day (`isLogged`). `domain/goals/weekly-progress` measures the weight change of a week between real weigh-ins only, and the journey of the weight plan ends at the last real weigh-in (`findLastRealWeight`). `domain/day/alcohol-free-stretch`: the stretch counts from the moment of the reset while no drink was recorded since. `domain/backups` gains the kind `pre-reset`, 5 kept. |
| Application | `application/fresh-start`: `ResetStatistics` (the Files password, the gate, the milestones engine held, the backup by the updater, then the reset of the repository), `UndoReset` (the password, the 7 days, the backup the updater chose against the one of the reset, then the restore by the updater), `GetFreshStart` (the overview and the last reset with its undo), `MaintenanceGate` (one reset or undo at a time; an install is refused meanwhile), the ports `FreshStartRepository` and `TrackingStartReader`. `GetScore`, `ListScoreHistory`, `GetStreak`, `GetRecords` and `GetAlcoholFreeStretch` read the tracking start and count from it (`GetRecords`: the logging streak and the lowest weight; the Garmin records, the steps, the running weeks and the gym sessions keep the whole history), `RunMilestones` and `GetMilestones` from its `milestonesFrom`; `ListScoreHistory` leaves out the weeks that ended before it. Mission eligibility keeps reading the whole kept history. `MilestonesRunner.exclusively` waits for the run in progress and holds the next one. `UpdaterClient` gains `takePreResetBackup`, `resetUndoPlan` and `undoReset`. |
| Infrastructure | `prisma-fresh-start-repository`: the reset is one transaction (the deletions of the chosen categories, today's weight, the estimated days where no real weight stands, the days left empty, the start date, the log row). `prisma-day-log-repository`: a save or a clear only forgets the people that this day stopped naming. `http-updater-client` calls the three routes of the updater and says so when the updater is older than LifeOS. |
| Interface | `interface/fresh-start`: `GET /api/fresh-start`, `POST /api/fresh-start/reset`, `POST /api/fresh-start/undo`. System status gains the check `freshStart`. The refusals are `updater_unavailable`, `update_in_progress`, `wrong_password`, `password_not_set` and the new `reset_refused`. |
| Updater | `domain/docker-commands`: the allow-list accepts `backup:now --kind pre-reset --json` and the restore of a backup whose name ends with `-pre-update` or `-pre-reset`, into `lifeos` only. `domain/reset-undo-plan` chooses the newest `pre-reset` backup and refuses when busy, when there is none, when it is older than 7 days or when it comes from a newer migration level. `UpdaterService.takePreResetBackup`, `resetUndoPlan`, `undoReset`; `OperationRun.executeRestore` (stop, restore, start, check, drop the database kept aside; LifeOS is started again unchanged when the restore fails). Routes `POST /pre-reset-backups`, `GET` and `POST /reset-undo`, whose body must be empty. An operation has the direction `restore`. |
| Contracts | `packages/contracts/src/fresh-start/fresh-start.ts`; `weightEstimated` on a day, `estimated` on a logged weight, `countedFrom` on the alcohol-free stretch, the backup kind `pre-reset`, the operation direction `restore`, `updates/updater-protocol` (`noParametersSchema`, `preResetBackupSchema`, `resetUndoPlanSchema`). |
| Web | `ui/DangerZone`, `ui/OptionList`; `LineChart` draws `softDates` as lighter points with `softNote` in the tooltip and `markers` as labelled vertical lines; `HeroCard` takes a `note`; `TextField` has the width `date`; `StatusList` sizes its badge column to its widest badge. `data`: `useFreshStart`, `useFreshStartActions`, `periodsSince` and `daysSince`. `features/settings`: `FreshStartSection` (the form, the last reset with its undo), `FreshStartDialogs`, `fresh-start-view`. The Body chart marks the estimated weights and the fresh start; the Drinks and Gym charts start at the date their category was last reset; Today shows the build-up line and "since your fresh start" under the timer; the entry panel says "Estimated", and the day list of Today still asks for the weight of a day that only has an estimated one. The undo is followed by the progress view of the updates. |

| Route | Purpose |
|---|---|
| `GET /api/fresh-start` | Whether a fresh start is possible, the tracking start date, the date each category was last reset, the last real weight and the days to estimate, the last reset with its undo, the day reached of the score build-up |
| `POST /api/fresh-start/reset` | Reset the chosen categories, with today's weight, the word `RESET` and the Files password; answers the new state |
| `POST /api/fresh-start/undo` | Undo the last reset within 7 days, with the Files password; answers the operation of the updater |

## Files
ADR-0031. Files browses and manages one folder of the server, the network drive of the home, behind a password of its own. How to set it up is in `docs/features.md`, "Files". The page is laid out as a file explorer (`docs/design/visual-reference.md`, "Files explorer").

| Layer | Content |
|---|---|
| Database | `files_lock` (one row: the salted scrypt hash of the Files password, or none), `files_session` (the SHA-256 of a session token, when it was opened and when it ends), `files_lock_failure` (per client address: wrong passwords in a row and the end of the waiting time) and `files_quick_access` (the folders pinned to Quick access: a path relative to the drive, a position; one row per exact path, by a unique index on `md5(path)` since Task 0032; whether two paths that differ by their case are the same folder is decided by Quick access with the drive). The pinned paths are the only thing about the drive that is stored. |
| Domain | `apps/api/src/domain/files`, plain TypeScript. `relative-path` and `entry-name` are the path rules: a path from the browser is a list of names joined by `/`, each name checked (no `.` or `..`, no `\`, `:`, `<`, `>`, `"`, `\|`, `?`, `*`, no control character, no trailing dot or space, no name reserved by Windows, 255 characters at most, never the trash folder as first name), then joined to the root and checked again to stay under it (`locate`, `staysInside`, written against a path flavour so that the tests run them with the Windows and the POSIX rules). `hidden-names`, `file-kind` (kind, media type, which pictures get a thumbnail, what may be shown inline), `conflict-name` (`report (2).pdf`), `byte-range`, `name-search` (without case or accents), `trash-record` (the record and the identifier of a deleted item), `lock` and `password-policy` (the waiting times, the life of a session, the password rules), `client-device` (the address of a device and whether it is the server itself) and `quick-access` (50 pins at most, one pin per folder, a complete order, and the pins after a folder moved: a pin follows its folder or a parent, and is dropped when it arrives where another pin already points; paths are compared with the name case of the drive, `NameCase` of `relative-path`) and `name-case` (how a probe of the drive tells whether it ignores the case of names). |
| Application | `apps/api/src/application/files`. `BrowseFiles` (list, the folder names of a folder for the tree, search with its time limit and its cap, text, content), `ChangeFiles` (new folder, upload through a part file, rename, move, copy; it tells an `EntryMoveObserver` every rename and move), `ManageTrash` (delete to the trash, list, restore, delete for good, empty), `GetThumbnail`, `FilesLock` (status, unlock, change of password, lock) and `ManageQuickAccess` (list, pin a folder that exists, unpin, reorder, and follow a move as the `EntryMoveObserver`). The ports are `FileStore`, `Thumbnailer`, `ThumbnailCache`, `PasswordHasher`, `SessionTokens`, `RandomIds`, `Pause`, `FilesLockRepository` and `QuickAccessRepository`; `FilesError` names the refusals. |
| Infrastructure | `apps/api/src/infrastructure/files`: `node-file-store` (the only code that touches the drive, through `node:fs`; it resolves the real path of every target and of the root, so a link or a junction that points outside is refused and not listed; every call is raced against 5 s, and after a failure `drive-reachability` answers "unreachable" at once for 10 s; the final step of an upload whose body was streamed (`placeUpload`: the rename into place and the reading of the placed file) has 10 minutes instead (`FINISHING_LIMIT_MS`), and a final step slower than 5 s is logged with the name of the file and its duration; the name reserved for a rename is removed only when the drive refused the rename, never after a time limit, since the rename may still complete; `nameCase` probes once whether the drive ignores the case of names, from a name of the root, otherwise of the folder above, otherwise the platform), `unconfigured-file-store`, `sharp-thumbnailer` (WebP, 320 px, two at a time), `folder-thumbnail-cache` (outside the drive, keyed by path, size and modification time, oldest removed above the size limit), `scrypt-password-hasher`, `random-session-tokens`. `infrastructure/database/prisma-files-lock-repository` and `prisma-quick-access-repository`. |
| Interface | `apps/api/src/interface/files`: `FilesLockController` under `/api/files-lock`, `FilesController`, `FilesTrashController` and `FilesQuickAccessController` under `/api/files`, the three behind `FilesSessionGuard`; `session-cookie`, `request-device`, `content-headers`. `FilesLockController` logs every unlock ("Files unlocked from <address>") and every refused password ("Files refused a password from <address>: <refusal>") with the address of the device, never the password. The module hands `ChangeFiles` an observer that logs a failure to follow the pins and never fails the rename or the move. `FILES_ROOT`, `FILES_CACHE_PATH` and `FILES_CACHE_MAX_MB` are read by `interface/configuration/files-configuration`. `npm run files:reset-password` is `apps/api/scripts/reset-files-password.ts`. A change request on these routes does not ask for a milestones run. |
| Contracts | `packages/contracts/src/files/files.ts`; eight codes added to `common/error.ts`: `files_locked`, `wrong_password`, `too_many_attempts`, `local_only`, `files_not_set_up`, `files_unreachable`, `too_large`, `no_space`. |
| Web, style | `format/files` (sizes in binary units, the free space, dates, counts); the sizes `fileTile`, `fileThumbnail`, `uploadPanel` and the explorer sizes of the scale: `fileNavigation` and `filePreview` with their `Min` and `Max`, the five `fileColumn…` widths with `fileColumnMin`, `fileMenu`. |
| Web, ui | `Breadcrumb` (two sizes), `BottomSheet`, `FullScreenViewer`, `PasswordField`, and `overlay/use-modal-focus`, the focus trap of the two overlays. For the explorer: `Checkbox` (reports Shift), `ContextMenu` (a menu at a point, kept inside the window, with checked and disabled entries), `Toolbar` (`ToolbarButton`, `ToolbarMenu`, `ToolbarSeparator`, `ToolbarSpacer`), `TreeView` with `tree-rows` (the visible rows and the keyboard steps, without React), `PaneSplitter` (pointer and arrow keys, between two bounds), `PathBar` (the trail, or an editable path with its refusal) and `StatusBar`. All eleven are on the style guide page "Files". |
| Web, data | `endpoints/files-endpoints`, `queries/files-queries` (`useFilesLock`, `useFilesLockActions`, `useFileEntries`, `useFileSearch`, `useFileText`, `useFilesTrash`, `useFileActions`, `useSubfolderLists` for the folders of the tree, `useQuickAccess`, `useQuickAccessActions`, `useFolderProbe` for a typed path), and `http/upload-request`, the upload with its progress, on `XMLHttpRequest`. A request refused as locked reloads the lock status. |
| Web, features | `features/files`: `FilesPage` chooses the state (not set up, no password, locked, open); `FilesLockScreen`; `FilesBrowser` chooses between `DesktopExplorer` and `PhoneExplorer`, which both read one object from `use-explorer`: the state of the page and its commands, built on `use-page-moves` (history and open tree folders), `use-name-editing`, `use-transfer`, `use-pins`, `use-uploads` and `use-view-preferences`; `explorer-menu-actions` turns a right click into a menu and its choices into commands. `DesktopExplorer` lays out the sheet: `AddressBar` with `SearchBox`, `ExplorerToolbar`, `NavigationPane` (Quick access, the tree, Trash), `ExplorerEntries` (`FileTable` for Details, `FileGrid` for Large icons, both on `entries-view`, with `InlineNameField`; `TrashView`; `FilesProblem`), `PreviewPane`, the status bar, and `ExplorerOverlays` (the menu, `FileViewer`, `UploadPanel`, `DestinationPanel`). `PhoneExplorer` lays out `PhoneHeader` (the breadcrumb, the search, the Quick access chips), `PhoneList`, `ItemSheet`, `PhoneMoreSheet` and `NameForm`. The models have no React: `files-location` (path, view, search text and scope, preview), `selection`, `entries-interaction` (keyboard, pointer, check boxes, dragged items), `entry-order`, `clipboard` (cut or copied paths, what may be pasted where), `page-history` (Back and Forward), `path-entry` (a typed path and why it is refused), `folder-tree`, `entry-menus` (the entries of every menu), `item-actions`, `available-actions`, `status-summary`, `upload-queue`, `dropped-files`, `view-preferences` (Details or Large icons, the two panes, the column widths and "Show hidden", kept per browser under `lifeos.files.view`). `features/settings` gains the "Files" section and `FilesPasswordForm`. |
| Web, app | `FilesRoute` at `/files` and `/files/<folder>`; `?q=` is the search, `?scope=folder` limits it to the current folder and below, `?preview=` the open file (its name in a folder, its path among search results), `?view=trash` the trash. The sidebar has "Files" first in "Others". On a screen that is not narrow the shell lets the page fill the height (`bleed`), as for the calendar, and the explorer fills the whole content area without an outer margin, border or rounded corner; on a phone its list runs from one edge of the screen to the other. The development proxy forwards the address of the device (`xfwd`). |

| Route | Purpose |
|---|---|
| `GET /api/files-lock` | Whether the drive is set up, a password is set, this browser is unlocked, the first password may be set from this device, and the waiting time of this device |
| `PUT /api/files-lock/password` | Set the first password, from the server itself only, or change it with the current one; ends every session |
| `POST`, `DELETE /api/files-lock/session` | Unlock; lock now |
| `GET /api/files/entries`, `/search`, `/text`, `/thumbnail`, `/content` | A folder with the free space, a search by name, a text of 1 MB at most, a thumbnail, a file with range requests |
| `GET /api/files/folders` | The names and paths of the folders of a folder, read without the details of its files, for the tree; links are left out |
| `GET`, `POST /api/files/quick-access` | The pinned folders in their order; pin a folder (a folder pinned twice keeps one pin) |
| `PUT /api/files/quick-access/order`, `DELETE /api/files/quick-access/:id` | Reorder the pins; unpin. Each of the four answers the whole list |
| `PUT /api/files/content` | Upload one file, streamed to a part file then put in place |
| `POST /api/files/folders`, `/rename`, `/move`, `/copy` | Create a folder, rename, move and copy |
| `POST`, `GET /api/files/trash`, `POST /api/files/trash/restore` | Delete to the trash, list it, restore |
| `DELETE /api/files/trash/:id`, `DELETE /api/files/trash` | Delete one item for good; empty the trash |

The session rule: a correct password opens a session; its token is 32 random bytes sent once in the cookie `lifeos_files_session` (`HttpOnly`, `SameSite=Strict`, no expiry, so the browser drops it when it closes) and only its SHA-256 is stored, for 7 days at most. Every route under `/api/files` checks it and answers 401 `files_locked` without it; the four routes of `/api/files-lock` are the only ones open. The rest of LifeOS has no login.

Files never replaces anything: an upload, a copy, a move or a restore whose name is taken keeps both, a rename or a new folder is refused. The trash is the folder `.lifeos-trash` of the drive: `items/<id>/content/<name>` beside `items/<id>/record.json`, and `uploads/` for the part files.

The explorer in the browser:

| Rule | Where |
|---|---|
| One click opens a folder or a file; a check box, Ctrl+click or Shift+click selects. Arrows move the focus only, Space ticks the focused item, Shift+arrows extend, Enter opens, Delete and F2 act on what is ticked, or on the focused item when nothing is | `entries-interaction`, `selection`, `entries-view` |
| The clipboard belongs to the page, not to the operating system: cut or copy holds paths, paste moves or copies them into the current folder, a folder of the main view, a tree folder or a pin. A move empties it, a copy keeps it, Escape clears it. A folder is never pasted into itself. Ctrl+V pastes into the folder focused in the tree too | `clipboard`, `use-explorer`, `entries-interaction` (`treeCommandOfKey`), `ui/TreeView` (`onRowKeyDown`) |
| A name typed in place is saved by Enter or by a click elsewhere, as Windows does; Escape, an unchanged or empty name, or the name just refused gives up. A refusal keeps the field, with its reason and the focus; when the click elsewhere opened another folder, the reason is the notice of the page. Losing the focus of the whole window keeps the field | `InlineNameField`, `name-leaving`, `use-name-editing` |
| The "Type" column and its sort say what Windows says, from the extension: "JPG image", "PDF document", "Text document", "MP4 video", "Folder", "ZIP archive", otherwise "<EXT> file" or "File". The preview pane and the viewer keep the kind of Task 0030 | `type-labels` |
| Back and Forward walk a history kept by the page (folders, search results, the trash). The page records its own moves; a change of address it did not make, such as the browser's Back button, is matched to the place before or after | `page-history` |
| The tree loads the folder names of a folder when it is expanded; a folder keeps its arrow until it is known to hold no folder; the folders that lead to the current one open by themselves | `folder-tree`, `useSubfolderLists` |
| The search covers the whole drive unless `?scope=folder`; a file result previews without leaving the results; "Open folder" shows an item in its folder, ticked and focused | `files-location`, `use-explorer` |
| A pin follows its folder when it, or a parent, is renamed or moved through LifeOS. A change made outside LifeOS is not followed, and a pinned folder sent to the trash keeps its pin: the page says the folder is gone when it is opened, and offers "Unpin" | `quick-access`, `ManageQuickAccess`, `FilesProblem` |

## Drink instants and the alcohol-free stretch
ADR-0019 and ADR-0026. Each layer keeps its usual role:

| Layer | Content |
|---|---|
| Database | Table `drink_time` holds the recorded instants of alcoholic drinks, beside the servings of ADR-0009, whose quantities are unchanged. A log day covers 05:00 to 05:00 in Europe/Brussels. |
| Domain | `apps/api/src/domain/day` validates recorded instants, computes the fallback instant of a drink without one, and derives the current and the longest alcohol-free stretch. Fallbacks and stretches are computed, never stored. |
| Application and interface | `GET /api/alcohol-free-stretch` returns the start of the current stretch, the log day of the last drink (`lastDrinkDay`) and the longest stretch, or a no-data state. The day endpoints carry the recorded instants as `drinkTimes`. |
| Contracts | `packages/contracts` describes both. |
| Web | The browser counts the elapsed time from the start it received; the server never streams. The entry panel shows and edits one last drink time per log day beside the "Alcohol" heading: the latest instant among all types, moved in the type that holds it (`features/daily-entry/drink-times`). "Edit last drink", under the timer on Today and on Drinks, opens the panel on `lastDrinkDay` with that field in edit mode; from Drinks the request travels as navigation state (`app/last-drink-edit`). |

## Starts before 05:00
ADR-0026. An outing or a workout whose start is before 05:00 on a log day falls on the next calendar date. The rule is one domain module, `apps/api/src/domain/calendar/log-day-time`, and nothing is stored differently: the log day, the score, the people seen and the sessions of a week do not change.

| Use | Where |
|---|---|
| Calendar items of outings and workouts | `domain/calendars/outing-occurrences`, `domain/calendars/workout-occurrences` |
| Latest outing end of a day, the fallback instant of a drink without a time | `domain/day/outing` (`latestOutingEndMinute`) |
| Order of the workouts of a day and the last workout of a routine | `domain/gym/workout`; the repository orders with it |

The web application applies the same rule where it compares times of a day, with `minuteOfLogDay` in `data/calendar/log-day`.

## Outings and people
ADR-0024. An outing replaces the evening of ADR-0009.

| Layer | Content |
|---|---|
| Database | `outing` (log day, position, description, start minute, end minute; an end above 1439 is on the next calendar day), `person` (name, normalised name, unique) and `outing_person`. Check constraints keep a description that is not blank, an end only with a start, an end after its start and at most 24 hours later. Removing a day removes its outings. |
| Domain | `apps/api/src/domain/day/outing` validates an outing and the outings of a day, places an end earlier than the start on the next day, and gives the latest end of a day, which is the fallback instant of a drink without a time (ADR-0019). `apps/api/src/domain/people` normalises names (case, accents, spaces), orders people and counts the outings of each person over thirty days. `apps/api/src/domain/calendars/outing-occurrences` turns each outing into a calendar item on its time range, or an all-day item without times. |
| Application and interface | The day routes carry `outings`. `GET /api/people` lists the known names; `GET /api/people/seen` counts outings per person over the thirty days ending on a day. A person named on no outing any more is deleted when a day is saved or cleared. The calendar source is `outings`, named "Outings". |
| Contracts | `packages/contracts/src/day/outing.ts` and `people/people.ts`. |
| Web | `features/daily-entry/OutingsSection` is the "Outings" card of the entry panel, saved with the day; `ui/NamesField` is the comma-separated people field with suggestions. It reports a name as complete at a comma, at Enter or Tab, when it loses focus or when a suggestion is accepted, and only complete names are sent (`outing-draft`). Today shows the outings of the day as a line of its day list and the Social page lists the people seen and the outings. |

## Gym
ADR-0025. Gym is the eighth area.

| Layer | Content |
|---|---|
| Database | `gym_exercise` (name, normalised name, unique; measure `reps`, `reps_per_side` or `seconds`; load `bodyweight` or `weighted`; a built-in key and a figure for the six built-in rows, which the migration inserts), `gym_routine` (name, position, rest in seconds), `gym_routine_exercise` (planned sets, repetitions or seconds, weight; an exercise once per routine), `gym_workout` (log day, optional routine, start minute, duration in seconds, notes) and `gym_set` (position, exercise, repetitions or seconds, weight). Check constraints keep the ranges and exactly one of repetitions and seconds per set. An exercise in use cannot be deleted; removing a routine keeps its workouts; removing a workout removes its sets. `goals.weekly_gym_sessions` and `calendar.includes_workouts` are new columns. |
| Domain | `apps/api/src/domain/gym`: the built-in catalogue and the rules of a custom exercise (`exercise`), what a set may hold for a measure and a load, and its repetitions, hold and load lifted, a set per side counting both sides (`set-amounts`), routines and their order (`routine`), workouts, their order and the last one of a routine (`workout`), totals (`workout-totals`), the gym session, a day with at least three sets, and the sessions of a week (`gym-session`), the best set and the weekly volume of an exercise (`exercise-progress`), and the sets offered when a routine is started again, taken from its last workout and otherwise from its plan (`routine-session`). `apps/api/src/domain/calendars/workout-occurrences` turns a workout into a calendar item. Nothing derived is stored. |
| Application | `apps/api/src/application/gym`: the interface `GymRepository` and the use cases `ManageExercises`, `ManageRoutines`, `ManageWorkouts`, `GetGymDay` and `GetGymOverview`. |
| Infrastructure | `apps/api/src/infrastructure/database/prisma-gym-repository`. |
| Interface | `apps/api/src/interface/gym`: the library controller (exercises and routines) and the workouts controller (days, overview, workouts). |
| Contracts | `packages/contracts/src/gym/gym.ts`. |
| Web | `ui/GymFigure` draws the six exercise figures and the neutral one. Their markup and the stylesheet `style/figures/gym-figures.css` are generated by `apps/web/scripts/gym-figures` (`npm run figures -w @lifeos/web`) and a test fails when they drift from the generator; the keyframes sit under `prefers-reduced-motion: no-preference`, so a figure otherwise rests on its hardest position. `features/gym` holds the Gym page, the workout panel, the routine panel and the "Gym" card of the entry panel. The workout panel saves by itself from the first edit; a routine that is only chosen is saved at "Done" and not at all when the panel is closed. `features/gym/guided` is the guided mode: a state machine without React (`guided-session`), a rest timer computed from its end instant, and the screen wake lock. Its route, `/areas/gym/guided/:routineId`, lives in `app/GymRoutes` outside the application layout. |

| Route | Purpose |
|---|---|
| `GET`, `POST /api/gym/exercises` | The exercises, built in first; add a custom exercise |
| `PUT`, `DELETE /api/gym/exercises/:id` | Rename a custom exercise or change its kind while it is unused; delete it while it is unused |
| `GET`, `POST /api/gym/routines` | The routines in order with the day of their last workout; add a routine |
| `PUT /api/gym/routines/order` | Reorder the routines |
| `GET /api/gym/routines/:id/session` | The sets to offer when the routine is logged or started |
| `PUT`, `DELETE /api/gym/routines/:id` | Replace or remove a routine |
| `GET /api/gym/days/:date` | The workouts of a log day with their totals |
| `GET /api/gym/overview?date=` | The sessions of the week against the target, the recent workouts, and per exercise the best set and twelve weeks of volume |
| `POST /api/gym/workouts`, `PUT`, `DELETE /api/gym/workouts/:id` | Log, replace or remove a workout |

## Today: the day list
The "Day" section of Today, after "This week", is one sheet of at most three groups, "To do today", "To watch" and "Done" (`docs/design/visual-reference.md`, "Day list"). It replaces the day tiles and the "Today's plans" section.

| Layer | Content |
|---|---|
| Style | The sizes `groupedListName` and `groupedListArea` of `tokens/scale`, the widths of the name and area columns, and `groupedListAligned`, the width of the sheet from which the columns are aligned (960 px). The group bars take `color.status` (warning, ok) and the hover surface; an area chip takes the tint and the edge colour of its area, `color.home` for a home plan and the neutral card colours otherwise. `theme-contrast` checks the primary and secondary text on the status surfaces and the home edge on the home tint. |
| UI | `ui/GroupedList` (`GroupedList`, the sheet; `ListGroup`, a tinted bar with an icon, a title and a count; `ListLine`, six cells: mark, name, area, value with a chip, context, actions; `ListNote`; `WatchMark`), `ui/AreaChip`, `ui/StatusChip` and `ui/MoreMenu` (a button that opens a `ContextMenu` under it, right edges aligned; arrow keys, Home, End, Escape, the focus given back to the button). `ListLine` also takes a progress track, drawn between the value and its chip. The sheet measures its own width: from 960 px every line sits on one grid of six columns shared by the whole sheet (`subgrid`), the first three at fixed widths; below, a line folds to two rows. The width of the window is not used, so a list in a narrow pane folds too. `Button` takes a `label`. |
| Features | `features/today/day-list` builds the groups from the day, the routines of the day with their periods, the gym week, the running week, the goals, the runs, the learning day, the gym day and the records, and leaves out an empty group. Its parts: `day-list-plans` (open plans, settled plans, the next plan, the run written on a running plan done that day), `day-list-goals` (the gym week, the running week below its goal, the periods of the frequency routines: a number of times, or an amount of pages, episodes, books or kilometres), `day-list-log` (what is asked every day, and what was logged), `day-list-model` (the line and its actions) and `day-log-texts` (the words of the drinks, outings, run, workouts, learning and scores of a day). `DayList` draws the lines and their actions: `OccurrenceActions` for a plan, "Log" or a pen that open a section of the entry panel, an arrow to an area page, "All routines". On a narrow viewport it asks `OccurrenceActions` for the layout `compact`: one or two actions stay as they are; with more, one stays visible (Undo, otherwise Done, otherwise the first) and the others, Start included, go under "More". A watched line carries the share of its goal that is reached, drawn with `ProgressTrack`. |
| App | `app/TodayRoute` navigates to the area page of a line and to the Routines page. |

| Group | Rule |
|---|---|
| To do today | The occurrences of the day that are planned or postponed, a missed one on a past day, and a period of a frequency routine that was missed; then the weight while none is logged or it is only estimated, the drinks while the day has no serving, mood and energy while both are empty; then, uncounted, the next routine. An outing, a workout and learning are never asked for. On another day the group is titled "To do" and has no next routine. |
| One line per routine | A time of a frequency shown on a day is folded into the line of its period when the period has one that day: no two lines with the same name. |
| To watch | On today only: the gym sessions of the week, the running kilometres of the week when a goal above 0 is set, and the current period of every active frequency routine (a number of times, or an amount), each from the first day of its period while it is open, ordered by the end of its period. A routine counted in times offers "Done" there, which settles its next time on today. A line gives what is missing with a thin progress track, then the progress and the end; "Ends today" on the last day and "Ends tomorrow" the day before, and on those two days the context leaves the date out. The running line never gives its total, which "This week" shows. |
| Done | The occurrences done that day and those declined that day, whatever their own date; the gym week and the periods that are settled; a period that reached its target only on the day it was reached (`reachedOn`), with its progress and the actions of the time that reached it, and on no other day of its period; then the drinks, the outings, the run, the workouts, the learning and the mood and energy that were logged. A reached running week has no line. A record set that day is a chip on its run. |

Nothing of the top sheet or of "This week" is repeated: the list holds no weight, sleep, steps, heart rate, streak, milestone, alcohol of the week or running total. Every value comes from routes that already existed; `GET /api/plans/day`, which carries the routines of the day and the periods that hold it, and `GET /api/gym/overview` are read by Today for this list. The end of a run is its start plus its duration.

## Evolution score
ADR-0016, ADR-0017, ADR-0023, ADR-0025 and ADR-0037. The rules live in `apps/api/src/domain/score` and nothing is stored.

| Pillar | Criteria |
|---|---|
| Health, 400 | Sleep and alcohol, 70 each; running, weight plan, gym and home upkeep, 65 each (ADR-0035) |
| Learning, 300 | English episodes, labelled "English watching" in the interface (120, viewings with English audio, and YouTube videos by their duration, 40 minutes of video for one episode), reading (120, pages derived as ADR-0021) and vocabulary (60, senses counted on the log day of their first sighting) |
| Social, 300 | Outings |

Gym, Learning and Social are weekly-capped (`weekly-capped`): over the thirty days ending on a date, each ISO week counts at most its weekly target, an edge week having its target prorated by its days in the window, and a criterion earns its maximum times the capped total over the total target. Gym counts sessions. Home upkeep (`home-upkeep-criterion`) reads the home occurrences settled in the window: 65 × (1 − (missed + half the declined) ÷ settled), and 0 with `tracked: false` while none is settled, so creating a plan never raises the score. The alcohol parts are 35, 21 and 14 points and the weight headlines 65, 52, 45.5, 32.5, 19.5 and 0. The five weekly targets are goals with the defaults 3 sessions, 5 episodes, 100 pages, 30 senses and 2 outings. A video adds its duration over 40 minutes to the English episodes of its log day (`EPISODE_EQUIVALENT_MINUTES` in `domain/learning/english-time`), before the weekly cap; the count of the criterion is rounded to a whole number in the answer. `GET /api/score` rounds each criterion, then adds, and gives each pillar its `change` against the score 30 days earlier; `GET /api/score/history` computes one total per ISO week with the current rules and targets, with the points of each pillar, which add up to the total.

## Routines
ADR-0035 and ADR-0038. What is done again and again, validated by the data where it exists. The interface says "routine"; the code, the tables and the API routes keep the name plan.

| Layer | Content |
|---|---|
| Database | `plan` (category `home`, `gym`, `running`, `reading`, `series` or `other`, name, an optional link to a gym routine, a series or a book, one rhythm in typed columns under check constraints, a distance for a run, `active_from`, `paused_on`, `archived_on`). The rhythm is `weekdays` (fixed days: `weekdays`, `every_weeks` from 1 to 12, an optional time window, an optional `ends_on`) or `frequency` (`goal_amount` per period: `goal_period` week with `every_weeks` from 1 to 4, or month; `goal_unit` times, pages, episodes, books or kilometres). `plan_occurrence` is unchanged since ADR-0035 (a plan and a due date, unique together; a row only for an occurrence that is settled or postponed); the unit `runs` only survives there, on the results of converted plans. The migration `routines` converts every plan of ADR-0035 (weekdays kept; every N days under 5 days: round(7 / N) times a week; 5 to 27 days: 1 time every round(N / 7) weeks; 28 days or more and monthly: 1 time a month; a goal of runs: as many times a week or a month; the other goals unchanged), counts the converted ones from the log day of the migration, deletes the postponed rows of converted plans only, and drops `calendar.includes_plans`. |
| Domain | `apps/api/src/domain/plans`. `plan-rhythm` (the two rhythms, the units of each category, at most 7 times per week of a period), `rhythm-dates` (fixed days every N weeks counted from the week of the first chosen weekday on or after `active_from`; periods of N ISO weeks from the week of `active_from`, or calendar months), `occurrence` (three kinds: a dated occurrence, one time of a period, whose goal is counted in `times`, and the result of a period counted in another unit), `plan-evidence` (what the data says: a gym session, a run of the distance, pages, episodes, books, kilometres), `plan-timeline` (the occurrences of a plan from `active_from`: stored rows first, then derived ones; a frequency in times has one occurrence per time, keyed by a free day of its period, its window being the period and its planned day the last day; sessions and runs validate the times in order, a time set as not done keeps its session, the first period is prorated), `occurrence-verdict`, `plan-settlement`, `occurrence-actions` (done on the day of a fixed occurrence or later, any day of the period for the first open time; decline; postpone a dated occurrence to the eve of the next fixed day at most, never past the last day; miss; reset), `plan-day` (what a day shows: dated occurrences and settled times, a done time on the day it was done, a declined one on the day it was declined, a missed one on the last day of its period), `plan-periods` (the periods of a timeline with target, amount, declined, missed, standing, the day the target was reached, that is the day of the last time done or the day of the result, and the occurrence to act on), `plan-streak`, `plan-statistics`, `plan-presets`, `home-upkeep`. `domain/calendars/plan-occurrences` turns an occurrence into a calendar item. |
| Application | `apps/api/src/application/plans`: `PlanTimelines` loads the plans, their rows and the evidence once; `SettlePlans` stores the verdicts and runs first in every milestones run; `ManagePlans` (a plan is settled before it changes, a new rhythm counts from today, and `preview` answers the next five dates of a draft, or its next five periods with their amounts, without saving anything), `ActOnOccurrence`, `GetPlanDay` (the occurrences of a day and the periods that contain it), `GetPlanStatistics`; the port `PlanRepository`. `ListOccurrences` always lists the routine occurrences, whatever the calendars are, and adds the periods that overlap the range. |
| Infrastructure and interface | `prisma-plan-repository`; `interface/plans` with the routes listed in `docs/features.md`, "Routines", `POST /api/plans/preview` among them, which asks for no milestones run. |
| Contracts | `packages/contracts/src/plans/plans.ts` (the rhythms, `onAnyDay` on an occurrence, `planPeriodSchema` with `reachedOn`, the preview); the calendar kind `plan` and `periods` in the occurrences answer, the criterion `homeUpkeep`, the coin kinds `plan-occurrence` and `plan-period`, the achievement category `plans` with three families, the reset category `plans`. |
| Web | `style/format/plans` writes a rhythm as a sentence ("Yoga, every Tuesday and Friday at 19:00", "Stretching, 3 times a week"). `features/plans`: `PlansPage` at `/routines` (the views Routines and Statistics, the archived list; `/plans` redirects), `PlanSheet`, `PlanPanel` (one form for both kinds: the sentence read back, the days or the count, the next dates from the preview route, the category, pause and delete), `plan-draft`, `OccurrenceActions`, `PlanStatistics`. `data`: `usePlans`, `usePlanDay`, `usePlanPreview`, `usePlanStatistics`, `usePlanActions`. |

Coins: 5 for a done occurrence or a done time, 15 for an amount reached in a week and 40 in a month, once per occurrence, never before the tracking start date. Achievements: `plan-occurrences-done`, `plan-occurrences-in-a-row` (a decline freezes, a miss breaks) and `plan-goals-reached`, optionally for one plan category. Home upkeep reads the settled occurrences of the category `home` only; the category `other` counts in no pillar.

## Calendar
ADR-0018, ADR-0020 and ADR-0038. The calendar looks ahead and back in two views, the month (the default) and the week, both as lists: there is no hour grid and no all-day zone.

| Layer | Content |
|---|---|
| API | `GET /api/calendar/occurrences?from=&to=` answers the events of the visible calendars, the automatic sources a visible calendar includes (Belgian holidays, runs, outings, workouts), every routine occurrence that has a day, and `periods`, the periods of the frequency routines over the range. Routines are not a source of a calendar. |
| Web, ui | `ui/calendar`: `MonthGrid` (a day lists its entries by name under its number, the weight beside the number, "+N" for what does not fit, measured from the height of a week; a rail per week for the periods, a monthly period in a week that straddles two months named by its month after the progress ("0/1 · Dec"); on a phone one mark per entry, hollow while a routine is planned and filled once done), `WeekList` (one column per day, a strip for the periods, named by month as in the rail; the days stack on a phone), `DayEntryLine` and `PeriodChip`, `day-capacity`. A day is one covering button over a real list, so every name is text. |
| Web, features | `features/calendar`: `calendar-view` (the views, the range, the former `day` and `workWeek` addresses shown as the week), `calendar-day-model` (the entries of a day in a fixed order: routines with their state, events and holidays, outings, workouts and runs, and inside each the entries with a time first; the weight when it was really logged; the periods over a week; the detail of a day), `routines-filter` (the "Routines" switch, kept in the browser under `lifeos.calendar.routines` and marked "Routines hidden" when off), `DayDetails` (everything of a day with Done, Decline and Postpone on a routine, the periods with their progress, "New event" and "New routine", which opens the routine form with that weekday), `CalendarPage` (the day opens in a side panel, or under the grid in the month of a phone), `EventPanel`, `CalendarPanel`. |
| Web, app | `CalendarRoute` at `/calendar` with `?view=`, `?date=` and `?day=`, the open day. |


## Chart insights
ADR-0027. Each chart of an area page shows one sentence in its header and one marker on the period the sentence is about.

| Layer | Content |
|---|---|
| Domain | `apps/api/src/domain/insights`. The thresholds are one module (`insight-thresholds`). A series holds the periods that have a value, so a missing period is skipped (`series`, `metric-series`). The four rules are `record-rule`, `streak-rule`, `week-rule` and `average-rule`; a value counts in a streak only outside the 5 % band of the average (`IN_LINE_SHARE`), the band of the average rule; `most-notable-fact` ranks their facts by priority, then by the larger number, the more recent period and the good fact. `chart-metrics` gives each chart its period, its polarity, how its value grows during a period and its words; `weight-series` turns the weight toward the target and judges its streak against the corridor of ADR-0011. `insight-wording` writes the sentence, at most 60 characters, with `insight-values` and `insight-when`; `area-charts` builds the sentences of a page. The series builders reuse the functions behind the charts (`runningWeeks`, `weeklyVolumes`, the day totals, `corridorAt`). |
| Application and interface | `GetAreaInsights` reads one year back (365 days, 52 weeks) whatever the chart shows. `GET /api/insights/:area?date=` answers for `body`, `sleep`, `activity`, `heart`, `drinks` and `gym` with one entry per chart: the sentence, its parts (the figure apart), its tone, its rule and its period (a day or an ISO week). Gym has one entry per exercise done. |
| Contracts | `packages/contracts/src/insights/insights.ts`: the areas, the fourteen charts, the answer, and `CHART_WINDOWS`, the number of periods each chart shows. |
| Web | `ui/charts/ChartFrame` shows the sentence in the caption, on the title line, with only its figure in ink or in the positive or negative colour; under the narrow layout it goes under the title. `BarChart` draws a short tick above the bar whose key is the period, `LineChart` a ring on the point of that day; nothing is drawn when the period is not on the chart. `data` has `useAreaInsights`, reloaded with the day, the goals, the Garmin data and the workouts; `features/areas/insight-view` hands a sentence to its chart. The browser computes no rule. |

A period still in progress (today for steps, water, coffee and the highest Body Battery, the current week for every weekly total) only gives a fact that more data cannot undo; otherwise the sentence is about the last finished period. Today's average stress is left out. Sleep durations under 3 h or over 12 h are skipped and the rest count up to 9 h.

## Milestones
ADR-0028. Experience, levels, stages, traits and achievements; the Character page. The asset contract is in `docs/design/character-assets.md`.

| Layer | Content |
|---|---|
| Database | `milestone_daily_xp` (a log day, its score total and its XP, stored once), `milestone_achievement_tier` (achievement id, tier, unlock date, XP; no foreign key, the catalogue being a file), `milestone_level_up` (level, the stage it opened, date, total XP) and `milestone_trait_week` (week start, trait, state, the kind of reading, the figure and its two thresholds). Rows are only ever added; `db:seed` empties the four tables. |
| Domain | `apps/api/src/domain/milestones`. `experience` (XP of a day, of a tier, the days to freeze and the pending days), `levels` (250 × L, seven stages), `level-ups` (replay in date order), `traits/*` (one reading per trait, the weekly evaluation, one step at a time, the last state kept without data, the sentences), `achievements/*` (catalogue validation, parameters, best-so-far series, one rule per family under `families`, the generic unlock step and the progress text), `life-history` (the data every rule reads, and the sources of the score and of the traits derived from it), `milestone-records` (what one run adds) and `character` (the page and the achievement list). |
| Application | `apps/api/src/application/milestones`: `RunMilestones` loads the history once, computes the additions and stores them; `MilestonesRunner` runs one at a time and once more for the requests received meanwhile; `GetMilestones` waits for a run in progress, then answers; the ports `MilestonesRepository`, `AchievementCatalogue` and `ArtworkStore`. |
| Infrastructure | `prisma-milestones-repository`, `milestones/catalogue-file` (reads and validates the catalogue at start-up; a fault names the entry and stops the API) and `milestones/folder-artwork-store` (lists and reads the PNG and SVG files of the five contract folders, shared and per theme). |
| Interface | `apps/api/src/interface/milestones`: the two controllers, the interceptor that asks for a run after every successful change request, the Garmin sync observer that asks for one after a successful sync, and the run at start-up. Never on a read, never during seeding. `ACHIEVEMENTS_CATALOG_PATH` (default `config/achievements.json`) and `ARTWORK_PATH` (default `artwork`) are read by `interface/configuration`, relative to the repository root. |
| Contracts | `packages/contracts/src/milestones/milestones.ts`. |
| Web | `ui/pixel` is the generator ported from exploration 04 (grid, character, scenes, badges, pictograms, the artwork resolver and the canvas painter); `ui/PixelCharacter` and `ui/PixelBadge` draw to a canvas at whole-number scales, and use a drawn file when the artwork map holds its path. `apps/web/scripts/pixel-reference` compares the port with the exploration scripts (`npm run pixel-reference -w @lifeos/web`). `data` has `useCharacter`, `useAchievements` and `useArtworkFiles`, reloaded with the day, the goals, the Garmin data, the workouts, the learning entries and the vocabulary. `features/milestones` holds the Character page at `/milestones/character`, the Achievements page at `/milestones/achievements`, the Shop page at `/milestones/shop` and their view functions; the sidebar group "Milestones" lives in `app/AppSidebar`. |

| Route | Purpose |
|---|---|
| `GET /api/milestones/character` | Level, stage, XP of the level, pending XP of the days not frozen yet, the six traits in words, the next stage, the latest level-ups and badges, the nine categories, the coin balance, the missions of today and of this week |
| `GET /api/milestones/achievements` | Every achievement of the catalogue with its tiers, their titles, unlock dates and coins, the progress to the next tier, and the coins earned from achievements |
| `GET /api/milestones/coins` | The balance and every entry of the ledger, the newest first |
| `GET /api/milestones/gains` | The gains not shown yet, and the history as a number of badges and of coins |
| `POST /api/milestones/gains/shown` | Mark gains as shown by their number, and the history as a whole |
| `GET /api/artwork` | The drawn files of the artwork folder and of its theme folders, each with the address that serves it |
| `GET /api/artwork/files/<path>` | One drawn file |

A day D is frozen at the first run after 05:00 on D + 2; a week at the first run after its Sunday.

### Coins, missions and the chest
ADR-0029. Coins are a ledger; missions are drawn from `config/missions.json`; every gain is revealed once by a chest.

| Layer | Content |
|---|---|
| Database | `milestone_coin_entry` (date, amount, source kind, source id, label, whether it comes from the history; a source kind and id are unique together, which is what "once" means), `milestone_coin_shown` (an entry and when it was shown, kept apart so that an entry is never edited), `milestone_mission` (a drawn mission of a day or a week: its id, name, category, family, parameters, amount and coins as they were when drawn) and `milestone_reward_state` (one row: the day the missions start, written by the migration as the log day at that moment, and when the coins of the history were granted). `db:seed` empties them and starts the missions on the seed day. |
| Domain | `apps/api/src/domain/milestones/coins`: `coin-ledger` (balance, a source once), `tier-coins` (10, 25, 50, 100, 250 by tier, dated on the unlock date) and `gains` (what is still to reveal, the history as one figure). `missions`: `mission`, `mission-catalogue` (validation, a fault names the entry), `mission-families` (fifteen sums over a period), `mission-period` (day and ISO week, their keys, the day of grace, the start day), `mission-eligibility` (the categories in use over the thirty days before a period), `mission-draw` (three missions ordered by an FNV-1a hash of the period and the mission, in three passes) and `mission-progress`. `reward-records` is the step of a run (tier coins, draws, completions, bonuses) and the missions of the page. |
| Application | `RunMilestones` also loads the reward records and stores what the step adds; the first run flags its tier coins as history. `GetMilestones` adds the balance, the missions of today and of this week, and the coins of the tiers. `GetRewards` answers the ledger and the gains to reveal; `MarkGainsShown` stores when they were shown. Ports `RewardsRepository` and `MissionCatalogue`. |
| Infrastructure | `prisma-rewards-repository`, `milestones/mission-catalogue-file` (read and validated at start-up; a fault stops the API) and `milestones/json-file`. |
| Interface | `MISSIONS_CATALOG_PATH` (default `config/missions.json`), and the three routes of coins and gains above. |
| Web | `ui/pixel/chest` draws the chest (32 by 32, five cells) and the coin (16 by 16); `ui/PixelChest`, `ui/PixelCoin`. `features/rewards`: the queue of cards and the timeline without React (`reward-cards`, `chest-timeline`), the dialog (`RewardChest`) and `RewardsProvider`, mounted in `app/AppLayout`, which reloads the gains when another page is shown. The gains are part of the milestones queries, so every save and every sync reloads them and a new gain plays at once. `features/milestones`: `AchievementsPage` with `AchievementPanel`, `ShopPage`, the balance and the Missions band of `CharacterPage`. `app/MilestonesRoutes` keeps the filters, the sort and the open achievement in the address. |

A mission is completed when its ledger entry exists, so it stays completed. A day stays evaluable on the next log day and a week on the Monday after it; a completion is dated on the log day of the run. A draw is stored at the first run that sees its period and is computed on read until then. Missions before the start day do not exist, and the first week only counts data from the start day on. Goals have no history, so a past day or week is judged with the goals in force when it is frozen. An achievement that leaves the catalogue keeps its stored tiers and their XP and is no longer shown; a threshold lowered in the file unlocks at the next start.

## Alcohol and body weight
ADR-0011 gives the factor of 7700 kcal per kilogram. `apps/api/src/domain/day/alcohol-weight-impact` derives, for `GET /api/drink-statistics/:date`, the alcohol of the month so far in kilograms, the weight change of the month with and without it, and a projection for next month from the logged days among the last 28. The figures are rounded to one decimal in the domain, the difference being taken on the rounded values. Nothing is stored.

## Learning: series and books
ADR-0021. The external catalogs are described in `docs/learning/external-catalogs.md`.

| Layer | Content |
|---|---|
| Database | `learning_series`, `learning_episode` and `learning_viewing` for series; `learning_book` and `learning_reading_progress` for books; `learning_cover` holds posters and covers as bytes. A viewing cannot lose its episode: the foreign key restricts the deletion. |
| Domain | `apps/api/src/domain/learning`: episode order and the next episode after the latest viewing, the languages of the next viewing, series progress (distinct episodes watched, viewings), pages read derived from the previous entry, the order rules of reading entries, finishing, and the totals of a day. Nothing derived is stored. |
| Application | `apps/api/src/application/learning`: the repository and catalog interfaces (`SeriesCatalog`, `BookCatalog`), and the use cases `ManageSeries`, `ManageViewings`, `ManageBooks`, `ManageReadingProgress`, `GetLearningDay` and `GetCover`. A day left out of a request is the log day of ADR-0009 (before 05:00, the previous day). |
| Infrastructure | `apps/api/src/infrastructure/catalogs`: the TVmaze and Open Library clients on the platform fetch, behind a paced queue with timeouts and a ten-minute search cache. `apps/api/src/infrastructure/database`: the Prisma repositories. Only these clients reach the outside world, and only for a search, an addition or a refresh. |
| Interface | `apps/api/src/interface/learning`: three controllers under `/api/learning`. An unavailable catalog is answered with HTTP 503 and the code `catalog_unavailable`. `OPEN_LIBRARY_CONTACT` is read by `interface/configuration`. |
| Contracts | `packages/contracts/src/learning`: series, books and the learning day. |
| Web | Learning is an area with its own colour. `features/learning` holds the page at `/areas/learning` (Series and Books views, search, detail panels), the Learning card of the entry panel and the view functions of the Learning line of Today. `ui` gains `Cover`, `MediaTile`, `SearchCombobox` and `SelectField`. The browser only talks to the LifeOS API; covers are served by it. |

| Route | Purpose |
|---|---|
| `GET /api/learning/series/search?q=` | Search TVmaze |
| `GET /api/learning/series`, `POST /api/learning/series` | Library with progress; add a series by its TVmaze identifier with all its episodes and its poster |
| `GET`, `PUT`, `DELETE /api/learning/series/:id` | Detail with seasons, episodes and viewings; status; removal with episodes, viewings and poster |
| `POST /api/learning/series/:id/refresh` | Update the episode list from TVmaze, viewings untouched |
| `POST /api/learning/series/:id/viewings/next`, `POST /api/learning/series/:id/viewings` | Record the next episode, or a chosen episode |
| `PUT`, `DELETE /api/learning/viewings/:id` | Edit or delete a viewing |
| `GET /api/learning/books/search?q=&language=` | Search Open Library |
| `GET /api/learning/books`, `POST /api/learning/books` | Shelf; add a book from the catalog or entered by hand |
| `GET`, `PUT`, `DELETE /api/learning/books/:id` | Detail with derived progress; description and status; removal with progress and cover |
| `PUT`, `DELETE /api/learning/books/:id/progress/:date` | Enter, edit or delete the page of a log day |
| `GET /api/learning/days/:date` | Episodes and pages of a day, the next episode of each watched series, the books being read |
| `PUT /api/learning/books/:id/cover` | Replace the cover of a book with an uploaded image |
| `GET /api/learning/covers/:id` | A stored poster or cover |

## Vocabulary
ADR-0022. The dictionary and translation services are described in `docs/learning/dictionary-services.md`.

| Layer | Content |
|---|---|
| Database | `learning_word` (term, normalised term, phonetics), `learning_sense` (part of speech, definition, French translation, example, source, own note) and `learning_sighting` (a sense met in an episode, or in a book with an optional page, on a log day, with the line and a context note); `learning_word_audio` holds pronunciations as bytes. Check constraints keep one place per sighting, a definition for a dictionary sense, and a translation or an own note for every sense. A sighting cannot lose its episode: the foreign key restricts the deletion; removing a series or a book removes its sightings and keeps the words. |
| Domain | `apps/api/src/domain/learning`: term normalisation and the forms tried for a lookup (`vocabulary-term`), the rules of a sense, its source after an edit, the last sense of a word and the edit of a sighting (`vocabulary`), the order of book search results (`book-search`), filters, search and the three sorts (`vocabulary-list`), words per episode and per book and the filter options (`vocabulary-places`), the vocabulary of a series by season and episode and of a book by page, with their totals (`place-vocabulary`), and the signature check of an uploaded cover (`cover-file`). Nothing derived is stored. |
| Application | `apps/api/src/application/learning`: the interfaces `Dictionary`, `Translator`, `PronunciationSource` and `VocabularyRepository`, and the use cases `LookUpWord` (senses, French from the dictionary or by machine for at most twelve definitions, base form of an inflected form) and `ManageVocabulary` (word, other meaning, same meaning, edit, deletions, pronunciation). |
| Infrastructure | `apps/api/src/infrastructure/dictionary`: the clients of FreeDictionaryAPI.com, kaikki.org, MyMemory and DeepL on the platform fetch, built on the HTTP helper, timeouts and ten-minute cache of the catalogs. `apps/api/src/infrastructure/database`: the Prisma vocabulary repository. Only these clients reach the services, and only for a lookup or for the pronunciation file of a word being added. |
| Interface | `apps/api/src/interface/learning`: the vocabulary controller. An unreachable dictionary is answered with HTTP 503 and the code `dictionary_unavailable`; a failing translator only leaves senses without French. `DEEPL_API_KEY` and `MYMEMORY_CONTACT` are read by `interface/configuration`. Uploaded covers arrive as a raw body. |
| Contracts | `packages/contracts/src/learning/vocabulary.ts` and `place-vocabulary.ts` (the vocabulary of a series and of a book; a word is also met in a video, see "Learning: videos"); series, books and the learning day carry their words and counts, and a series of the library its number of words. |
| Web | `features/learning` gains the add panel, the Vocabulary view (`?view=vocabulary`), the word panel (`?word=`), and "+ Word" in the series panel, the book panel and the Learning card of the entry panel. The browser never calls a dictionary; pronunciations are played from the LifeOS API. An uploaded cover is shrunk in the browser before it is sent. A series and a book each have a full-width vocabulary page, at `/areas/learning/series/:id/vocabulary` (`?episode=` opens it on an episode) and `/areas/learning/books/:id/vocabulary`; the routes live in `app/VocabularyRoutes`, the pages and their view functions in `features/learning` (`series-vocabulary-view`, `book-vocabulary-view`). The series panel links to the page instead of listing words. |

| Route | Purpose |
|---|---|
| `GET /api/learning/vocabulary/lookup?term=` | Look a term up in the dictionary, with French per sense |
| `GET /api/learning/vocabulary/words/match?term=` | The stored word with that normalised term, or none |
| `GET /api/learning/vocabulary/words`, `POST /api/learning/vocabulary/words` | Words filtered by series, season, episode, book or text, sorted; add a word with a sense and a sighting |
| `GET`, `DELETE /api/learning/vocabulary/words/:id` | Detail with senses and sightings; removal with everything |
| `POST /api/learning/vocabulary/words/:id/senses` | Add another meaning with its sighting |
| `PUT`, `DELETE /api/learning/vocabulary/senses/:id` | Edit a sense; remove it with its sightings, and the word with its last sense |
| `POST /api/learning/vocabulary/senses/:id/sightings` | Add a sighting of an existing meaning |
| `PUT`, `DELETE /api/learning/vocabulary/sightings/:id` | Edit the day, the line, the context note and the page of a sighting, never its place; delete a sighting |
| `GET /api/learning/pronunciations/:id` | A stored pronunciation |
| `GET /api/learning/series/:id/vocabulary` | Seasons, episodes and the sightings of each episode with their word and sense; totals and the season of the latest viewing |
| `GET /api/learning/books/:id/vocabulary` | The sightings of a book with their word, sense and page, ordered by page, those without a page last |

## Learning: videos
ADR-0037. A YouTube video watched in full is a Learning source next to series and books.

| Layer | Content |
|---|---|
| Database | `learning_video`: one row per entry, with the YouTube identifier (not unique: a rewatch is another row), the title, the channel, the channel identifier when the Data API gave it, the duration in seconds, the thumbnail address and the log day. No instant column. Check constraints keep the shape of the identifiers, texts that are not blank, a duration from one second to one day and a thumbnail on `https://i.ytimg.com/`. `learning_sighting.video_id` places a word in a video; the check `learning_sighting_one_place` keeps exactly one of episode, book and video, and removing an entry removes its sightings and keeps the words. `goals.weekly_english_hours`. A fresh start keeps the table; the counted history cuts the videos at the tracking start date. |
| Domain | `apps/api/src/domain/learning`: `youtube-link` (the accepted links: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`, on `youtube.com`, `www.` and `m.`; every other parameter ignored; the four refusals `not_a_link`, `another_site`, `youtube_music`, `not_a_video`), `video-duration` (the ISO 8601 duration of YouTube, none for a live video), `video` (the rules of an entry and of its edit, the newest first, the last day a video was watched), `video-channels` (the channel of each entry: its identifier, otherwise its name without case or spaces, an entry without an identifier joining the identified channel of the same name; per channel the number of videos, the total time, the last day and the most recent name) and `english-time` (`EPISODE_EQUIVALENT_MINUTES`, 40: what a viewing counts in the weekly total and what a video is worth in episodes; the English time of an ISO week). `vocabulary`, `vocabulary-list` and `vocabulary-places` know the place `video`. |
| Application | `application/learning`: the ports `VideoRepository`, `VideoMetadataSource` (one for the keyed source, one for the keyless one, the keyed one absent without a key) and `MetadataLog`; `PreviewVideo` (the three levels below, and "already watched on"), `ManageVideos` (library with channels, add on the log day or an earlier day, edit of the day and the duration, removal) and `GetEnglishWeek`. `loadScoreSources` and `loadLifeHistory` read the videos, so the score, its history and the experience of a day count them; traits, achievements, missions and plan evidence do not. |
| Infrastructure | `infrastructure/youtube`: `YoutubeDataClient` (`videos.list` with `snippet` and `contentDetails`, the key in the header `X-Goog-Api-Key` and never in the address), `YoutubeOembedClient` (`www.youtube.com/oembed`), both on the platform fetch with a 5 second time limit; a failure is reported as a kind and a short detail built from the status and a reason word, never from the text of the error. `infrastructure/database/prisma-video-repository`. |
| Interface | `interface/learning/videos.controller`, `video-response`. `YOUTUBE_API_KEY` is read by `interface/configuration/video-configuration`; the module writes one line at start when it is not set, and each failed call as a warning. |
| Contracts | `packages/contracts/src/learning/videos.ts`; the sighting place `video`, the vocabulary filter `videoId`, `weeklyEnglishHours` in the goals. |
| Web | `style/format/videos` (a duration as YouTube writes it, the weekly total), the sizes `videoThumbnailSm`, `Md`, `Lg` and the proportion `video`; `ui/VideoThumbnail` (the image of `i.ytimg.com`, loaded by the browser without a referrer; a neutral placeholder when it fails or when YouTube answers its stand-in image). `data`: `useVideoLibrary`, `useVideoDetail`, `useVideoPreview`, `useEnglishWeek`, `useVideoActions`. `features/learning`: `VideosLibrary` (the view `?view=videos`: the paste field, the list by date or grouped by channel), `VideoAdd` (the preview card, which asks for what YouTube did not give and enables "Add" once it is complete), `VideoPanel` (`?video=`: day and duration, words, "+ Word", "Open on YouTube", removal), `EnglishWeekBand` (on the Series and Videos views) and the view functions `video-view` and `video-length`. The goals panel has "English time a week". |

| Level | When | What the preview asks |
|---|---|---|
| YouTube Data API | A key is set and the call succeeds | Nothing; the duration alone when YouTube gives none (`no_duration`) |
| oEmbed | No key (`no_key`), a refused key (`key_refused`), a used-up quota (`quota_used_up`), no answer (`youtube_unreachable`) | The duration |
| Neither | oEmbed does not answer (`youtube_unreachable`) or withholds the details (`details_withheld`) | The title, the channel and the duration; the thumbnail address is derived from the identifier |

A video that YouTube does not know is answered as such, and a link that is not accepted with its refusal; neither is an error.

| Route | Purpose |
|---|---|
| `GET /api/learning/videos/preview?url=` | The preview of a pasted link, its refusal, or "unknown video"; a read, so no milestones run |
| `GET`, `POST /api/learning/videos` | The entries, most recent first, with their channel key and number of words, and the channels; add an entry with what the preview showed |
| `GET`, `PUT`, `DELETE /api/learning/videos/:id` | An entry with its words and its address on YouTube; its day and duration; removal |
| `GET /api/learning/english-week?date=` | The series time, the video time, their total and the goal of an ISO week |

## Principles
- Layer boundaries are enforced by lint rules, so a violation fails the build.
- All visual styling lives in the style layer.
- The database schema changes only through versioned migrations.
- Every public behavior has tests.
