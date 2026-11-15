# Report 0019 — Learning: series and books

## Status

Complete. The nine acceptance criteria are met; criterion 3 is met by whole words, as agreed in the plan approval. Five things to read first:

- **Your API is stopped and `lifeos` does not have the migration yet.** Run `npm run db:migrate`, then `npm run dev:api`. Until then the Learning page, the Learning card of the entry panel and the Learning card of Today cannot load on `lifeos`.
- **I stopped your API at your request.** `npm run dev:api` was listening on port 4000 when the task started (root process 25448, API process 31716). At 17:52 I ended that process tree only. Your terminal and your web server on 5173 (31460) were left alone; the web server is still running.
- **The Open Library search rule changed after the plan.** The approved rule sent the last word as a prefix (`hab*`). The live run showed that a prefix alone loses complete titles: "la plus secrète mémoire des hommes" returned nothing. The client now asks for the word or its prefix, `(hommes OR hommes*)`, which finds both complete and unfinished titles. See Deviations 1.
- **Page counts from Open Library can be those of an unusual edition.** The edition's own page count is preferred to the median of the work. In the live run this gave 794 pages for Project Hail Mary (median 496) and 461 for La plus secrète mémoire des hommes (median 448). The page count is editable in the book panel. See Open questions 1.
- **`npm run db:seed` still refuses databases ending in `_test`**, as before this task. I seeded `lifeos_test` through the built seeding with a script kept outside the repository, as in tasks 0017 and 0018. See Open questions 4.

`lifeos` was not modified: same row counts and the same seven migrations at 17:52 and at 18:46.

`docs/reports/0019-progress.md` was updated after each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root at 18:45 on Saturday 14 November 2026, after the last code change; the integration tests ran last.

