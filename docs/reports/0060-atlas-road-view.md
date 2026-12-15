# Report 0060 — Atlas "On the road" view

## Status

Done. Every acceptance criterion is met and every check passes. Today in Atlas now shows "On the road" under Weekly targets: the day's track on a real map, the figures, the stops, the week, the month and the year. The map background comes from one file on the Raspberry Pi, and the browser asks nobody else.

Please read two things first:

- **The map file must be installed by you on the Pi.** Until then the block works, with the track on a plain background and "Map background not installed". The steps are in `docs/operations/raspberry-pi.md`, "The map background". I checked the options of those commands against the tool's source, but I did not run them as containers.
- **The Atlas thumbnail shows the map on the right, under the rows; the block is in the main column,** as the spec asks. The thumbnail is unchanged, as decided.

## Checks

All ran on 15 December 2026, after the last code change.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass. Nothing was listening on 3000, 4000, 4100, 5173 or 5174 before |
| `npm run test` | Passes. Contracts: 480 tests (465 before). API: 4585 passed, 2 skipped (4530 and 2 before). Web: 3686 (3630 before). Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 407 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | Built API on 4100, web on 5174, headless Edge. See "Live run" |

The 2 skipped API tests are the Files tests that need a POSIX system or a case-sensitive drive, as before.

## Acceptance criteria

1. **Every state is tested and shown.** Ready, empty, not configured, unavailable and loading each have a test in `atlas-road-today.test.tsx` and a screenshot. The demo source cannot be unavailable or unconfigured: those two used a closed local address and empty settings.
2. **Screenshots.** Ready at 1920 (default and dark), 1440 and 390, empty at 1920, and a ready day without a map file.
3. **No real place near you, no outside request.** A scan of the changed files finds no latitude between 49 and 52. The browser runs blocked and listed every request that was not local: the list was empty each time.
4. **Every colour and size comes from tokens.** The stylesheet guard passes, and a test checks that the map style uses the map tokens and no other colour.
5. **Build, lint, format:check, test and test:integration pass.**

## What was built

### The block

- **Layout**, from the block's own width: at 1920, a map of 807 × 440 px and a column of 320 px; at 1440, 391 × 440 px and 280 px; at 390, the map (280 px high) with the column under it.
- **Map.** The track in the violet of the palette, one marker per place, town names in Onest moved aside from the markers. It stays still: a drag and a wheel turn left the picture identical, and the wheel scrolled the page.
- **Column.** "54.7 km · 1 h 7 min", "5 drives", the stops with their times (five, then "Show N more"), seven bars with the shown day in violet, then the month and the year in whole kilometres.
- **States.** The loading placeholder has the size of a ready day: 529 px at 1920 for both. The browser remembers "not configured" as one `yes` and asks again on each visit; in the live run, the block appeared on the first visit after road data was configured, and the note was erased.

### The map file

- **Route.** `GET /api/road/map` says whether a map is installed. `GET /api/road/map/tiles/:z/:x/:y` sends a tile. Numbers are checked against the file before it is read, and the path never comes from the request.
- **Cache.** A tile is kept for a year under the version of the installed file, and the version changes with the file. A new file is used without a restart.
- **Reader.** LifeOS reads the published format itself, so MapLibre GL JS 6.22.0 (BSD-3-Clause) is the only dependency added; npm also installs the packages MapLibre itself needs. On the real extract, 21 tiles were identical, byte for byte, to those of the official tool.
- **Size in the browser.** MapLibre loads only when a map is shown: about 300 kB compressed, plus its 524 kB worker (about 150 kB compressed). The main bundle grew from 1,426 to 1,440 kB.

### Privacy

- The API writes no tile address to its logs, tested for found, missing, refused and unreadable tiles.
- The proxy has its logs off for `/api/road/map`. I ran the real configuration in nginx 1.30.7: no tile address was logged, even with the API stopped. A test guards the rule.
- The map can only ask the address LifeOS is opened at; anything else is refused in the code.
- Your browser keeps the tiles it showed in its own cache.

### The demo map

| Fact | Value |
| --- | --- |
| File | `apps/api/scripts/preview/demo/map/christchurch.pmtiles`, 894,966 bytes, left out of every image |
| Area and zooms | 172.0 to 173.1 east, 43.85 to 43.1 south, zooms 0 to 10. Zoom 10 still looks right on the longest and the shortest demo days; zoom 11 is 1.7 MB for slightly finer parks and water |
| Source | Protomaps basemap 4.15.2, daily build of 14 December 2026 |
| Credit | In `README.md` beside the file, and on the map |
| Tool | go-pmtiles 1.31.2, from the releases of `github.com/protomaps/go-pmtiles`, hash checked, removed after use |

