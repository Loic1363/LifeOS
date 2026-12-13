# LifeOS

LifeOS is a personal dashboard that tracks daily habits and Garmin data on the local network and shows trends and correlations.

## Prerequisites

- Node.js 26 (Active LTS) and npm
- Docker with Docker Compose

## Setup

1. Copy `.env.example` to `.env` at the repository root. Replace `change-me` with a development password in both `POSTGRES_PASSWORD` and `DATABASE_URL`. `.env` is never committed.
2. Run `npm install`. It installs the dependencies, builds `packages/contracts` and generates the Prisma client, which reads `DATABASE_URL` from `.env`.

## Commands

| Command                                                            | Purpose                                                                                                                    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `npm install`                                                      | Install dependencies, build the contracts and generate the Prisma client                                                   |
| `npm run db:up`                                                    | Start PostgreSQL on 127.0.0.1:5432 and Adminer on http://localhost:8080                                                    |
| `npm run db:down`                                                  | Stop the database services; the data stays in the `postgres-data` volume                                                   |
| `npm run db:migrate`                                               | Apply pending migrations to the development database                                                                       |
| `npm run db:reset`                                                 | Drop and recreate the development database, then apply the migrations; asks for confirmation                               |
| `npm run db:seed -- <name>_test`                                   | Replace the content of a test database with demo data; refuses any other database (see below)                              |
| `npm run dev:api`                                                  | Run the API in watch mode on http://localhost:3000/api (health check: `/api/health`)                                       |
| `npm run dev:web`                                                  | Run the web app on http://localhost:5173                                                                                   |
| `npm run build`                                                    | Build the contracts, the API and the web app                                                                               |
| `npm run lint`                                                     | Lint each workspace in its own process, then the remaining files, including the layer boundaries                           |
| `npm run format`                                                   | Format all files with Prettier (`npm run format:check` only checks)                                                        |
| `npm run test`                                                     | Run the unit and HTTP tests of all workspaces                                                                              |
| `npm run test:integration`                                         | Run the API integration tests; the database services must be running                                                       |
| `npm run files:reset-password`                                     | Replace the Files password from the server (see "Files")                                                                   |
| `npm run db:backup -- [database]`                                  | Back up a database (the one of `DATABASE_URL` by default) into `backups/` (see "Backups")                                  |
| `npm run db:restore -- <file or backup> <database> [--production]` | Restore a backup into a database; refuses a name not ending with `_test` without `--production`                            |
| `npm run backup:verify -- [backup]`                                | Restore the latest backup into `lifeos_verify_test` and compare every row count with it                                    |
| `npm run data:export`                                              | Export the development database, read-only, into `exports/` for the Raspberry Pi                                           |
| `npm run release`                                                  | Prepare a version: package versions, `CHANGELOG.md`, and the git commands to run ([releases](docs/operations/releases.md)) |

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

- `local.cmd` starts Docker Desktop if needed, starts the database container, creates the database `lifeos_preview` when it is missing, installs the dependencies when they are missing or `package-lock.json` changed, applies the migrations to `lifeos_preview`, loads the demo data when it is empty, then starts the API and the web app in watch mode and opens http://localhost:5173. If port 5173 or the API port of `.env` is busy, it names the port and stops. Ctrl+C stops the API and the web app; the database keeps running. The window stays open on any error with what to do.
- `local-reset.cmd` asks you to type `lifeos_preview`, then drops and recreates that database, applies the migrations and loads fresh demo data.

You need Docker Desktop, Node.js 26 and a `.env` made from `.env.example` (see "Setup"). The data covers the last 120 days and is fictional; it lives only in `lifeos_preview`. The preview never reads, writes, migrates or drops `lifeos` or `lifeos_test`, refuses any database that is not `lifeos_preview` on this computer, and keeps Garmin and every other outbound call switched off, with one exception: so that adding a video can be tried, the preview API may reach `www.googleapis.com` and `www.youtube.com`, by these exact names and no other host, and keeps `YOUTUBE_API_KEY` when `.env` holds one. These files are development tools only: they are excluded from every image.

