# Report 0058 — Dawarich, part 1: reading the road data

## Status

Done. Every acceptance criterion is met and every check passes. The API now reads road data from Dawarich 1.23.0 and answers it at `GET /api/road/day/:date`, with the states `ready`, `empty`, `not_configured` and `unavailable`. There is no interface change. `lifeos` and `lifeos_preview` were not touched, `.env` was never opened or printed, port 4000 was never queried, and no git or gh command was run.

Please read two things first:

- **One Dawarich setting matters for exact figures.** By default Dawarich 1.23.0 does not split tracks at midnight, and its compose file sets the time zone to `Europe/London`. LifeOS handles both: a drive across midnight is shared between the two days in proportion to its time. Still, the runbook recommends turning "split tracks at midnight" on and setting `TIME_ZONE=Europe/Brussels` in Dawarich, so that its monthly statistics, which make up the past months of the year, count the same days as LifeOS.
- **Privacy zones are not applied.** Dawarich applies them to the points, tracks and visits answers only when a request asks with `mask_privacy_zones=true`. LifeOS does not ask, so it receives the data whole (see "Privacy zones"). If you want those zones applied in LifeOS too, that is one parameter: see Proposal 1.

## Checks

All of these ran on 14 December 2026, after the last code change, except where a line says otherwise.

| Check | Result |
| --- | --- |
| `npm run build` | Passes. Nothing was listening on 3000, 4000, 4100, 5173 or 5174 before it ran |
| `npm run lint` | Passes |
| `npm run format:check` | Passes |
| `npm run test` | Passes. Contracts: 29 files, 465 tests (451 before). API: 290 files, 4530 passed and 2 skipped (4406 and 2 skipped before). Web: 190 files, 3607 tests. Updater: 12 files, 202 tests. Release tool: 1 file, 23 tests |
| `npm run test:integration` | Passes: 37 files, 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Type check | `tsc --noEmit` of `apps/api`, specs and test helpers included: 0 errors |
| Live run | The built API on port 4100, three times: demo source, Dawarich at a closed local port, no settings. See "Live run" |

The 2 skipped API tests are the Files tests that only run on a POSIX system or a case-sensitive drive. They were skipped before this task too.

After the full runs I made one last change: in a demo test, the Brussels reference became a southern-hemisphere check (see "Data safety"). That spec was linted, type-checked, formatted and run again (7 of 7 pass).

## Acceptance criteria

1. **The plan states each Dawarich fact with its source in the 1.23.0 documentation or code.** It did. Each fact is repeated below with its file at the tag, and with line numbers where the decisions asked for them ("Dawarich 1.23.0, as read").
2. **The route answers every state, with tests on the fake source and on fixtures, and with no real place or coordinate near you anywhere.**
   - `interface/road/road.controller.spec.ts` runs the whole Nest application. It covers `ready` on the fixtures and on the demo source, `empty`, `not_configured` and `unavailable`, plus 400 for a future or malformed date.
   - `application/road/get-road-day.spec.ts` covers every state on the scripted fake source.
   - `infrastructure/dawarich/dawarich-road-day.spec.ts` computes a whole day from the fixtures.
   - Every place and coordinate is in or around Christchurch, New Zealand. A scan of the new files finds no latitude in Belgium's range.
3. **The key and coordinates never appear in logs (tested).**
   - `infrastructure/dawarich/dawarich-privacy.spec.ts` makes each of the four calls fail in seven ways: 401 with and without a body quoting the key, the blocked-host page, a 403 quoting the address and a coordinate, 500, an unreadable body, and a time-out. It also cuts the network. Each time it checks the warnings and the answer against the key, the address, every fixture coordinate, every place name and every city.
   - `dawarich-client.spec.ts` checks that no report repeats the key or the address, even when Dawarich's answer or the network error quotes them.
   - The live run found neither the key nor the address in the API log.
4. **Build, lint, format:check, test and test:integration pass.** See "Checks".

## Dawarich 1.23.0, as read