| Command                    | Result                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run build`            | passes                                                       |
| `npm run lint`             | passes, no error and no warning                              |
| `npm run format:check`     | passes                                                       |
| `npm run test`             | contracts 12 files / 169 tests, api 82 / 1333, web 62 / 1381 |
| `npm run test:integration` | 9 files / 119 tests                                          |

| Moment                   | contracts | api       | web       | integration |
| ------------------------ | --------- | --------- | --------- | ----------- |
| Start of the task (0018) | 11 / 150  | 71 / 1178 | 55 / 1278 | 8 / 102     |
| After Phase 1            | 12 / 169  | not run   | not run   | not run     |
| After Phases 2 to 4      | 12 / 169  | 82 / 1331 | not run   | 9 / 119     |
| After Phases 5 to 7      | 12 / 169  | 82 / 1331 | 62 / 1380 | not run     |
| End                      | 12 / 169  | 82 / 1333 | 62 / 1381 | 9 / 119     |

The production script is 809.57 kB (244.74 kB gzipped) and the stylesheet 110.31 kB. The bundler still prints its notice about chunks over 500 kB.

### External catalogs (Part A)

`docs/learning/external-catalogs.md` records the endpoints, the fields, response times, stated limits, the titles tested and how LifeOS uses both services. In short:

| | TVmaze (series) | Open Library (books) |
| --- | --- | --- |
| Search | `/search/shows?q=`, 10 results at most, 28 to 215 ms | `/search.json?q=&lang=&limit=&fields=`, 0.2 to 1.1 s |
| Detail | `/shows/:id?embed[]=episodes`, one call | `/books/:edition.json` for the edition's page count |
| Stated limit | 20 calls per 10 s per IP, then 429 | 1 request per second, 3 when identified |
| Terms | CC BY-SA, credit with a link | cache when possible, courtesy link |

- 87 read-only requests were sent for the exploration: 72 before the plan and 15 during the implementation (prefix with accents, one recording for the tests, the word-or-prefix form). The live run then used the finished application against both services.
- French books: classics and translations are well covered. Of six recent French novels, all were found, one had no page count and one had neither cover, language nor page count.
- Neither service matches unfinished words by itself. What LifeOS does about it is under "Search" below.

### Model and migration (Part E, ADR-0021)

Migration `20261114200000_learning`, one file, six tables and three enumerations:

| Table | Content |
| --- | --- |
| `learning_series` | TVmaze identifier (unique), name, premiered, ended, network, TVmaze address, status, cover, refresh time |
| `learning_episode` | TVmaze identifier (unique), season, number, title, air date |
| `learning_viewing` | episode, log day, audio language, subtitles |
| `learning_book` | Open Library keys (nullable), title, authors, language, page count (nullable), status, finish date, cover |
| `learning_reading_progress` | one row per book and log day, with the page |
| `learning_cover` | media type and bytes of a poster or cover |

- A viewing cannot lose its episode: the foreign key restricts the deletion, so a refresh cannot destroy viewings even by mistake (tested against the database).
- Check constraints: season from 0, episode number from 1, page and page count from 1, names and titles not blank.
- Applied to `lifeos_test` with `prisma migrate deploy` (eight migrations); `prisma migrate diff` between `lifeos_test` and the schema reports no difference. `lifeos` holds no learning table.
- Nothing derived is stored: next episode, progress, pages read, start date and day totals are computed.

### Series (Part B)

- **Search.** `GET /api/learning/series/search?q=` asks TVmaze for the typed text and, when several words are typed, also for the text without its last word; from that second answer only the names containing what was typed are kept, and such names come first. Results carry years and broadcaster and say when a series is already in the library.
- **Adding** stores the series with all its numbered episodes and its poster in one transaction. Specials without a number are left out. A series already in the library answers 409.
- **Status**: Want to watch, Watching, Finished, Dropped. The first viewing moves "Want" to "Watching"; a series is never finished automatically.
- **Viewing**: episode, log day, audio (English or French), subtitles (English, French or none). Without a day, the log day of ADR-0009 is used (before 05:00, the previous day). Without languages, those of the latest viewing of the series, and English with English subtitles for a first viewing. A day in the future is refused.
- **Mark next episode watched** picks the episode after the latest viewing, in season order, across seasons. The latest viewing is the one of the latest log day, then the last entered. After the last episode there is nothing to mark, and the API says so.
- **Rewatch**: every viewing is kept. The library counts distinct episodes ("40 of 202 episodes"); the number of viewings appears only in the detail.
- **Edit and delete** a viewing: episode (of the same series), day and languages.
- **Refresh** updates the episode list by TVmaze identifier, on demand only. An episode that TVmaze no longer lists is removed only when it has no viewing. A refresh that brings a poster replaces it.
- **Removal** deletes the series with its episodes, viewings and poster, after an in-page confirmation.

### Books (Part C)

- **Search.** `GET /api/learning/books/search?q=&language=` asks Open Library, preferring the edition in the chosen language. The last word is sent as `(word OR word*)` when it has at least three letters and no apostrophe.
- **Adding** from the catalog takes the page count of the edition when it has one, otherwise the median given by the search, and stores the cover. If Open Library cannot be reached at that moment, the book is stored with what the search gave, without a cover. **Manual entry**: title, authors, language, page count.
- **Status**: Want to read, Reading, Finished, Dropped. The first progress entry moves "Want" to "Reading".
- **Progress** is the current page on a log day, one entry per day. Pages read are derived from the previous entry. A page below the previous entry, above the next one or above the page count is refused with a message that names the neighbouring entry.
- **Finishing**: entering the last page sets Finished with that day as finish date. Marking the book finished does the same and, when the page count is known, also records the last page on that day. Deleting the entry that finished a book does not un-finish it. The start date is the day of the first entry.
- **Edit and delete** an entry: pages read follow. A page count cannot go below a page already entered.
- **Without a page count** the progress is a page number, shown without a percentage.
- **Removal** deletes the book with its progress entries and cover, after an in-page confirmation.

### Interface (Part D)

- **Area.** Learning is the seventh area, gold `#b98600` (edge `#8a6200`, tint `#fdf8e6`, tint line `#f0dfa6`), with its square in the sidebar under Areas. Calendar colours are unchanged.
- **Page** at `/areas/learning`: a "Series | Books" switch kept in the address (`?view=books`), a search field with its result list, then the library grouped by status, the current group first. Items being watched or read are wider tiles with a medium cover; the other groups are shelves of large covers; at 390 px everything is a list with small covers.
- **Covers** keep a 2:3 ratio everywhere and the radius of the cards. Without an image, a neutral hatched placeholder carries the title.
- **Series panel** (`?series=id`): cover, years and broadcaster, position and episodes watched, status; "Next episode" with audio and subtitle pills and "Mark next episode watched"; seasons with their episodes, watched marks ("Watched", "Watched 2 times") and a "+" per episode; the viewing history with languages, edit and delete; refresh date, "Refresh episodes" and the TVmaze credit link; "Remove series" with the confirmation `Remove "The Office" and its 43 viewings?`.
- **Book panel** (`?view=books&book=id`): cover, authors, language, progress, dates, status and "Mark finished"; the current page entry with its day; the progress history with pages read, edit and delete; the details (title, authors, language, page count); the Open Library link; "Remove book" with its confirmation.
- **Entry panel.** A "Learning" card after Evening, with the summary "2 episodes · 30 pages". For each series being watched: "Next: S3 E13", audio and subtitle pills and an add button. For each book being read: the current page field, saved after the usual pause and when the field is left; clearing it deletes that day's entry. The episodes of the day are listed with a remove control. The card saves through the learning routes, not through the day.
- **Today.** The Learning day card reads "2 episodes in English · 30 pages", "3 episodes, 2 in English · 30 pages" when languages are mixed, or "Not logged" on the hatch. It opens the entry panel on its Learning card. The Learning pillar stays "Not tracked yet" and reads "English, reading".
- **Failures.** A failed search says "The series catalog can't be reached." or "The book catalog can't be reached." with "Try again", and for books "Enter a book by hand". The library stays as it is.