## Garmin

LifeOS reads Garmin data through the Garmin Connect Personal API (ADR-0015). The key lives only in the root `.env`:

| Variable                          | Purpose                                                                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `GARMIN_PERSONAL_API_KEY`         | The Personal API key created in Garmin Connect. Without it the API starts normally and reports Garmin as not configured.            |
| `GARMIN_PERSONAL_API_KEY_EXPIRES` | Expiry date of the key, `YYYY-MM-DD`. The app shows a banner from 14 days before it.                                                |
| `GARMIN_SYNC_INTERVAL_MINUTES`    | Minutes between automatic syncs, 180 by default; `0` turns them off. The first automatic sync runs one minute after the API starts. |

A sync reads daily summaries, sleep and activities from 2026-04-16 the first time, then from three days before the last successful sync. Records are upserted, never duplicated and never deleted. Garmin weight and body composition are ignored.

| Route                                              | Purpose                                                        |
| -------------------------------------------------- | -------------------------------------------------------------- |
| `GET /api/garmin/status`                           | Key, expiry, running sync and last sync                        |
| `POST /api/garmin/sync`                            | Start a sync, or get the one already running                   |
| `GET /api/garmin/days?from=&to=`                   | Garmin values per day, with the night and the running distance |
| `GET /api/garmin/activities?from=&to=&runs=true`   | Activities, runs only with `runs=true`                         |
| `GET /api/garmin/running-weeks?from=&to=&through=` | Running distance per ISO week                                  |

## Calendar

The calendar at `/calendar` (ADR-0018, ADR-0020) stores calendars and events with Europe/Brussels wall times. A recurrence (daily, weekly, monthly or yearly, every N, until a date) applies to the whole series; a day missing from a month falls on its last day. Belgian public holidays are computed, never fetched.

Only user calendars exist. Each has one switch per automatic source (`belgianHolidays`, `runs`, `outings`, `workouts`), on for a new calendar, and one calendar is the default: it receives new events and cannot be deleted. An automatic item appears once, as soon as one visible calendar includes its source. Routines are not a source: every occurrence of every routine is listed whatever the calendars are, with the periods of the frequency routines (`periods`), and the "Routines" switch of the calendar page, kept in the browser, is the only way to hide them (ADR-0038). The page shows a month (the default) or a week as lists, without an hour grid; `?day=` opens a day.

| Route                                           | Purpose                                                                                        |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GET /api/calendar/calendars`                   | Calendars with their default flag, source switches and event counts, and the automatic sources |
| `POST /api/calendar/calendars`                  | Add a calendar, with every source unless `sources` says otherwise                              |
| `PUT /api/calendar/calendars/:id`               | Rename, recolour, hide a calendar or change its source switches                                |
| `DELETE /api/calendar/calendars/:id`            | Delete a calendar with its events; 409 for the default calendar                                |
| `GET /api/calendar/occurrences?from=&to=`       | Events of the visible calendars and the sources they include, for 400 days at most             |
| `GET`, `PUT`, `DELETE /api/calendar/events/:id` | Read, replace or delete an event and its whole series                                          |
| `POST /api/calendar/events`                     | Add an event                                                                                   |

## Outings, people and the score

A log day holds any number of outings (ADR-0024). They travel with the day: `PUT /api/days/:date` takes `outings`, each with a description, optional `start` and `end` times and optional `people`; an end earlier than the start is on the next day. An outing or a workout that starts before 05:00 on a log day falls on the next calendar date in the calendar and in every time computation (ADR-0026). Names are matched without case or accents, and a person named on no outing any more is forgotten.

| Route                        | Purpose                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/people`            | The known names, for the suggestions of the entry panel                                                                      |
| `GET /api/people/seen?date=` | Each person with a number of outings over the 30 days ending on that day, most seen first                                    |
| `GET /api/score?date=`       | The evolution score out of 1000 with its pillars, their change in 30 days and their criteria (ADR-0016, ADR-0023)            |
| `GET /api/score/history`     | One total per ISO week between `from` and `to` with the points of each pillar, recomputed with the current rules and targets |