Source: the repository `Freika/dawarich` at the tag `1.23.0` (released on 15 November 2026), read from `https://raw.githubusercontent.com/Freika/dawarich/1.23.0/<path>`, and the documentation at `https://dawarich.app/docs/api/dawarich-api/`. Line numbers were counted twice, independently, on the raw files. Newer versions exist (1.24.0, 1.25.0); this task stays on 1.23.0.

| Fact | Source |
| --- | --- |
| The key is read as `params[:api_key] \|\| extract_bearer_token`: both are accepted, and the parameter wins | `app/controllers/api_controller.rb` L162; the Bearer pattern `/\ABearer\s+(\S+)\z/i` at L167 |
| A missing or wrong key is answered `401` with no body | `api_controller.rb`, `authenticate_api_key` (`head :unauthorized`) |
| The documentation lists both an `api_key` query parameter and `bearer_auth` | `swagger/v1/swagger.yaml`, `securitySchemes`; dawarich.app, API v1 |
| `GET /api/v1/tracks` answers GeoJSON. Each feature has `start_at`, `end_at`, `distance` in metres (L70 `distance: track.distance.to_i`) and `duration` in seconds (L72). The date filter applies only when both bounds are given (`Time.zone.parse`), and keeps the tracks that overlap the range. Pages of 500, with `X-Total-Pages` | `app/serializers/tracks/geojson_serializer.rb`; `app/queries/tracks/index_query.rb`; `app/controllers/api/v1/tracks_controller.rb` |
| `GET /api/v1/points` takes `start_at` and `end_at`, where digits mean Unix seconds and an unreadable value silently becomes "now". It also takes `order`, `page`, and `per_page` up to `MAX_PER_PAGE = 10_000` (L7). The answer has `X-Current-Page` and `X-Total-Pages`, and anomalies are left out | `app/controllers/api/v1/points_controller.rb`; `app/controllers/concerns/safe_timestamp_parser.rb` |
| A point carries `latitude` and `longitude` as strings, `timestamp` in Unix seconds, `track_id`, `city` and `country_name` | `app/serializers/api/point_serializer.rb` |
| `GET /api/v1/visits` filters on `started_at` within the range and answers a bare array. Declined and deleted visits are left out: `scope :active` (L37) is used through `scoped_visits` | `app/services/visits/find_in_time.rb`; `app/models/visit.rb` L37; `app/models/concerns/plan_scopable.rb` |
| A visit carries `name: visit.display_name` (L18), `custom_name: visit.name` (L19), `location_label` (L20), `display_name` (L21) and `place: serialize_place` (L26) | `app/serializers/api/visit_serializer.rb` |
| `place` is `null` for a visit with neither a place nor an area (`return serialize_area if visit.place.nil?` L35, `return unless visit.area` L48). An area without a place gives a hash with `id: nil`. This null place came in 1.18.0: "Breaking: a Visit's `place` is `null` when the visit has no Place or Area" | `visit_serializer.rb`; `CHANGELOG.md`, 1.18.0, "For developers" |
| `display_name` is the visit's name, then the place's name, then `location_label`, then the area's name, then `DEFAULT_NAME` (L88–90; `DEFAULT_NAME = 'Unknown Location'` L4). A suggested place is named `'Suggested place'` | `app/models/visit.rb`; `app/models/place.rb` L11 |
| `status` is `suggested`, `confirmed` or `declined` (L31). `duration` is in minutes | `app/models/visit.rb`; `app/services/visits/create.rb` |
| `GET /api/v1/stats` gives `yearlyStats[]` with `year`, `totalDistanceKm` and `monthlyDistanceKm.{january…december}`. Distances are stored in metres and divided by 1000 as integers (L26, L50, L65), so they are whole kilometres, always km | `app/serializers/stats_serializer.rb` |
| The statistics are recalculated every hour (`0 */1 * * *`), grouped by day in the user's time zone | `config/schedule.yml`; `app/queries/stats/daily_distance_query.rb` |
| Tracks split at midnight only when `split_tracks_at_midnight` is on, and it is off by default (L29). The time zone defaults to `ENV.fetch('TIME_ZONE', 'UTC')` (L83), and the compose file sets `TIME_ZONE` to `Europe/London` | `app/services/tracks/day_boundary.rb`; `app/services/users/safe_settings.rb`; `docker/docker-compose.yml` |
| A new drive becomes a track about 45 seconds after its first point (`DEBOUNCE_DELAY = 45.seconds`, L24) | `app/services/tracks/realtime_debouncer.rb` |
| `/api/v1/countries/visited_cities` counts a city only after `min_minutes_spent_in_city`, 60 minutes by default (L78), so it never lists a city driven through. LifeOS does not use it | `app/services/countries_and_cities.rb`; `safe_settings.rb` |
| Dawarich refuses host names that are not in `APPLICATION_HOSTS`, except on `/api/v1/health` (L106–107). The compose file lists `localhost,::1,127.0.0.1` | `config/environments/production.rb`; `docker/docker-compose.yml` |
| The app listens on 3000 in its container and publishes `${DAWARICH_APP_PORT:-3000}:3000`. `GET /api/v1/health` needs no key | `docker/docker-compose.yml`; `app/controllers/api/v1/health_controller.rb` |