### Live check (test database, real catalogs)

Built API on port 4100 and Vite on 5174 against `lifeos_test`, seeded with the demo data, without a Garmin key and without `OPEN_LIBRARY_CONTACT`. On the API, on Saturday 14 November 2026 (log day 2026-11-14):

| Step | Result |
| --- | --- |
| Demo series before refresh | The Office, 72 episodes, 40 watched, 43 viewings, latest S3 E12 of 25, next S3 E13, no poster |
| Refresh The Office | 200 in 0.6 s; seasons of 6, 22, 25, 19, 28, 26, 27, 24 and 25 episodes; poster stored (14,523 bytes, `image/jpeg`, immutable cache); 43 viewings and 40 watched, unchanged |
| Search "the office" | The Office (2005, NBC) first, marked as added; then BBC Two 2001 and Prime Video 2024 |
| Search "friends", add | 201 in 0.6 s, 10 seasons, 236 episodes, poster |
| Search "breaking b", add | Breaking Bad first; 5 seasons, 62 episodes, poster |
| Search "stranger th", add | Stranger Things first; 5 seasons, 42 episodes, poster |
| Search "frien" | Friends not listed (TVmaze matches whole words) |
| Add The Office again | 409 `conflict` |
| Mark next episode watched | S3 E13 "Traveling Salesmen" on 2026-11-14, English with English subtitles; next becomes S3 E14; 44 viewings |
| Edit that viewing | day 2026-11-13, French audio, no subtitles |
| Rewatch the pilot | pilot has 2 viewings; 45 viewings, 41 distinct episodes |
| Delete both viewings | 204 twice; back to 43 viewings, latest S3 E12, next S3 E13 |
| Search "l'étranger" (French), add | first result; 194 pages from the edition (median 143), cover |
| Five entries up to page 194 | finished on 2026-10-24, started 2026-10-16, pages read 32, 42, 39, 43, 38 from the last day back |
| Search "la plus secrète mémoire des hommes", add | first result; 461 pages from the edition, cover |
| Seven entries up to page 214 | pages read 36, 34, 28, 33, 29, 24, 30 |
| Edit the entry of 8 November to page 120 | that day becomes 22 pages, the next one 40 |
| Delete that entry | the next one becomes 62 pages |
| Page 100 on 13 November | 400, "must not be below page 184, entered on 2026-11-12" |
| "Atomic Habits" (English), mark finished on 5 October | 320 pages from the edition; finished, last page recorded that day with 58 pages read |
| "Veiller sur elle" by hand | 201, no cover, no page count; page 48 accepted, status Reading, no percentage |
| Learning day 2026-11-14 | 2 episodes, both in English, 30 pages; next S3 E13; two books being read |

In the page (headless Edge 157 driven through its DevTools protocol):

- The series library showed "Watching: The Office, S3 · E12 of 25, 40 of 202 episodes", then "Want to watch" and "Finished", each with its stored poster.
- Typing "the office" listed ten shows, the first marked "In your library". The browser sent no request outside its own origin.
- The Today card read "Learning, 2 episodes in English · 30 pages"; the entry card read "2 episodes · 30 pages" with "Next: S3 E13".
- At 390 px the library was four list rows, the document 390 px wide, and the series panel covered the whole screen (390 × 844).

### Screenshots

In `docs/reports/0019-learning-series-and-books/`, taken with headless Edge 157 on `lifeos_test` on Saturday 14 November 2026 around 18:40. The library holds the refreshed demo series plus titles added through the real search, as agreed; they are not part of the demo data.