Health has six criteria (ADR-0025, ADR-0035): sleep and alcohol, 70 points each, then running, weight plan, gym and home upkeep, 65 each. Home upkeep comes from the home plans settled over the last 30 days: a missed occurrence costs its whole share, a declined one half, a postponed one done in time nothing; while no home occurrence is settled it is worth 0 and shown as "Not tracked yet". Gym, Learning and Social use weekly targets, which are goals: `weeklyGymSessions`, `weeklyEnglishEpisodes`, `weeklyPagesRead`, `weeklyNewSenses` and `weeklyOutings` on `GET` and `PUT /api/goals`. Left empty, they default to 3, 5, 100, 30 and 2. A YouTube video counts in the English episodes criterion by its duration, 40 minutes of video for one episode (ADR-0037).

## Gym

The Gym page at `/areas/gym` (ADR-0025) holds routines and workouts. An exercise is built in (push-up, elevated push-up, bodyweight squat, dumbbell biceps curl, plank, crunch) or custom, is measured in repetitions, repetitions per side or seconds, and is bodyweight or weighted. A workout belongs to a log day and is logged afterwards in a panel that saves by itself from the first edit (a routine that is only chosen is saved at "Done"), or set by set in the guided mode at `/areas/gym/guided/:routineId`, which has a rest timer and keeps the screen awake where the browser allows it. A day with at least three sets is a gym session. Workouts appear in the calendar under the automatic source "Workouts".

| Route                                                           | Purpose                                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET`, `POST /api/gym/exercises`                                | The exercises, built in first; add a custom exercise                                  |
| `PUT`, `DELETE /api/gym/exercises/:id`                          | Rename or delete a custom exercise; its kind and its deletion only while it is unused |
| `GET`, `POST /api/gym/routines`                                 | The routines in order; add a routine                                                  |
| `PUT /api/gym/routines/order`                                   | Reorder the routines                                                                  |
| `GET /api/gym/routines/:id/session`                             | The sets to offer for a routine: those of its last workout, otherwise its plan        |
| `PUT`, `DELETE /api/gym/routines/:id`                           | Replace or remove a routine; its workouts stay                                        |
| `GET /api/gym/days/:date`                                       | The workouts of a log day with their totals                                           |
| `GET /api/gym/overview?date=`                                   | Sessions of the week and target, recent workouts, best set and weekly volume          |
| `POST /api/gym/workouts`, `PUT`, `DELETE /api/gym/workouts/:id` | Log, replace or remove a workout                                                      |

The exercise figures are generated: `npm run figures -w @lifeos/web` rewrites the drawings in `apps/web/src/ui/GymFigure/figures` and the stylesheet `apps/web/src/style/figures/gym-figures.css` from `apps/web/scripts/gym-figures`. A test fails when the files differ from what the generator writes.

## Routines

The Routines page at `/routines` (ADR-0035, ADR-0038; `/plans` redirects, and the code, the tables and the API keep the name plan) holds what is done again and again. A routine is of one of two kinds: on fixed days (chosen weekdays, every week or every N weeks, with an optional time and an optional last day), or a frequency (a number of times in a week, in 2 to 4 weeks or in a month, on any days; for reading, series and running it may be counted in pages, books, episodes or kilometres instead of times). Its category is home, gym, running, reading, series or other. Its occurrences are planned, done, declined, postponed or missed; each time of a frequency is an occurrence of its own, which lands on the day it was done, and a missed one on the last day of its period. A synced run and a saved gym session validate an occurrence by themselves, logged pages and episodes advance an amount; everything else is marked by hand, and what is marked by hand wins.

A done occurrence earns 5 coins, an amount reached in a week 15 and in a month 40. A decline freezes the streak of a routine and a miss breaks it. Home routines feed the home upkeep of Health; the category other counts in no pillar. "Delete" archives a routine: it leaves the list and the calendar, what it counted stays in the statistics and in Health, and it can be restored. Changing a routine only changes what comes next.

| Route                                   | Purpose                                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET`, `POST /api/plans`                | The routines with their next occurrence, current period, streak and last occurrences; add one   |
| `GET /api/plans/presets`                | The four home tasks offered when creating a routine                                             |
| `POST /api/plans/preview`               | The next five dates a draft would create, or its next five periods; nothing is saved            |
| `PUT /api/plans/:id`                    | Change a routine; a new rhythm counts from today                                                |
| `PUT /api/plans/:id/status`             | `active`, `paused` or `archived`                                                                |
| `GET /api/plans/day?date=`              | The occurrences shown on a day, the periods that contain it, and the next occurrence            |
| `PUT /api/plans/:id/occurrences/:dueOn` | `done` (with `doneOn`), `decline`, `postpone` (with `to`), `miss` or `reset` for one occurrence |
| `GET /api/plans/statistics?weeks=`      | Rates, streaks, weekday and weekly counts and period results over 4, 12, 26 or 52 weeks         |

