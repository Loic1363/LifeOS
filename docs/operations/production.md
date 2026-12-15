# Production

This section was part of the repository's front page before Task 0047.

LifeOS runs on the Raspberry Pi from container images built by GitHub Actions for every version (ADR-0032). The Pi pulls them; it never builds. From version 0.2.0 on, new versions are announced in LifeOS with their notes, and installed or undone from Settings → Versions; Settings → System status says whether everything is fine (ADR-0033).

| Document                        | Content                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Releases](releases.md)         | Branches, pull requests, the checks, `npm run release` and the tag                                      |
| [GitHub setup](github-setup.md) | Actions, the protection of `main`, the packages and the read-only token of the Pi                       |
| [Raspberry Pi](raspberry-pi.md) | First install, the one-time upgrade to 0.2.0, every day, backups and restore, the command-line fallback |

| File                                      | Content                                                                                                                                                                                                                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `infra/Dockerfile`                        | The images `api` (Node, the API), `web` (nginx: the web app and the reverse proxy), `tools` (PostgreSQL client and Node: migrations, backups, restore, import, Files password) and `updater` (Node with the Docker CLI and Compose: installs and undoes versions; carries the stack definition) |
| `infra/compose.prod.yaml`                 | The production stack: proxy on port 80, API, PostgreSQL, migrations at start, daily backups, the updater                                                                                                                                                                                        |
| `infra/stack.json`                        | What the updater checks for health, runs once and stops for a restore; it travels with `compose.prod.yaml` in the image `lifeos-updater`                                                                                                                                                        |
| `infra/updater/install-updater.sh`        | The one-time installation of the updater on the Pi (upgrade to 0.2.0)                                                                                                                                                                                                                           |
| `infra/.env.production.example`           | The settings of the stack, to copy to the Pi as `.env.production`                                                                                                                                                                                                                               |
| `.github/workflows/ci.yml`, `release.yml` | The checks of every pull request and push to `main`; the images and the GitHub Release of a tag                                                                                                                                                                                                 |

## Fresh start

Settings → General ends with "Fresh start" (ADR-0034): it deletes the chosen categories of statistics (drinks and alcohol, outings, gym sessions, mood, energy and memos, milestones, the history of the routines), counts the score and the streaks from today and the restarted milestones from tomorrow, and gives every missing weight day up to today's weight an estimated weight, shown as estimated. Garmin data, the library, calendars, gym routines, routines, goals, the weight history and the settings are always kept. A backup of kind `pre-reset` is taken first, and the fresh start can be undone for 7 days from the same section. Both are done by the updater, so a fresh start is refused where LifeOS runs without it, as in development.

| Route                         | Purpose                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `GET /api/fresh-start`        | Whether a fresh start is possible, the tracking start date, the last reset and its undo   |
| `POST /api/fresh-start/reset` | Reset the chosen categories, with today's weight, the word `RESET` and the Files password |
| `POST /api/fresh-start/undo`  | Undo the last reset within 7 days, with the Files password                                |

## Backups

A backup is a folder named after its UTC time and its kind (`lifeos-2026-11-24T02-30-00Z-daily`) holding `database.sql.gz` (a plain dump, compressed), `overrides.tar.gz` when the configuration or artwork is overridden, and `manifest.json` (version, migration level, sizes). Daily backups are kept by the rule 7 daily, 4 weekly and 12 monthly; the 10 latest manual backups, the 10 latest taken before a migration, the 10 latest taken before an update and the 5 latest taken before a fresh start are kept apart. A restore loads the backup into a new database, compares the row count of every table with the dump, then swaps the names; the database it replaces is kept unless its name ends with `_test` or it held no table. With `--production`, a backup of the database is taken first, and the restore stops if it fails. On the development PC these commands run `pg_dump` and `psql` inside the development database container.

## Settings of the API

| Variable                                                 | Purpose                                                                                                                                                    |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRUSTED_PROXY`                                          | Addresses of the proxies whose `X-Forwarded-For` is read (see [The Files lock](../features.md#the-files-lock)). Empty by default: the machine itself       |
| `BACKUPS_PATH`                                           | Folder of the backups that Settings → About reads; `backups` in the repository by default                                                                  |
| `UPDATES_PATH`                                           | Folder of the releases token and the update settings; `.cache/updates` by default                                                                          |
| `UPDATER_URL`, `UPDATER_SECRET_FILE`                     | Where the updater answers and the file of the secret it shares with the API; empty in development, where nothing is installed from LifeOS                  |
| `LIFEOS_RELEASES_REPOSITORY`, `LIFEOS_RELEASES_API_URL`  | The repository whose releases are read (set in the image) and the GitHub API address (`https://api.github.com` by default)                                 |
| `ROAD_MAP_FILE` | The map file of "On the road"; set to `/map/region.pmtiles` by `compose.prod.yaml`, empty in development (see [Road data](../features.md#road-data)) |
| `OVERRIDES_PATH`                                         | Folder whose `config/achievements.json`, `config/missions.json` and `artwork/` replace those of the repository or the image when present. Empty by default |
| `LIFEOS_VERSION`, `LIFEOS_RELEASE_DATE`, `LIFEOS_COMMIT` | Set in the images; in development the version comes from `package.json`                                                                                    |
