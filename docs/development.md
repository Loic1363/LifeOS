# Development

How to set up a development computer, run LifeOS on it with demo data, and use the commands of the repository.

**On this page:** [Quick start](#quick-start) · [Setup](#setup) · [Commands](#commands) · [Demo data](#demo-data) · [Local preview](#local-preview)

## Quick start

1. Install **Node.js 26** (Active LTS, with npm) and **Docker Desktop**.
2. Copy `.env.example` to `.env` and replace `change-me` with a password of your own (see [Setup](#setup)).
3. Double-click **`local.cmd`** at the repository root.

LifeOS opens at http://localhost:5173 with fictional demo data. Nothing else is needed to look around; the rest of this page is for working on the code.

## Setup

1. Copy `.env.example` to `.env` at the repository root. Replace `change-me` with a development password in both `POSTGRES_PASSWORD` and `DATABASE_URL`. `.env` is never committed.
2. Run `npm install`. It installs the dependencies, builds `packages/contracts` and generates the Prisma client, which reads `DATABASE_URL` from `.env`.

## Commands

### Database

| Command | Purpose |
| --- | --- |
| `npm run db:up` | Start PostgreSQL on 127.0.0.1:5432 and Adminer on http://localhost:8080 |
| `npm run db:down` | Stop the database services; the data stays in the `postgres-data` volume |
| `npm run db:migrate` | Apply pending migrations to the development database |
| `npm run db:reset` | Drop and recreate the development database, then apply the migrations; asks for confirmation |
| `npm run db:seed -- <name>_test` | Replace the content of a test database with demo data; refuses any other database ([Demo data](#demo-data)) |

Adminer login: system PostgreSQL, server `postgres`, and the user, password and database from `.env`.

### Run

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies, build the contracts and generate the Prisma client |
| `npm run dev:api` | Run the API in watch mode on http://localhost:3000/api (health check: `/api/health`) |
| `npm run dev:web` | Run the web app on http://localhost:5173 |
| `npm run build` | Build the contracts, the API and the web app |

### Quality

| Command | Purpose |
| --- | --- |
| `npm run lint` | Lint each workspace in its own process, then the remaining files, including the layer boundaries |
| `npm run format` | Format all files with Prettier (`npm run format:check` only checks) |
| `npm run test` | Run the unit and HTTP tests of all workspaces |
| `npm run test:integration` | Run the API integration tests on `<database>_test`, on the same database service; the database services must be running |

### Backups and data

| Command | Purpose |
| --- | --- |
| `npm run db:backup -- [database]` | Back up a database (the one of `DATABASE_URL` by default) into `backups/` ([Backups](operations/production.md#backups)) |
| `npm run db:restore -- <file or backup> <database> [--production]` | Restore a backup into a database; refuses a name not ending with `_test` without `--production` |
| `npm run backup:verify -- [backup]` | Restore the latest backup into `lifeos_verify_test` and compare every row count with it |
| `npm run data:export` | Export the development database, read-only, into `exports/` for the Raspberry Pi |
| `npm run files:reset-password` | Replace the Files password from the server ([Files](features.md#files)) |

### Release

| Command | Purpose |
| --- | --- |
| `npm run release` | Prepare a version: package versions, `CHANGELOG.md`, and the git commands to run ([releases](operations/releases.md)) |

### Which database a command reaches

The root `.env` only fills the variables that are missing: a `DATABASE_URL` already set in the environment is never replaced, by any script or Prisma command. Every command that reaches a database (`db:migrate`, `db:reset`, `db:seed`, the preview) prints its target first, without the user or the password:

```
Database target: host 127.0.0.1:5432, database lifeos_test
```

> [!WARNING]
> Read that line before going on. In a POSIX shell, `DATABASE_URL=… && npx prisma migrate deploy` sets a shell variable that the command never receives, so the line names the database of `.env`. Write `DATABASE_URL=… npx prisma migrate deploy` as one command, or `export` the variable.

## Demo data

`npm run db:seed -- lifeos_test` fills the test database with demo data, so every screen can be checked with realistic values without touching the development database. It takes the credentials from `DATABASE_URL` in `.env` and the database name from the command line, builds the API, creates the test database when it is missing, applies pending migrations, then writes:

| Area | What is generated |
| --- | --- |
| Daily log | One entry per day from 2025-10-20 to today; about 5 % of the days left empty, never the last 12 |
| Weight | From 111.5 kg on 2025-10-20 to 101 kg today, with a faster loss over the last five weeks |
| Evenings | Drinks, outings in the evening and by day with fictional first names, mood, energy and memos |
| Goals | At most 7 alcoholic drinks and 5 alcohol-free days a week, 20 km of running a week, a weight plan from 101 kg today to 80 kg a year later, −0.4 kg a week |
| Garmin | Every day: sleep with its score and stages, steps, heart rate, stress and Body Battery; three to four runs a week over the last five weeks, the long run reaching 10 km. Written through the same use case as the sync; replaces any Garmin record and sync log |
| Calendar | "My calendar" alone, every automatic source on, 16 events around the current week: meetings, a yearly birthday, overlapping events, a weekend trip |
| Series and books | The Office, seasons 1 to 4, five weeks of viewings up to S3 E12 with a few rewatches; one finished and one current book, in French and in English. Placeholder covers, no network access |
| Videos | Three fictional videos from two fictional channels over the last nine days, placeholder thumbnails |
| Vocabulary | 26 words from the watched episodes and the English book, one with two meanings, no pronunciation |
| Gym | "Home routine" and "Core and legs", twelve weeks of workouts, about three a week, curls going from 8 kg to 10 kg |
| Routines | Four home tasks as frequencies with twelve weeks of history (done, declined, missed); "Water the plants" on a fixed day with a declined and a postponed occurrence; "Home routine" on Monday, Wednesday and Friday evening; a long run of 8 km on Sunday; 100 pages and 5 episodes a week |

Everything else of these kinds is removed. The data is the same for the same day.

> [!IMPORTANT]
> The script never writes to the development database. It refuses any database whose name does not end with `_test` (plain `npm run db:seed` refuses `lifeos` and names the command to use), and refuses to run when `NODE_ENV` is `production`. When the database already holds data, it asks you to type its name before replacing everything; any other answer changes nothing.

`npm run test:integration` empties the same test database when it runs. To look at the demo data, start the API and the web app with `DATABASE_URL` pointing to the test database.

## Local preview

Two files at the repository root show the app on this computer with fictional demo data, without typing any command:

| File | What it does |
| --- | --- |
| `local.cmd` | Starts Docker Desktop if needed and the database container, creates `lifeos_preview` when it is missing, installs the dependencies when they are missing or `package-lock.json` changed, applies the migrations, loads the demo data when needed (below), then starts the API and the web app in watch mode and opens http://localhost:5173. Ctrl+C stops the API and the web app; the database keeps running |
| `local-reset.cmd` | Asks you to type `lifeos_preview`, then drops and recreates it, applies the migrations and loads fresh demo data |

If port 5173 or the API port of `.env` is busy, `local.cmd` names the port and stops. On any error, the window stays open and says what to do.

### When the demo data are generated again

The demo data cover the 120 days up to the day they are generated for. At each start, `local.cmd` looks at the Garmin data of `lifeos_preview`, which the preview never adds to:

| The preview database holds | What happens |
| --- | --- |
| Nothing | The demo data are generated up to today |
| Garmin data for today (the day starts at 05:00, as everywhere in LifeOS) | The database is kept as it is, with what you changed in it that day |
| Garmin data that stop before today | The demo data are generated again up to today and replace everything, as `local-reset.cmd` would, except your settings (theme, style, language, start of the statistics). Anything else you entered on an earlier day is gone |

The generator is seeded, so the same day always gives the same data: generating it again is simpler and safer than shifting every date in every table. A preview left running into the next day keeps its data until it is started again.

### What the preview never touches

> [!NOTE]
> The data is fictional and lives only in `lifeos_preview`. The preview never reads, writes, migrates or drops `lifeos` or `lifeos_test`, and refuses any other database on this computer. Garmin and every other outbound call are off, with one exception: so that adding a video can be tried, the preview API may reach `www.googleapis.com` and `www.youtube.com`, by these exact names only, and keeps `YOUTUBE_API_KEY` when `.env` holds one.

Road data come from a fictional demo source set in Christchurch, New Zealand (`ROAD_DATA_SOURCE=demo`); the preview clears `DAWARICH_URL` and `DAWARICH_API_KEY`, so it never reaches a Dawarich. The map behind those drives is the small file `apps/api/scripts/preview/demo/map/christchurch.pmtiles`, served by the preview API. These files are development tools only and are excluded from every image.