## Chart insights

Each chart of the Body, Sleep, Activity, Heart, Drinks and Gym pages shows one sentence in its header and one marker on the period it is about (ADR-0027): a record, then a streak on one side of the average, then a record week, otherwise the comparison with the average. The API writes the sentence from one year of history.

| Route                           | Purpose                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| `GET /api/insights/:area?date=` | The sentence of each chart of an area page, with its tone, its rule and its period |

## Learning

The Learning page at `/areas/learning` (ADR-0021) tracks series and books. Series come from TVmaze and books from Open Library, both without a key; only the API calls them, for a search, an addition or a refresh. What is added is stored with its episodes and cover, so the library works without network access. The findings on both services are in [docs/learning/external-catalogs.md](docs/learning/external-catalogs.md).

| Variable               | Purpose                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OPEN_LIBRARY_CONTACT` | Optional contact address sent to Open Library in the User-Agent, which raises its limit from 1 to 3 requests per second. Empty by default; never sent to TVmaze. |

| Route                                                  | Purpose                                                                                |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `GET /api/learning/series/search?q=`                   | Search TVmaze; 503 `catalog_unavailable` when it cannot be reached                     |
| `GET`, `POST /api/learning/series`                     | Library with progress; add a series with all its episodes and its poster               |
| `GET`, `PUT`, `DELETE /api/learning/series/:id`        | Detail, status, removal with its episodes, viewings and poster                         |
| `POST /api/learning/series/:id/refresh`                | Update the episode list from TVmaze, viewings untouched                                |
| `POST /api/learning/series/:id/viewings/next`          | Mark the episode after the latest viewing as watched                                   |
| `POST /api/learning/series/:id/viewings`               | Record a viewing of a chosen episode                                                   |
| `PUT`, `DELETE /api/learning/viewings/:id`             | Edit or delete a viewing                                                               |
| `GET /api/learning/books/search?q=&language=`          | Search Open Library, preferring the edition in the language                            |
| `GET`, `POST /api/learning/books`                      | Shelf; add a book from the catalog or entered by hand                                  |
| `GET`, `PUT`, `DELETE /api/learning/books/:id`         | Detail with pages read per day, description and status, removal                        |
| `PUT`, `DELETE /api/learning/books/:id/progress/:date` | Enter, edit or delete the current page of a log day                                    |
| `GET /api/learning/days/:date`                         | Episodes and pages of a day, the next episode per watched series, the books being read |
| `PUT /api/learning/books/:id/cover`                    | Replace the cover with an uploaded JPEG, PNG or WebP image of 2 MB at most             |
| `GET /api/learning/covers/:id`                         | A stored poster or cover                                                               |

A series stores the larger TVmaze poster, and the 210 × 295 one only when the larger cannot be fetched; refreshing a series replaces its poster. A book whose edition has no cover takes the cover of another edition of the same work. "Change cover" in the book panel uploads an image, shrunk in the browser to 1200 pixels on its longest side.

### Videos

A YouTube video watched in full is one entry of the "Videos" view (ADR-0037). Pasting a link shows a preview with an Add button; `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/` and `m.youtube.com` are accepted, extra parameters are ignored, and anything else is refused with its reason. Only the API asks YouTube, and only for that preview:

| Level                               | When                                                                                          | What is typed                           |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| YouTube Data API v3 (`videos.list`) | `YOUTUBE_API_KEY` is set and YouTube accepts it                                               | Nothing                                 |
| YouTube's public oEmbed endpoint    | No key, a refused key, a used-up quota, no answer in 5 seconds, or a video without a duration | The duration                            |
| Neither answers                     | No network, or details YouTube does not share                                                 | The title, the channel and the duration |

The preview says which case applies. The key travels in a request header, never in an address, and is never sent to the browser or written to a log. Thumbnails are loaded by the browser from `i.ytimg.com`. A video watched again is another entry. Entries are listed by date or grouped by channel (by the channel identifier when the Data API gave it, by name otherwise), and an entry opens a panel where its day and duration are edited, words are added and "Open on YouTube" opens the video in a new tab.

The weekly English total adds the video time of the ISO week to its series time, each viewing with English audio counting 40 minutes, against the goal `weeklyEnglishHours` (5 hours when empty, half an hour to 100 hours).

| Variable          | Purpose                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| `YOUTUBE_API_KEY` | Optional YouTube Data API v3 key. When set, the duration of a video is filled in automatically. Empty by default |

| Route                                           | Purpose                                                                                                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/learning/videos/preview?url=`         | The video of a pasted link with what YouTube gave and why something is to be typed, or why the link is refused, or that YouTube does not know the video         |
| `GET`, `POST /api/learning/videos`              | The entries, most recent first, with their channel key and number of words, and the channels with their number of videos, total time and last day; add an entry |
| `GET`, `PUT`, `DELETE /api/learning/videos/:id` | An entry with its words and its address on YouTube; edit its day and duration; remove it with the sightings of its words                                        |
| `GET /api/learning/english-week?date=`          | The series time, the video time, their total and the goal of the ISO week of a day                                                                              |