| File | Content |
| --- | --- |
| `learning-series-1920.png` | Series view at 1920 × 1080: Watching, Want to watch, Finished |
| `learning-books-1920.png` | Books view: Reading, Want to read (with one placeholder cover), Finished |
| `series-detail-1920.png` | The Office: next episode with pills, seasons, watched marks |
| `book-detail-1920.png` | La plus secrète mémoire des hommes: current page entry, progress history, details |
| `search-autocomplete.png` | "the office" typed, ten results with years and broadcaster |
| `entry-panel-learning.png` | Entry panel on its Learning card |
| `today-learning-card.png` | Day cards of Today with the Learning card |
| `learning-390.png` | Series view at 390 px, full height |
| `series-detail-390.png` | Series panel at 390 × 844 |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                | Start (17:52) | End (18:46) |
| -------------------- | ------------- | ----------- |
| day_log              | 261           | 261         |
| drink_serving        | 7             | 7           |
| drink_time           | 4             | 4           |
| goals                | 1             | 1           |
| garmin_daily_summary | 209           | 209         |
| garmin_sleep         | 199           | 199         |
| garmin_activity      | 8             | 8           |
| garmin_sync          | 16            | 16          |
| calendar             | 1             | 1           |
| calendar_event       | 1             | 1           |
| \_prisma_migrations  | 7             | 7           |

`lifeos` has no `learning_*` table.

### Acceptance criteria

- [x] 1. `docs/learning/external-catalogs.md` exists with the findings of Part A.
- [x] 2. The migration exists as a file and applied cleanly to `lifeos_test`. `lifeos` was not modified.
- [x] 3. A series is found by typing part of its name (whole words, see "Unfinished words" in the catalog document), added with all its episodes, watched episode by episode, its viewings edited and deleted; a rewatch adds a viewing. Verified by tests and live.
- [x] 4. A book is found or entered by hand, its progress entered as current pages, pages read are correct after edits and deletions, and the last page finishes it. Verified by tests and live.
- [x] 5. With the network cut in tests, both searches answer 503, the page says so, and every added series and book still answers with its cover, without one request to a catalog.
- [x] 6. The entry panel Learning card and the Today Learning day card work as in Part D. The pillar description reads "English, reading".
- [x] 7. Tests cover the catalog clients on recorded responses (13 fixtures, no network), the next-episode rule, viewing defaults, rewatches, derived pages, finishing, the log day rule and the offline behaviour.
- [x] 8. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 9. The nine screenshots are in `docs/reports/0019-learning-series-and-books/`.
- [x] ADR-0021 has the headings of ADR-0019 and its wording is identical to the block of the spec (compared programmatically).
- [x] No comment in the new code files (scanned), no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format`, `npx prisma validate`, `npx prisma generate`.
- Stopping your API, at your request: `taskkill /PID 25448 /T /F`.
- Database states: `psql` inside the `lifeos-postgres-1` container; every read of `lifeos` with `default_transaction_read_only` on.
- Migration: `npx prisma migrate diff --from-config-datasource --to-schema` to write the SQL, then `npx prisma migrate deploy` and the same diff again, each with `DATABASE_URL` pointing to `lifeos_test`.
- Catalog exploration: Node scripts using the platform fetch, kept outside the repository with the saved responses.
- Verification, with scripts kept outside the repository:
  - seeding `lifeos_test` with the built demo seeding; the script refuses any database whose name does not end with `_test`;
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0`, an empty Garmin key and an empty `OPEN_LIBRARY_CONTACT`;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - the live check through the API, then headless Edge with its own temporary profile, extensions and sync off, on DevTools port 9336.
- My API on 4100 was stopped, rebuilt and restarted twice during the live run, for the two search corrections.
- At the end:
  - `lifeos_test` holds eight migrations and the empty default calendar; the integration tests ran last on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9336;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (31460) is running;
  - the database containers are running.

## Changes

### Documents

- `docs/specs/0019-learning-series-and-books.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0021-learning-catalog-and-tracking.md`.
- `docs/learning/external-catalogs.md`.
- `docs/architecture.md`: a section "Learning: series and books" with the layers and the routes.
- `README.md`: a Learning section (variable, routes) and the demo data paragraph.
- `docs/ideas.md`: "Instrument practice sessions as part of Learning (removed from the pillar for now)." under Confirmed modules.
- `docs/reports/0019-learning-series-and-books.md` and `docs/reports/0019-learning-series-and-books/` (nine images).
- `docs/reports/0019-progress.md`: created, maintained, deleted.
- `.env.example`: `OPEN_LIBRARY_CONTACT=`, empty.