### Privacy zones

Masking applies to an API read only when the request passes `mask_privacy_zones=true`. `map_read_masked?` casts that parameter (`api_controller.rb` L122–124), and `map_read_masker` returns a masker that hides nothing otherwise (L126–129). Changelog, 1.18.0: "Add `mask_privacy_zones=true` to a read request to get results with privacy zones applied". When it is asked for:

- **Points.** Points inside a zone are left out, not moved: `points_controller.rb` L35, and `mask_points` in `app/services/maps/privacy_zone_masker.rb` L24–26.
- **Tracks.** The geometry is clipped, and a track wholly inside a zone is dropped: `tracks_controller.rb` L11, `privacy_zone_masker.rb` L71–75, and `app/services/maps/privacy_zone_track_masker.rb` L18 (`next if geometry.nil?`). `distance` and `duration` are not recomputed: the serializer's L70 and L72 stand.
- **Visits.** Visits at a place inside a zone are left out, and nothing about the others is altered: `visits_controller.rb` L11–12, `mask_visits` in `privacy_zone_masker.rb` L52–61.

LifeOS never passes the parameter, so nothing is hidden from it. It shows whatever Dawarich returns and never rebuilds anything. A line that stops short of a stop is drawn as it is: the fixture day ends its morning drive at `-43.55603, 172.67702`, about 600 m before the depot visit at `-43.55301, 172.68342`, and the test checks the line ends there.

## What was built

### Configuration and access (Part A)

- **The settings.** `DAWARICH_URL` and `DAWARICH_API_KEY` are read by the API only, in `interface/configuration/road-configuration`.
  - The address must be `http` or `https`, with no user, password, query or fragment; its trailing slashes are removed.
  - The key must be at most 120 plain characters, with no space.
  - A refusal stops the API at start and names the setting, never its value, as `YOUTUBE_API_KEY` does.
  - The third setting, `ROAD_DATA_SOURCE` (`dawarich` by default, or `demo`), is refused when `NODE_ENV` is `production` (decision 5).
- **Where they are set.** They were added to `infra/compose.prod.yaml` (on `api`), `.env.example` (with `ROAD_DATA_SOURCE`), `infra/.env.production.example` and the runbook (table of step 4, and the new section "Dawarich").
- **The runbook.** It covers how to set the values, and how the `api` container reaches the port Dawarich publishes through the address of the Pi, with no shared network. It describes the `APPLICATION_HOSTS` check (403) and a port published on `127.0.0.1` only, with read-only commands to check both. It has the table of states and what to do, and the two recommended Dawarich settings, saying LifeOS works either way (decision 9).
- **The key.** It goes to Dawarich only in `Authorization: Bearer`. It is never in an address, a log, an error, an answer or the web app. No address is ever logged either.
- **The preview.** `DAWARICH_URL` and `DAWARICH_API_KEY` are among its cleared variables, and it sets `ROAD_DATA_SOURCE=demo`.