### Vocabulary

Words and expressions met in an episode, a book or a video are kept with the meaning that fitted the scene (ADR-0022). Typing a word looks it up: senses, examples and phonetics come from FreeDictionaryAPI.com (Wiktionary), the French of a sense from Wiktionary when it has one and otherwise from a machine translation of its definition, and the pronunciation from Wikimedia Commons. Only the API calls these services. A word is stored with its chosen sense, its phonetics and its pronunciation file, so the vocabulary works without network access, and every meaning can be written by hand. The findings on the services are in [docs/learning/dictionary-services.md](docs/learning/dictionary-services.md).

| Variable           | Purpose                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEEPL_API_KEY`    | Optional DeepL API key. When set, DeepL translates the definitions instead of MyMemory, in one request per lookup. Empty by default.           |
| `MYMEMORY_CONTACT` | Optional email address sent to MyMemory, which raises its allowance from 5000 to 50,000 characters a day. Empty by default; unused with DeepL. |

| Route                                                  | Purpose                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `GET /api/learning/vocabulary/lookup?term=`            | Senses with their French, phonetics and pronunciation address; 503 `dictionary_unavailable`             |
| `GET /api/learning/vocabulary/words/match?term=`       | The stored word with that term, whatever its case, spaces and apostrophes, or none                      |
| `GET`, `POST /api/learning/vocabulary/words`           | Words, filtered by `q`, `seriesId`, `season`, `episodeId`, `bookId` or `videoId` and sorted; add a word |
| `GET`, `DELETE /api/learning/vocabulary/words/:id`     | A word with its senses and sightings; removal with everything                                           |
| `POST /api/learning/vocabulary/words/:id/senses`       | Another meaning of a stored word, with where it was met                                                 |
| `PUT`, `DELETE /api/learning/vocabulary/senses/:id`    | Edit a sense; remove it with its sightings, and the word with its last sense                            |
| `POST /api/learning/vocabulary/senses/:id/sightings`   | The same meaning met again                                                                              |
| `PUT`, `DELETE /api/learning/vocabulary/sightings/:id` | Edit the day, line, context note and page of a sighting; delete a sighting                              |
| `GET /api/learning/pronunciations/:id`                 | A stored pronunciation file                                                                             |
| `GET /api/learning/series/:id/vocabulary`              | The words of a series by season and episode: each sighting with its word and sense                      |
| `GET /api/learning/books/:id/vocabulary`               | The words of a book by page, those without a page last                                                  |

Each series and each book has its own vocabulary page, at `/areas/learning/series/:id/vocabulary` and `/areas/learning/books/:id/vocabulary`. `?episode=` opens the series page on an episode.

## Files

The Files page at `/files` (ADR-0031) browses and manages one folder of the server: the network drive of the home. The API reaches it through the file system only. The credentials of the share stay in the operating system (Windows holds them for the share today, the Raspberry Pi will mount the disk itself); LifeOS never stores them and never asks for them.

| Variable             | Purpose                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FILES_ROOT`         | Absolute path of the folder: a UNC path on Windows such as `\\host\share`, a local path on Linux. Empty by default: Files then says "Files are not set up" and everything else runs. |
| `FILES_CACHE_PATH`   | Folder of the thumbnail cache, `.cache/files-thumbnails` in the repository by default. It must be outside `FILES_ROOT`, otherwise Files stays "not set up".                          |
| `FILES_CACHE_MAX_MB` | Size limit of that cache, 500 by default. The oldest thumbnails are removed first.                                                                                                   |