### Contracts

- New `learning/shared.ts`, `series.ts`, `books.ts`, `learning-day.ts` and `learning.spec.ts`.
- `common/error.ts`: error code `catalog_unavailable`. `index.ts`.

### API

- **Prisma:** `schema.prisma` and the migration `20261114200000_learning`.
- **Domain** (`domain/learning`): `learning-values.ts`, `episodes.ts`, `viewings.ts`, `series-progress.ts`, `reading-progress.ts`, `learning-day.ts`, two specs.
- **Application** (`application/learning`): `catalogs.ts`, `cover-image.ts`, `series-repository.ts`, `book-repository.ts`, `log-day.ts`, `manage-series.ts`, `manage-viewings.ts`, `manage-books.ts`, `manage-reading-progress.ts`, `get-learning-day.ts`, `get-cover.ts`.
- **Infrastructure:** `catalogs/` (`catalog-http.ts`, `search-text.ts`, `timed-cache.ts`, `tvmaze-mapping.ts`, `tvmaze-client.ts`, `open-library-mapping.ts`, `open-library-client.ts`, `create-catalogs.ts`, three specs); `database/prisma-series-repository.ts`, `prisma-book-repository.ts`, `prisma-cover-repository.ts`, `prisma-learning-repositories.integration.spec.ts`, `demo-garmin.integration.spec.ts`.
- **Interface:** `learning/` (`learning-response.ts`, `found.ts`, `series.controller.ts`, `books.controller.ts`, `learning-day.controller.ts`, `learning.module.ts`, three controller specs); `api-prefix.ts`, `configure-app.ts`, `app.module.ts`, `repository/repository.module.ts`, `configuration/catalog-configuration.ts` with its spec, `configuration/configuration.module.ts`, `validation/contract-pipes.ts`, `validation/api-exception.filter.ts`, `learning-contracts-agreement.spec.ts`, `demo/demo-data-database.ts`; two existing specs for the seeding arguments.
- **Demo:** `application/demo/demo-learning.ts`, `demo-office-episodes.ts`, `demo-learning.spec.ts`, `generate-demo-data.ts`, `demo-data-summary.ts`, `demo-data-seeding.ts` and their specs; `scripts/demo-seed.ts` and its spec.
- **Tests:** `test/fake-catalog-server.ts`, `fake-learning-repositories.ts`, `learning-test-api.ts`, `start-test-api.ts`, `integration/test-database.ts`, `catalog-fixtures/` (13 recorded responses, trimmed).

### Web

- **Style:** `tokens/areas.ts`, `themes/light.ts`, `tokens/scale.ts` (cover sizes, `proportions`), `custom-properties.ts`, `format/learning.ts` with its test, `index.ts`, `tokens.test.ts`.
- **UI:**
  - New: `Cover`, `MediaTile`, `SearchCombobox`, `SelectField`, `learning-controls.test.tsx`.
  - Changed: `ColorSwatches` (generic over its values), `AreaMarker`, `EntryCard` and `QuantityStepper` styles, `area-labels.ts`, `index.ts`.
- **Data:** `endpoints/learning-endpoints.ts`, `queries/learning-queries.ts`, `queries/query-keys.ts`, `index.ts`.
- **Features:**
  - `learning/`: `learning-labels.ts`, `library-view.ts`, `book-form.ts`, `use-debounced-value.ts`, `use-learning-action.ts`, `ViewingLanguages.tsx`, `SeriesSearch.tsx`, `BookSearch.tsx`, `SeriesLibrary.tsx`, `BooksLibrary.tsx`, `SeriesPanel.tsx`, `BookPanel.tsx`, `BookFields.tsx`, `ManualBookPanel.tsx`, `PanelFooter.tsx`, `LearningPage.tsx`, `LearningEntrySection.tsx`, `learning.module.css`, four test files.
  - `daily-entry/EntryPanel.tsx`; `today/day-cards.ts`, `today/TodayPage.tsx`, `today/hero.ts`; `areas/AreaPage.tsx`.
  - `style-guide/`: `LearningSection.tsx` (new), `StyleGuidePage.tsx`, `ScaleSections.tsx`, and "English, reading" in the samples.