### Source and computations (Part B)

- **Port** (`application/road/road-source`). `RoadSource` reads drives, positions, visits and the year statistics. Each is answered as a value or a failure: `unreachable`, `timed_out`, `key_refused`, `refused`, `server_error` or `unexpected_response`. `RoadAccess` is either configured with a source or not.
- **Client** (`infrastructure/dawarich`):
  - `dawarich-http`: the Bearer header, an 8-second time-out per request, `X-Total-Pages`, and a failure detail built from the status alone, such as "answered 401".
  - `dawarich-readers`: an item it cannot read is skipped; an answer of the wrong shape is a failure.
  - `DawarichClient`:
    - tracks in ISO 8601, pages of 500;
    - points in Unix seconds, oldest first, pages of 10,000;
    - visits;
    - statistics;
    - at most ten pages per call.
- **Computations** (`domain/road`). Which figures are Dawarich's own and which LifeOS computes:

| Figure | How |
| --- | --- |
| The day | 00:00 to 24:00 in Europe/Brussels, 23 or 25 hours on clock-change days (decision 1) |
| Distance and time on the road of a day | **Dawarich's** `distance` and `duration` of each track, counted by its share of time within the day. A track inside the day counts whole; a track across midnight is shared. `drives` is the number of tracks in the day |
| The week by day | The same rule for each day of the ISO week, from one tracks call over the week |
| The month | The sum of the day-split figures over the calendar month, distance and duration, from one tracks call over the month (decision 3) |
| The year | **Dawarich's statistics** for the months before the current one (whole km), plus the computed current month, so the day, the week, the month and the year agree and the current month is live. A past year comes from Dawarich's statistics alone (decision 3) |
| The day's track | **Dawarich's points**: a new line when the track changes or after a gap of more than 10 minutes, rounded to 5 decimals, repeats removed, simplified by Ramer–Douglas–Peucker importances to at most 600 points for the day, both ends of every line kept |
| Stops | **Dawarich's visits**, suggested and confirmed, a visit without a place kept, in order of arrival (decision 2). `named` means the visit has a place. The name is `display_name`; for a visit without a place, `location_label`, then nothing; the default names are replaced by `location_label`, then nothing. The position is the place's, otherwise the visit's `center`, otherwise the area's |
| Cities | **Dawarich's** reverse-geocoded `city` and `country_name` of the day's points, each once, in the order first passed |

- **Cache** (`application/road/cached-road-source`). In memory only:
  - a range that has ended: 6 hours;
  - a range that holds the present moment: 1 minute;
  - the statistics: 5 minutes;
  - a failure: 30 seconds.

  It keeps 300 answers at most and drops the oldest first. Identical calls in flight share one request. A failed call writes one warning; a cached failure writes none.

### Route and contract (Part C)

- **The route.** `GET /api/road/day/:date` (`interface/road`). The date must be a calendar date, not in the future; otherwise 400 `validation_failed`. Every state is a 200, and `unavailable` is all or nothing (decision 8).
- **The contract.** `packages/contracts/src/road/road.ts`, one strict shape per state:
  - `ready`: `day {distanceMeters, durationSeconds, drives}`, `track {lines: [[lat, lon], …][]}` (at most 600 points, enforced by the schema), `stops [{name, named, arrivedAt, leftAt, latitude, longitude}]`, `cities [{name, country}]`, `week {isoWeek, days ×7}`, `month {month, distanceMeters, durationSeconds}`, `year {year, distanceMeters}`, `source`;
  - `empty`: `source`, `week`, `month`, `year` (decision 6);
  - `not_configured`;
  - `unavailable` with `reason` only.
- **Logging.** One line at start says which setting is missing, or that the demo source is in use. Each failed call is a warning under `RoadData`, such as `Dawarich tracks: answered 401`.