Every path sent by the browser is relative to `FILES_ROOT` and refused when it leaves it: `..`, absolute paths, drive letters, UNC prefixes, reserved Windows names, and links or junctions that point outside. When the drive does not answer within 5 seconds, Files says "The drive can't be reached" and answers at once for the next 10 seconds.

### The Files lock

LifeOS has no login, so Files has a password of its own, stored as a salted scrypt hash.

- It is set in Settings, section "Files". The first password can only be set from the computer that runs the API; changing it later asks for the current one and works from any device.
- Opening Files asks for it once. A correct password opens a session held by a cookie (`HttpOnly`, `SameSite=Strict`) that lasts until the browser is closed and at most 7 days on the server. "Lock now" ends it. The cookie is not `Secure` because LifeOS is served over HTTP on the local network; add it when LifeOS moves behind HTTPS.
- A wrong password is answered after one second. From the fifth wrong password in a row a device is refused for 30 seconds, then twice as long each time, up to 15 minutes; a correct password resets it. Failures are counted per device.
- Without a session every route under `/api/files` answers 401.
- A forgotten password is replaced on the server with `npm run files:reset-password`: it asks for the new password twice, ends every session and clears the waiting times. There is no reset from the browser.

The API reads the address of a device from the connection. When the connection comes from a trusted proxy, it reads the last entry of `X-Forwarded-For` instead, and it ignores that header from any other connection. `TRUSTED_PROXY` lists the addresses of the trusted proxies, separated by commas; empty, it means the machine itself (any loopback address), which is what the development server looks like, and the development server sends the header. In production `TRUSTED_PROXY` is the fixed address of the reverse proxy of the stack, which overwrites the header with the address it sees; no device is then the machine itself, so the first Files password is set on the server with the reset command (`docs/operations/raspberry-pi.md`, step 11).

### What Files does

