# Development

How to set up a development computer, the commands of the repository, the demo data and the local preview. These sections were part of the repository's front page before Task 0047.

## Prerequisites

- Node.js 26 (Active LTS) and npm
- Docker with Docker Compose

## Setup

1. Copy `.env.example` to `.env` at the repository root. Replace `change-me` with a development password in both `POSTGRES_PASSWORD` and `DATABASE_URL`. `.env` is never committed.
2. Run `npm install`. It installs the dependencies, builds `packages/contracts` and generates the Prisma client, which reads `DATABASE_URL` from `.env`.

## Commands

| Command                                                            | Purpose                                                                                                                     |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `npm install`                                                      | Install dependencies, build the contracts and generate the Prisma client                                                    |
| `npm run db:up`                                                    | Start PostgreSQL on 127.0.0.1:5432 and Adminer on http://localhost:8080                                                     |
| `npm run db:down`                                                  | Stop the database services; the data stays in the `postgres-data` volume                                                    |
| `npm run db:migrate`                                               | Apply pending migrations to the development database                                                                        |
| `npm run db:reset`                                                 | Drop and recreate the development database, then apply the migrations; asks for confirmation                                |
| `npm run db:seed -- <name>_test`                                   | Replace the content of a test database with demo data; refuses any other database (see below)                               |
| `npm run dev:api`                                                  | Run the API in watch mode on http://localhost:3000/api (health check: `/api/health`)                                        |
| `npm run dev:web`                                                  | Run the web app on http://localhost:5173                                                                                    |
| `npm run build`                                                    | Build the contracts, the API and the web app                                                                                |
| `npm run lint`                                                     | Lint each workspace in its own process, then the remaining files, including the layer boundaries                            |
| `npm run format`                                                   | Format all files with Prettier (`npm run format:check` only checks)                                                         |
| `npm run test`                                                     | Run the unit and HTTP tests of all workspaces                                                                               |
| `npm run test:integration`                                         | Run the API integration tests; the database services must be running                                                        |
| `npm run files:reset-password`                                     | Replace the Files password from the server (see [Files](features.md#files))                                                 |
| `npm run db:backup -- [database]`                                  | Back up a database (the one of `DATABASE_URL` by default) into `backups/` (see [Backups](operations/production.md#backups)) |
| `npm run db:restore -- <file or backup> <database> [--production]` | Restore a backup into a database; refuses a name not ending with `_test` without `--production`                             |
| `npm run backup:verify -- [backup]`                                | Restore the latest backup into `lifeos_verify_test` and compare every row count with it                                     |
| `npm run data:export`                                              | Export the development database, read-only, into `exports/` for the Raspberry Pi                                            |
| `npm run release`                                                  | Prepare a version: package versions, `CHANGELOG.md`, and the git commands to run ([releases](operations/releases.md))       |

`npm run test:integration` creates and uses `<database>_test` on the same database service.

The root `.env` only fills the variables that are missing: a `DATABASE_URL` already set in the environment is never replaced, by any script or Prisma command. Every Prisma command that reaches a database, `db:migrate`, `db:reset`, `db:seed` and the preview commands print their target first, for example `Database target: host 127.0.0.1:5432, database lifeos_test`, without the user or the password. Read that line before going on: in a POSIX shell, `DATABASE_URL=… && npx prisma migrate deploy` sets a shell variable that the command never receives, so the line then names the database of `.env`; write `DATABASE_URL=… npx prisma migrate deploy` on one command, or `export` the variable.

## Demo data

`npm run db:seed -- lifeos_test` fills the test database with demo data, so every screen can be checked with realistic values without touching the development database. It takes the credentials from `DATABASE_URL` in `.env` and the database name from the command line, builds the API, creates the test database when it is missing, applies pending migrations, then writes:

- one entry per day from 2025-10-20 to today, about 5 % of the days left empty but never the last 12;
- weights from 111.5 kg on 2025-10-20 to 101 kg today, with a faster loss over the last five weeks;
- drinks, outings in the evening and by day with the first names of fictional people, mood, energy and memos with fictional values;
- the goals: at most 7 alcoholic drinks and 5 alcohol-free days a week, 20 km of running a week, a weight plan from 101 kg today to 80 kg one year later, and −0.4 kg a week;
- Garmin data for every day: sleep with its score and stages, steps, heart rate, stress and Body Battery, and three to four runs a week over the last five weeks, the long run reaching 10 km. It is written through the same use case as the Garmin sync and replaces any Garmin record and sync log;
- "My calendar" alone, with every automatic source switched on and 16 events around the current week: meetings, a yearly birthday, overlapping events and a weekend trip. Every other calendar and event is removed;
- learning data, written without any network access: The Office with its first four seasons and five weeks of viewings up to season 3 episode 12, a few rewatches, and one finished and one current book in French and in English. Covers are placeholders. Every other series and book is removed;
- three fictional videos of two fictional channels over the last nine days, with placeholder thumbnails. Every other video is removed;
- vocabulary: 26 words met in the watched episodes and in the English book being read, one of them with two meanings, without pronunciation. Every other word is removed;
- gym: the routines "Home routine" and "Core and legs" and twelve weeks of workouts, about three a week, the curls going from 8 kg to 10 kg. Every other routine, workout and custom exercise is removed;
- routines (plans in the code): the four home tasks as frequencies (once a week, once every 2 weeks, once a month) with twelve weeks of history (done, declined and missed), "Water the plants" on a fixed day with a declined and a postponed occurrence, "Home routine" on Monday, Wednesday and Friday evening, a long run of 8 km on Sunday, 100 pages a week and 5 episodes a week. Every other routine is removed.

The data is the same for the same day. The script never writes to the development database: it refuses any database whose name does not end with `_test`, so plain `npm run db:seed` refuses `lifeos` and names the command to use. It also refuses to run when `NODE_ENV` is `production`. If the database already holds a logged day, a goal, Garmin data, a calendar event, a series, a book, a video, a word, a routine, a workout, a custom exercise or a plan, it asks you to type the database name before replacing everything; any other answer changes nothing. `npm run test:integration` empties the same test database when it runs. To look at the demo data, start the API and the web app with `DATABASE_URL` pointing to the test database. `npm run db:migrate` only applies pending migrations.

Adminer login: system PostgreSQL, server `postgres`, and the user, password and database from `.env`.

## Local preview

Two files at the repository root show the app on this computer with fictional demo data, without any command:

- `local.cmd` starts Docker Desktop if needed, starts the database container, creates the database `lifeos_preview` when it is missing, installs the dependencies when they are missing or `package-lock.json` changed, applies the migrations to `lifeos_preview`, loads the demo data when it is empty or ends before today (see below), then starts the API and the web app in watch mode and opens http://localhost:5173. If port 5173 or the API port of `.env` is busy, it names the port and stops. Ctrl+C stops the API and the web app; the database keeps running. The window stays open on any error with what to do.
- `local-reset.cmd` asks you to type `lifeos_preview`, then drops and recreates that database, applies the migrations and loads fresh demo data.

The demo data always reach today when the preview starts. They are generated for a given day: the last 120 days up to that day. At each start, `local.cmd` looks at the Garmin data of `lifeos_preview`, which the preview never adds to since its Garmin sync is off:

- Empty database: the demo data are generated up to today.
- Garmin data for today, the day starting at 05:00 as everywhere in LifeOS: the database is kept as it is, with whatever you changed in it that day.
- Garmin data that stop before today: the demo data are generated again up to today and replace everything in `lifeos_preview`, as `local-reset.cmd` would, except your settings (theme, style, language, Drinks layout, start of the statistics), which are kept. Anything else you entered in the preview on an earlier day is gone.

The demo data are generated again rather than moved forward: the generator is seeded, so the same day always gives the same data, and generating them again is the path `local-reset.cmd` already uses. Moving them would mean shifting every date in every table. A preview left running into the next day keeps its data until it is started again.

You need Docker Desktop, Node.js 26 and a `.env` made from `.env.example` (see "Setup"). The data covers the last 120 days and is fictional; it lives only in `lifeos_preview`. The preview never reads, writes, migrates or drops `lifeos` or `lifeos_test`, refuses any database that is not `lifeos_preview` on this computer, and keeps Garmin and every other outbound call switched off, with one exception: so that adding a video can be tried, the preview API may reach `www.googleapis.com` and `www.youtube.com`, by these exact names and no other host, and keeps `YOUTUBE_API_KEY` when `.env` holds one. Road data comes from a fictional demo source set in Christchurch, New Zealand (`ROAD_DATA_SOURCE=demo`): the preview clears `DAWARICH_URL` and `DAWARICH_API_KEY`, so it never reaches a Dawarich. The map behind those drives is the small file `apps/api/scripts/preview/demo/map/christchurch.pmtiles`, served by the preview API. These files are development tools only: they are excluded from every image.