### Demo and fake source (Part D)

- **The demo source.** `infrastructure/road/demo-road-source` is fictional, in Christchurch, New Zealand (decision 7):
  - weekdays from a home in Halswell to "Harbourline Depot";
  - some middays at "Riverbend Site" (Rangiora, by way of Kaiapoi) or "Southgate Charging Hub";
  - some Fridays home by the charging hub;
  - most Saturdays to Lincoln by way of Rolleston, with a stop without a place;
  - most Sundays empty.

  It is the same for the same date, cut at the current moment, two years of history, with statistics in whole kilometres. A working day is 55 to 80 km in 3 to 5 drives.
- **The fake sources.** `test/scripted-road-source` is the scripted source of the use-case tests. `test/dawarich-server` serves the fixtures through the existing fake HTTP server, which can now send response headers.
- **The fixtures.** `test/dawarich-fixtures` holds fictional answers shaped like 1.23.0:
  - four tracks, one crossing midnight;
  - the points of 11 December, including one without coordinates, one without a city, and a morning line that stops short of its visit (decision 4);
  - four visits: a confirmed place, a suggested named place, a place with the default name, and a visit without a place;
  - the statistics;
  - Rails' "Blocked hosts" page.

### Documentation

- `docs/architecture.md` has the new section "Road data" (layers and route).
- `docs/features.md` has "Road data" (settings and route).
- `docs/development.md` explains the preview's demo road data.
- `docs/operations/raspberry-pi.md` has the new section "Dawarich" and the row in step 4.
- `docs/README.md` lists ADR-0040.
- ADR-0040 is recorded verbatim. The spec is saved verbatim with the approval appended, as for Task 0056.

## Live run

The built API (`apps/api/dist`) ran on port 4100 with every outbound setting empty: Garmin key and sync off, YouTube, DeepL, MyMemory, the Open Library contact, releases, updater and `FILES_ROOT`. Outbound HTTP went through the closed proxy `127.0.0.1:9`, and only loopback bypassed it.

The database address pointed to a closed port, printed as `Database target: host 127.0.0.1:1 (closed port), no database`, so no database could be read or written (see "Data safety"). The API started and reported the database down. The milestones engine logged that it could not update, as expected without a database.

| Run | Results |
| --- | --- |
| `ROAD_DATA_SOURCE=demo` | Start line `ROAD_DATA_SOURCE is demo: road data comes from the fictional demo source`. Friday 11 December: `ready`, 54,748 m, 4,003 s, 5 drives, lines of 36, 45, 51, 47 and 24 points, stops at Harbourline Depot and Southgate Charging Hub, week W50 of 79, 46, 79, 20, 55, 35 and 0 km, month 613,740 m, year 14,187,740 m. Monday 14 December (today): `ready`, the rest of the week at 0. Sunday 13 December: `empty`, with the month. 15 December (tomorrow) and 2026-12-32 (no such day): 400. First answer in 50 ms, then 4 ms |
| Dawarich at `http://127.0.0.1:9` (closed), fake key | `{"state":"unavailable","date":"2026-12-11","reason":"unreachable"}`. Five warnings, such as `Dawarich tracks: could not be reached`. A second request was served from the failure cache, with no new warning. The key appears 0 times in the log, and the address 0 times |
| No settings | Start line `DAWARICH_URL and DAWARICH_API_KEY are not set: road data is not shown`. `{"state":"not_configured","date":"2026-12-11"}` |

No screenshots: the task changes no interface.

## Tests added or changed

- **Contracts.** `road/road.spec.ts`, 14 tests: every state, the 600-point bound, refusals.
- **Domain** (`domain/road`), 39 tests:
  - periods: the Brussels day, 23 and 25 hours, the week, the month;
  - drives: within a day, across midnight, a zero-length drive, week totals;
  - track lines: order, rounding, gaps, track changes, points without a track;
  - simplification: under and over the bound, both ends kept, a corner kept, deterministic, more lines than the bound;
  - stops: the naming rules, defaults, order;
  - cities, the year, coordinates.