- List, create a folder, upload, download, rename, move, copy and delete. An upload is one request per file, streamed to disk, 10 GB at most per file. Nothing is ever replaced: an upload, a copy, a move or a restore whose name is taken keeps both (`report (2).pdf`); a rename or a new folder with a taken name is refused.
- Delete moves an item to the folder `.lifeos-trash` at the root of the drive, with a small record of where it was. The Trash view restores it or deletes it for good.
- Dot files, `Thumbs.db`, `desktop.ini`, `$RECYCLE.BIN` and `System Volume Information` are hidden unless "Show hidden" is on; the trash folder is never listed.
- Search looks for a name on the whole drive, or in the current folder and below when "This folder" is chosen, for 5 seconds and 200 results at most.
- Previews open in the preview pane when it is shown, otherwise full screen: images, PDF, video, audio and text up to 1 MB; anything else shows its name, size, date and "Download". Thumbnails of JPEG, PNG, WebP, GIF, AVIF and TIFF pictures of 64 MB at most are made on first view and kept in the cache folder; a changed picture gets a new one.
- The page is laid out as a file explorer: one click opens a folder or a file, a check box selects, and cut, copy and paste work between folders. Folders pinned to "Quick access" are stored by LifeOS, so they are the same in every browser; the view, the column widths and the panes are kept per browser.