## Found and fixed during the live run

1. **The proxy rule would have broken the map on the Pi.** Written with a final slash, it made nginx answer `/api/road/map` with a redirect. The rule has no final slash now, and a test keeps it so.
2. **The highlighted bar was invisible.** A colour and a size shared one token name. The colours are now `--color-map-*` and the sizes `--map-*`.
3. **Markers hid town names.** Names now move beside them.

## Deviations and choices

1. **The extraction tool downloaded three times, not once:** zooms 11, 12 and 13, to compare sizes. The final file was cut from one of them on this PC.
2. **The setting `ROAD_MAP_FILE`** was added. `compose.prod.yaml` sets it, so there is nothing to type on the Pi.
3. **"Show fewer"** closes a list opened with "Show N more".
4. **The bars carry no number.** The spec asks for none; each gives its distance on hover and to screen readers.
5. **A day recorded without any track has no map,** and "No drive" when no drive was counted.
6. **A stop with no label at all reads "Stop".** A departure on another day names that day.
7. **A generated file was reformatted by mistake, then rebuilt.** `gym-figures.css` was rebuilt by its own generator, and its content is the same once formatted.
8. **A long track can still cross a town name,** and a name at the edge of the map can be cut, since the map is still.

## Live run and data safety

- **Database.** A temporary PostgreSQL container on port 5433, with its own password, filled with the preview demo data and removed after. `lifeos` and `lifeos_preview` were not touched; `lifeos_test` was used by the integration tests only.
- **Outbound settings.** The log of each run said `Outbound variables empty: 14 of 14`; in the run for the unavailable state, two held a closed local address and a fake key, which never appeared in the log.
- **`.env`.** I never opened or printed it. The project's own scripts load it as usual.
- **Port 4000** was never queried. No git or gh command was run.
- **Outside requests of the task:** Protomaps (the demo file), npm, and the public pages and code of the map projects.
- **Left running:** nothing. Docker Desktop was stopped when I began; I started it and stopped it.

## Screenshots

In `docs/reports/0060-atlas-road-view/`:

| File | Shows |
| --- | --- |
| `ready-1920-default.png`, `ready-1920-dark.png` | Today with a ready day at 1920 |
| `ready-1440-default.png`, `ready-390-default.png` | The same at 1440 and 390 |
| `ready-block-390-default.png` | The block alone at 390 |
| `ready-no-map-1920-default.png` | A ready day without a map file |
| `empty-1920-default.png` | A day without a drive |
| `unavailable-1920-default.png`, `loading-1920-default.png` | The block in these two states |
| `not-configured-1920-default.png` | Today without the block |

## Proposals for later specs

1. The total of the week beside "Week 50".
2. Zoom buttons, or a larger map in a panel.
3. Highlight a place on the map when its stop is pointed at.
4. Show in System status whether a map is installed, and its age.

## Files

New:

- `packages/contracts/src/road/road-map.ts` and spec
- `apps/api/src/domain/road/map-tile.ts` and spec; `application/road-map/` (port, `get-road-map-tile` and spec); `infrastructure/road-map/` (`tile-id`, `archive-header`, `archive-directory`, `file-road-map-archive`, two specs)
- `apps/api/src/interface/configuration/road-map-configuration.ts` and spec; `interface/road/road-map-access.ts`, `road-map.controller.ts` and spec, `road-map-proxy.spec.ts`
- `apps/api/test/synthetic-map-archive.ts`, `map-folder.ts`; `apps/api/scripts/preview/demo/map/`
- `apps/web/src/ui/RouteMap/`, `ui/charts/DayBars` (component, styles, test); `data/endpoints/road-endpoints.ts` and test, `data/queries/road-queries.ts`
- `apps/web/src/features/today/atlas/`: `AtlasRoad.tsx`, `atlas-road.ts`, `atlas-road.module.css`, `road-memory.ts`, two tests; `style/map-tokens.test.ts`
- `apps/web/test/road-fixtures.ts`, `fake-still-map.ts`
- The spec, ADR-0041, this report and its screenshots

Changed:

- `infra/images/nginx.conf`, `infra/compose.prod.yaml`, `.env.example`, `.gitattributes`, `apps/web/package.json`, `package-lock.json`
- API: road module, configuration module, validation pipes, preview environment and spec, `start-test-api.ts`
- Web: Atlas frame, style guide (map tokens), theme tokens and tests, number formats, `fake-api.ts`, the test theme, the `index.ts` of `data`, `style` and `ui`; contracts `index.ts`
- Docs: `README.md`, `architecture.md`, `features.md`, `development.md`, `design/visual-reference.md`, `operations/raspberry-pi.md`, `operations/production.md`

No version change. The CHANGELOG is left to the release.