- **Application.** 21 tests: the cache (every lifetime, warnings, shared in-flight calls, size) and `GetRoadDay` (every state, the year rules, the calls made, refused dates).
- **Infrastructure.** 41 tests:
  - client: exact addresses, Bearer only, the readers, pages, the ten-page limit, every failure, no key or address repeated;
  - privacy: every call times every failure, nothing private in warnings or answers;
  - a whole day from the fixtures;
  - the demo: deterministic, around Christchurch, empty Sundays, cut at now, statistics, the factory.
- **Interface.** 22 tests: the configuration (9), the controller (11: every state, refusals, start lines), the contract agreement (2), plus the preview environment (1 more test, and the list of cleared variables updated).
- **Changed test helpers.**
  - `test/fake-catalog-server.ts`: a reply may carry headers.
  - `test/start-test-api.ts`: overrides the road configuration and access, `UNCONFIGURED_ROAD` by default.

## Deviations

1. **The demo source ships in the API image.** The preview runs the API from its sources, so the demo source lives in `apps/api/src/infrastructure/road` and compiles into `dist`. It stays inert there: `ROAD_DATA_SOURCE=demo` stops the API at start when `NODE_ENV=production`, which the image sets. The fixtures and the test helpers are not in any image. This is the arrangement approved in decision 5; it is listed because the demo data of Task 0042 lives outside the images.
2. **A third setting, `ROAD_DATA_SOURCE`.** It was approved in decision 5. It is in `.env.example`, but not in the production example or the compose file.
3. **A visit with only a legacy area counts as `named: false`.** Its `place` hash has `id: nil` (`visit_serializer.rb` L48–56), so it is treated as a visit without a place: its name is the location label, its position the visit's center, then the area's. This is the conservative reading of "named: true when the visit has a place". Areas are deprecated in favour of places in Dawarich.
4. **Unreadable items are skipped.** A track, point or visit that cannot be read is left out, rather than failing the whole day. An answer of the wrong shape still makes the day `unavailable`.
5. **No integration spec was added.** The route uses no database, so its Nest-level tests run in the unit suite (`road.controller.spec.ts`, on the whole `AppModule`). `test:integration` was run and passes unchanged.
6. **Dawarich's area-only fallback position.** For a visit without a place or center, the position comes from the area hash when there is one. Dawarich 1.19.0 added `center` for visits without a place, so this fallback rarely applies.

## Prerequisites reported

None stopped the task:

- Dawarich 1.23.0 exists (15 November 2026). 1.24.0 and 1.25.0 are newer.
- Tracks are not split at midnight by default.
- The compose file sets `Europe/London`.
- `APPLICATION_HOSTS` refuses other host names.
- Visits are detected from recorded points. With the GPS off on arrival, whether a stop appears as a visit depends on how Dawarich bridges the gap in recording, which I could not check against your installation. The fixtures cover a line that stops short of its visit.

## Data safety and outside services

- **`lifeos`.** No command was aimed at it. The only database writes were those of `npm run test:integration`, whose printed target was `127.0.0.1:5432 lifeos_test`.
- **`lifeos_preview`.** Not touched.
- **`.env`.** Never opened or printed. My first launcher for the live run parsed `.env` to derive the test database address; it was refused before running, and rightly so. The launcher I used instead reads nothing of `.env` and points the API at a closed port. The API's own start-up code may load `.env`, but every value my launcher sets, including the empty outbound settings, wins over it.
- **Port 4000.** Never queried. Ports were only checked in the system's list of listeners; nothing listened on 3000, 4000, 4100, 5173 or 5174 before the build or at the end.
- **Outside services.** No outside service was reached:
  - the fixtures are served by the fake HTTP server;
  - the unit tests replace every outbound port;
  - the live API had every outbound setting empty and its HTTP behind the closed proxy;
  - its one "Dawarich" was a closed local port.

  The only outside requests of the task were the reads of Dawarich's public source and documentation on GitHub and dawarich.app, made by fetch agents, without any key or personal detail.