| Route                                             | Purpose                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /api/files-lock`                             | Whether the drive is set up, a password is set and this browser is unlocked             |
| `PUT /api/files-lock/password`                    | Set the first password (from the server itself) or change it                            |
| `POST`, `DELETE /api/files-lock/session`          | Unlock with the password; lock now                                                      |
| `GET /api/files/entries?path=&hidden=`            | The entries of a folder and the free space of the drive                                 |
| `GET /api/files/folders?path=&hidden=`            | The names of the folders of a folder, for the folder tree                               |
| `GET`, `POST /api/files/quick-access`             | The folders pinned to Quick access; pin a folder                                        |
| `PUT /api/files/quick-access/order`               | Reorder the pinned folders                                                              |
| `DELETE /api/files/quick-access/:id`              | Unpin a folder                                                                          |
| `GET /api/files/search?path=&q=&hidden=`          | Names that contain `q` in the folder and below                                          |
| `GET /api/files/content?path=&download=`          | A file, streamed, with range requests                                                   |
| `PUT /api/files/content?path=&name=`              | Upload one file into a folder; the body is the file, sent as `application/octet-stream` |
| `GET /api/files/thumbnail?path=`                  | The thumbnail of a picture                                                              |
| `GET /api/files/text?path=`                       | The text of a file of 1 MB at most                                                      |
| `POST /api/files/folders`, `/rename`              | Create a folder; rename an item                                                         |
| `POST /api/files/move`, `/copy`                   | Move or copy items into a folder                                                        |
| `POST /api/files/trash`                           | Move items to the trash                                                                 |
| `GET /api/files/trash`                            | The items of the trash                                                                  |
| `POST /api/files/trash/restore`                   | Put items back                                                                          |
| `DELETE /api/files/trash/:id`, `/api/files/trash` | Delete one item for good; empty the trash                                               |

## Production

LifeOS runs on the Raspberry Pi from container images built by GitHub Actions for every version (ADR-0032). The Pi pulls them; it never builds. From version 0.2.0 on, new versions are announced in LifeOS with their notes, and installed or undone from Settings → Versions; Settings → System status says whether everything is fine (ADR-0033).

| Document                                        | Content                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Releases](docs/operations/releases.md)         | Branches, pull requests, the checks, `npm run release` and the tag                                      |
| [GitHub setup](docs/operations/github-setup.md) | Actions, the protection of `main`, the packages and the read-only token of the Pi                       |
| [Raspberry Pi](docs/operations/raspberry-pi.md) | First install, the one-time upgrade to 0.2.0, every day, backups and restore, the command-line fallback |

| File                                      | Content                                                                                                                                                                                                                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `infra/Dockerfile`                        | The images `api` (Node, the API), `web` (nginx: the web app and the reverse proxy), `tools` (PostgreSQL client and Node: migrations, backups, restore, import, Files password) and `updater` (Node with the Docker CLI and Compose: installs and undoes versions; carries the stack definition) |
| `infra/compose.prod.yaml`                 | The production stack: proxy on port 80, API, PostgreSQL, migrations at start, daily backups, the updater                                                                                                                                                                                        |
| `infra/stack.json`                        | What the updater checks for health, runs once and stops for a restore; it travels with `compose.prod.yaml` in the image `lifeos-updater`                                                                                                                                                        |
| `infra/updater/install-updater.sh`        | The one-time installation of the updater on the Pi (upgrade to 0.2.0)                                                                                                                                                                                                                           |
| `infra/.env.production.example`           | The settings of the stack, to copy to the Pi as `.env.production`                                                                                                                                                                                                                               |
| `.github/workflows/ci.yml`, `release.yml` | The checks of every pull request and push to `main`; the images and the GitHub Release of a tag                                                                                                                                                                                                 |

### Fresh start

Settings → General ends with "Fresh start" (ADR-0034): it deletes the chosen categories of statistics (drinks and alcohol, outings, gym sessions, mood, energy and memos, milestones, the history of the routines), counts the score and the streaks from today and the restarted milestones from tomorrow, and gives every missing weight day up to today's weight an estimated weight, shown as estimated. Garmin data, the library, calendars, gym routines, routines, goals, the weight history and the settings are always kept. A backup of kind `pre-reset` is taken first, and the fresh start can be undone for 7 days from the same section. Both are done by the updater, so a fresh start is refused where LifeOS runs without it, as in development.

| Route                         | Purpose                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `GET /api/fresh-start`        | Whether a fresh start is possible, the tracking start date, the last reset and its undo   |
| `POST /api/fresh-start/reset` | Reset the chosen categories, with today's weight, the word `RESET` and the Files password |
| `POST /api/fresh-start/undo`  | Undo the last reset within 7 days, with the Files password                                |

### Backups

A backup is a folder named after its UTC time and its kind (`lifeos-2026-11-24T02-30-00Z-daily`) holding `database.sql.gz` (a plain dump, compressed), `overrides.tar.gz` when the configuration or artwork is overridden, and `manifest.json` (version, migration level, sizes). Daily backups are kept by the rule 7 daily, 4 weekly and 12 monthly; the 10 latest manual backups, the 10 latest taken before a migration, the 10 latest taken before an update and the 5 latest taken before a fresh start are kept apart. A restore loads the backup into a new database, compares the row count of every table with the dump, then swaps the names; the database it replaces is kept unless its name ends with `_test` or it held no table. With `--production`, a backup of the database is taken first, and the restore stops if it fails. On the development PC these commands run `pg_dump` and `psql` inside the development database container.

### Settings of the API

| Variable                                                 | Purpose                                                                                                                                                    |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRUSTED_PROXY`                                          | Addresses of the proxies whose `X-Forwarded-For` is read (see "The Files lock"). Empty by default: the machine itself                                      |
| `BACKUPS_PATH`                                           | Folder of the backups that Settings → About reads; `backups` in the repository by default                                                                  |
| `UPDATES_PATH`                                           | Folder of the releases token and the update settings; `.cache/updates` by default                                                                          |
| `UPDATER_URL`, `UPDATER_SECRET_FILE`                     | Where the updater answers and the file of the secret it shares with the API; empty in development, where nothing is installed from LifeOS                  |
| `LIFEOS_RELEASES_REPOSITORY`, `LIFEOS_RELEASES_API_URL`  | The repository whose releases are read (set in the image) and the GitHub API address (`https://api.github.com` by default)                                 |
| `OVERRIDES_PATH`                                         | Folder whose `config/achievements.json`, `config/missions.json` and `artwork/` replace those of the repository or the image when present. Empty by default |
| `LIFEOS_VERSION`, `LIFEOS_RELEASE_DATE`, `LIFEOS_COMMIT` | Set in the images; in development the version comes from `package.json`                                                                                    |

## Documentation

- [Architecture](docs/architecture.md)
- [Operations](docs/operations/)
- [Decisions](docs/decisions/)
- [Specifications](docs/specs/)
- [Reports](docs/reports/)
- [Ideas backlog](docs/ideas.md)
- [Visual reference](docs/design/visual-reference.md)

## Credits

The third-party icons, font and recorded data, with their licences, are listed in [Credits](docs/credits.md).