- **App:** `LearningRoute.tsx`, `AreaRoute.tsx`, `learning-route.test.tsx`, `routes.test.tsx`.
- **Test helpers:** `test/fake-learning-api.ts`, `test/render-learning.tsx`, `test/fake-api.ts`; existing tests updated for seven areas, the Learning card and the pillar text.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, ADR-0021, catalog document, ideas line, progress file |
| 1 | Contracts and API domain |
| 2 | Schema, migration, repositories |
| 3 | Catalog clients on recorded responses, cover store |
| 4 | Use cases, controllers, module, `catalog_unavailable`; demo learning data, done here rather than in Phase 8 |
| 5 | Web style tokens, ui components, data layer |
| 6 | Learning page, detail panels, search |
| 7 | Entry panel card, Today card, pillar text |
| 8 | Style guide section, architecture, README |
| 9 | Full checks, live run, two search corrections, screenshots, `lifeos` counts, report |

## Deviations

1. **Open Library: word or prefix instead of a prefix.** The approved rule (`hab*`) loses complete titles, because Open Library does not match a starred word like a plain one. The last word is now sent as `(word OR word*)`. Measured before the change on nine requests; recorded in the catalog document and tested.
2. **TVmaze: the second search only completes the typed text.** The approved plan merged both answers. In the page this listed unrelated shows after "the office" (the answer for "the"). The second answer now only contributes names that contain what was typed.
3. **The edition's page count is preferred to the median**, as planned, and can be that of an unusual edition. See Status.
4. **Search results have no thumbnail.** The browser never calls the two services, and the API does not relay images of works that are not added.
5. **A book can be added twice.** A series already in the library is refused (409); the same work of Open Library can be added again, for example in the other language. The result is only marked "In your library".
6. **A refresh of a show that TVmaze no longer lists** is answered like an unavailable catalog (503); nothing changes.
7. **"Mark S3 E13 watched" also sits on the tile of a series being watched** in the library, with the usual languages and the current log day. The panel has the full action with its pills.
8. **Entry panel.** The day's episodes are listed with a remove control, as announced in the plan. The page of a book is saved after the pause and when the field is left.
9. **The share of a book read is rounded down**, so "100 %" only shows on the last page.
10. **The viewing history shows the ten latest viewings** with "Show all N viewings".
11. **Two status actions for a book.** "Mark finished" and the status menu do the same thing; the first is the quick one.
12. **New ui components**: `Cover`, `MediaTile`, `SearchCombobox`, `SelectField` (a native select for the episode of an edited viewing), each shown in a new Learning section of the style guide. A new token group `--proportion-*` holds the cover ratio.
13. **`ColorSwatches` is generic.** Adding a seventh area widened the marker type; the calendar keeps its own seven colours and Learning is not one of them.
14. **The catalogs reuse the JSON reader of the Garmin client** by importing it from its folder. It was not moved.
15. **`API_PREFIX` moved to its own module** (`interface/api-prefix.ts`, still exported by `configure-app.ts`), so that the response mapping can build cover addresses.
16. **The demo series holds seasons 1 to 4** (72 episodes, from the recorded TVmaze answer) until it is refreshed. Demo covers are placeholders.
17. **Not verified live:** a real contact in `OPEN_LIBRARY_CONTACT` (never set; the header and the shorter pause are unit-tested with a placeholder), an HTTP 429 from either service (never received; handled and unit-tested), and keyboard use of the search list by hand (unit-tested).

## Proposals for later specs

- A local index of TVmaze show names, refreshed on demand, to match unfinished single words such as "frien".
- Choose the edition of a book, or prefer the median page count when the edition's differs widely.
- Retry the cover of a book, and upload a cover by hand.
- Thumbnails in search results, relayed and cached by the API.
- A calendar source for viewings and reading days, and Learning as a calendar colour.
- Move the JSON reader to a shared infrastructure folder.
- Narrower repository reads for the learning day if the library grows large.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api`.
- Split the bundle: it is 810 kB.

## Open questions

1. Open Library's edition page count can be far from the copy in hand (794 against a median of 496). Keep the edition's count, or prefer the median and let you correct it?
2. Should the same book be refused a second time, like a series, or stay allowed for a second language or a re-read?
3. A single unfinished word finds nothing on TVmaze ("frien"). Is typing the whole word acceptable for good, or do you want the local index proposed above?
4. `npm run db:seed` writes to the development database and refuses names ending in `_test`; the spec says "db:seed (test databases only)". Do you want the script changed to seed a test database, or is the outside script enough?
5. Stored posters are 210 × 295. They are sharp on the desktop shelf; on a phone at high density the 44 px list covers are fine, the 88 px panel cover is slightly soft. Store the larger TVmaze image instead (about 170 kB each)?