- **No real place near you.**
  - Every coordinate in the code, fixtures and docs is in or around Christchurch, New Zealand. The runbook uses `<pi-address>`, and the tests use `dawarich.test`, `pi.example.test` and the documentation range `192.0.2.10`.
  - A demo test used Brussels' city centre to prove the distance from Belgium. I replaced it with a southern-hemisphere check, so no Belgian coordinate remains.
- **What is left running.** Nothing of mine: my three API instances were stopped and port 4100 is free. Docker Desktop and the local database container were already running and are untouched.

## Not done, by design

- Any interface, the map provider and the Atlas view "On the road" (Task 0059).
- Writing to Dawarich; any version change.
- `CHANGELOG.md` is written at release time from the reports, as for earlier tasks.

## Proposals for later specs

1. **Privacy zones in LifeOS.** Adding `mask_privacy_zones=true` to the points, tracks and visits requests would hide in LifeOS what your Dawarich privacy zones hide on your map. Track distance and duration would still be Dawarich's unmasked figures, per `geojson_serializer.rb` L70 and L72.
2. **A version check.** Dawarich sends `X-Dawarich-Version` with every API answer (`ApiController#set_version_header`). The API could warn once when it is not 1.23.x, before a later Dawarich changes an answer.
3. **Dawarich in the architecture diagram.** `docs/images/architecture.svg` does not show Dawarich among the outside services yet.

## Files

Added:

- `packages/contracts/src/road/road.ts`, `road.spec.ts`
- `apps/api/src/domain/road/`: `road-periods.ts`, `coordinates.ts`, `drives.ts`, `track-lines.ts`, `track-simplification.ts`, `road-stops.ts`, `road-cities.ts`, `road-year.ts`, and a spec for each
- `apps/api/src/application/road/`: `road-source.ts`, `cached-road-source.ts` and spec, `get-road-day.ts` and spec
- `apps/api/src/infrastructure/dawarich/`: `dawarich-http.ts`, `dawarich-readers.ts`, `dawarich-client.ts`, `dawarich-client.spec.ts`, `dawarich-privacy.spec.ts`, `dawarich-road-day.spec.ts`
- `apps/api/src/infrastructure/road/`: `demo-road-map.ts`, `demo-road-days.ts`, `demo-road-source.ts`, `demo-road-source.spec.ts`, `create-road-source.ts`
- `apps/api/src/interface/configuration/road-configuration.ts` and spec
- `apps/api/src/interface/road/`: `road-access.ts`, `road.module.ts`, `road.controller.ts`, `road.controller.spec.ts`, `road-response.ts`
- `apps/api/src/interface/road-contracts-agreement.spec.ts`
- `apps/api/test/scripted-road-source.ts`, `apps/api/test/dawarich-server.ts`
- `apps/api/test/dawarich-fixtures/`: `tracks-december.json`, `points-2026-12-11.json`, `visits-2026-12-11.json`, `stats.json`, `blocked-host.html`
- `docs/specs/0058-dawarich-data.md`, `docs/decisions/ADR-0040-road-data-from-dawarich.md`, this report

Changed:

- `packages/contracts/src/index.ts` (road exports)
- `apps/api/src/interface/app.module.ts` (`RoadModule`), `apps/api/src/interface/configuration/configuration.module.ts` (`ROAD_CONFIGURATION`)
- `apps/api/test/fake-catalog-server.ts` (reply headers), `apps/api/test/start-test-api.ts` (road overrides)
- `apps/api/scripts/preview/preview-environment.ts` and its spec
- `infra/compose.prod.yaml`, `.env.example`, `infra/.env.production.example`
- `docs/architecture.md`, `docs/features.md`, `docs/development.md`, `docs/operations/raspberry-pi.md`, `docs/README.md`

Removed: `docs/reports/0058-progress.md`, folded into this report.
