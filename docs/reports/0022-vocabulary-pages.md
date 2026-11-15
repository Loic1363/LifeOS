# Report 0022 — Vocabulary page per series and per book

## Status

Complete. The eight acceptance criteria are met. Five things to read first:

- **Your API is stopped.** `npm run dev:api` was listening on port 4000 when I started (API process 1788, root process 28656). You answered "Stop it for me"; I ended that process tree only, at 13:25. Run `npm run dev:api` to start it again. Your web server on 5173 (29520) was left alone and is still running. No migration was needed.
- **The series of the library now carry a word count.** `GET /api/learning/series` and the series detail gained `wordCount` (distinct words), so that a library tile can link to the vocabulary page. It is a read change; no write route changed.
- **Ten word rows fit at 1920 × 1080, with a row padding of 8 px.** With 12 px only eight rows fitted. A plain row is 49 px tall with a 24 px term; a row with a note is 72 px. See Open question 1 if you prefer airier rows and fewer of them.
- **"Collapse all" closes the seasons too.** After it the page shows one line per season; "Expand all" opens every season and every episode with words.
- **`lifeos` was not modified:** the same row counts and the same nine migrations at 13:25 and at 14:03.

`docs/reports/0022-progress.md` is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Sunday 15 November 2026 between 14:02 and 14:03, after the last change; the integration tests ran last.

| Command                    | Result                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run build`            | passes                                                       |
| `npm run lint`             | passes, no error and no warning                              |
| `npm run format:check`     | passes                                                       |
| `npm run test`             | contracts 14 files / 196 tests, api 93 / 1554, web 71 / 1571 |
| `npm run test:integration` | 10 files / 137 tests                                         |

| Moment                          | contracts | api       | web       | integration |
| ------------------------------- | --------- | --------- | --------- | ----------- |
| Start of the task (Report 0021) | 13 / 188  | 91 / 1531 | 68 / 1495 | 10 / 137    |
| After Phases 1 and 2            | 14 / 196  | 93 / 1554 | not run   | not run     |
| After Phases 3 to 6             | 14 / 196  | 93 / 1554 | 71 / 1569 | not run     |
| End                             | 14 / 196  | 93 / 1554 | 71 / 1571 | 10 / 137    |

The production script is 863.63 kB (259.75 kB gzipped) and the stylesheet 128.15 kB.

### Series vocabulary page (Part A)

Route `/areas/learning/series/:id/vocabulary`, full content width, no side panel.

- **Header:** back link "Learning", small cover, the title "The Office · Vocabulary", the totals "34 words · 45 sightings · 24 episodes", a search field, "Expand all", "Collapse all" and the switch "Show episodes without words".
- **Body:** one section per season ("Season 3 · 19 words · 7 episodes"), each with its episodes. An episode row reads "E1 · Gay Witch Hunt", "3 words" and "+ Word", and expands to its words.
- **Word row:** the term at 24 px, phonetics and a play button when a pronunciation is stored, the French meaning at 16 px with the part of speech in muted text, the own note of the sense under the meaning, the line heard as quoted text and the context note under it. Rows are separated by hairlines; no card, tag or badge. Clicking the term opens the existing word panel over the page.
- **Default state:** the season of the latest viewing is open and its episodes with words are expanded; the other seasons are closed. Episodes and seasons without words are hidden until the switch is turned on.
- **Search:** filters terms, French meanings, own notes, lines and context notes, without accents or case. It lists only the matching rows, opens the seasons and expands the episodes that hold them, and says "1 of 34 words". Clearing the field gives back the state of before the search.
- **`?episode=`** opens the page on an episode: its season open, the episode expanded and scrolled to under the top bar. `?word=` holds the open word panel.
- **"+ Word"** opens the add panel for that episode; after "Done" the word is listed there and the totals follow.

Measured at 1920 × 1080 with headless Edge on `lifeos_test` (season 3 expanded, 21 rows in 7 episodes):

| Measure | Value |
| --- | --- |
| Term | 24 px on a 32 px line, weight 600 (new text style `term`) |
| French meaning and quoted line | 16 px on a 24 px line (new text style `reading`) |
| Row height | 49 px for a plain row (12 of the 21 rows), 72 px with one note line, 92 px with a note on two lines |
| Columns | term 336 px, meaning 360 px, line and note 816 px, 32 px apart |
| Word rows fully visible on opening | 10: the three of E1, the three of E4, the one of E5 and three of E7 |
| Document | 1920 px wide, 1917 px tall |

Other widths, measured:

| Width | Layout | Horizontal overflow |
| --- | --- | --- |
| 1366 px | three columns, 336 / 360 / 278 px | none |
| 1024 px | two columns, term 266 px, meaning with line under it 398 px | none |
| 768 px | two columns, 163 / 245 px | none |
| 390 px | one column of 310 px: term, meaning, line, note stacked | none: document 390 px wide, widest element ends at 374 px |

### Book vocabulary page (Part B)

Route `/areas/learning/books/:id/vocabulary`. Same header (title "Project Hail Mary · Vocabulary", "7 words · 8 sightings", search) and the same word rows, with the page in front ("p. 48"). Words are ordered by page; those without a page come last under the heading "No page". Measured on `lifeos_test`: p. 5 gurney, p. 12 squint, p. 31 beaker, p. 48 numb, p. 48 squint, p. 104 figure out, then "No page": sore, ointment.

### Series panel and book panel (Part C)

- The series panel no longer lists words under an episode. The word count of an episode is a link to the vocabulary page opened on that episode; the word count of a season opens the page on its first episode with words; "Open vocabulary" sits at the top of the Seasons card.
- The "+" button is replaced by a check control whose accessible name and tooltip are "Mark watched", described by the episode title. A watched episode shows "Watched" (or "Watched 2 times") and keeps the control. Live: marking an episode from the panel took the series from 43 to 44 viewings.
- The book panel "Words" card lists the five words met most recently, with their page, keeps "+ Word" and gains "Open vocabulary". Its summary still counts every word of the book.

### Entry points (acceptance criterion 3), run in the page

| From | Lands on |
| --- | --- |
| Word count of S3 E5 in the series panel | `/areas/learning/series/1/vocabulary?episode=33`, season 3 open, E5 expanded, at 72 px from the top |
| "Open vocabulary" in the series panel | `/areas/learning/series/1/vocabulary` |
| "34 words" on the library tile | `/areas/learning/series/1/vocabulary` |
| Vocabulary view filtered on The Office, "Open vocabulary" | `/areas/learning/series/1/vocabulary` |
| Vocabulary view filtered on Project Hail Mary, "Open vocabulary" | `/areas/learning/books/4/vocabulary` |
| "Open vocabulary" in the book panel | `/areas/learning/books/4/vocabulary` |
| Back link of the series page / of the book page | `/areas/learning` / `/areas/learning?view=books` |
| A term on the series page | the word panel, with `?word=33` in the address; "Done" closes it and stays on the page |

A series without words has no link on its tile. With the Vocabulary view filtered down to an episode, the page opens on that episode.

### API (Part D)

| Route | Answer |
| --- | --- |
| `GET /api/learning/series/:id/vocabulary` | name, cover, totals (words, sightings, episodes with words), the season of the latest viewing, and every season with every episode: its word count and its sightings, each with its word (term, phonetics, pronunciation address) and the sense met there (part of speech, French, own note) |
| `GET /api/learning/books/:id/vocabulary` | title, authors, cover, totals, and the sightings with word, sense and page, ordered by page, then by day, those without a page last |

Both answer 404 for an unknown record and 400 for a malformed identifier. The grouping, the orders and the totals are computed in `domain/learning/place-vocabulary`; nothing is stored.

### Tests added (acceptance criterion 6)

| Subject | Where | Tests |
| --- | --- | --- |
| Contracts of the two answers and `wordCount` | `contracts/learning/place-vocabulary.spec.ts` | 8 |
| Grouping by season and episode, order inside an episode, counts, totals, book order | `api/domain/learning/place-vocabulary.spec.ts` | 10 |
| The two endpoints and the word count of the library | `api/interface/learning/place-vocabulary.controller.spec.ts` | 11 |
| Agreement: every part of speech of the domain passes through both answers | `api/interface/learning-contracts-agreement.spec.ts` | 2 |
| Default expansion, switch, search, Expand all / Collapse all, state after a search, texts | `web/features/learning/series-vocabulary-view.test.ts` | 26 |
| Book sections, search, totals, five latest words | `web/features/learning/book-vocabulary-view.test.ts` | 6 |
| The two pages rendered: grouping, row content, defaults, switch, search, word panel, play, "+ Word", opening on an episode, the three layouts | `web/features/learning/learning-vocabulary-pages.test.tsx` | 27 |
| Panels, library tile, Vocabulary view, "Mark watched" | `learning-series.test.tsx`, `learning-vocabulary.test.tsx` | 6 new, 2 adapted |
| Routes, addresses, back links, word in the address, not-found | `web/app/learning-route.test.tsx` | 11 |

### Screenshots

In `docs/reports/0022-vocabulary-pages/`, taken with headless Edge 157 on `lifeos_test` on Sunday 15 November 2026 at 14:01.

| File | Content |
| --- | --- |
| `series-vocabulary-1920.png` | The Office at 1920 × 1080: season 3 open, four episodes and ten word rows visible |
| `series-vocabulary-search-1920.png` | The same page searching "awk": four matching episodes in three seasons, "1 of 34 words" |
| `book-vocabulary-1920.png` | Project Hail Mary: six words by page, then "No page" |
| `series-panel-1920.png` | The series panel: "Open vocabulary", word counts as links, check controls, no words inline; the library tile with "34 words" behind it |
| `series-vocabulary-390.png` | The series page at 390 px, full height |

The demo data holds at most two words per episode of season 3. For the screenshots I added 14 words and 3 further sightings to `lifeos_test` through the API, so that E1, E4, E8 and E9 hold three words and E7 and E12 four. The demo data itself is unchanged.

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (13:25) | End (14:03) |
| ------------------------- | ------------- | ----------- |
| day_log                   | 261           | 261         |
| drink_serving             | 8             | 8           |
| drink_time                | 6             | 6           |
| goals                     | 1             | 1           |
| garmin_daily_summary      | 210           | 210         |
| garmin_sleep              | 200           | 200         |
| garmin_activity           | 8             | 8           |
| garmin_sync               | 18            | 18          |
| calendar                  | 1             | 1           |
| calendar_event            | 1             | 1           |
| learning_series           | 1             | 1           |
| learning_episode          | 202           | 202         |
| learning_viewing          | 1             | 1           |
| learning_book             | 1             | 1           |
| learning_reading_progress | 0             | 0           |
| learning_cover            | 1             | 1           |
| learning_word             | 1             | 1           |
| learning_sense            | 1             | 1           |
| learning_sighting         | 2             | 2           |
| learning_word_audio       | 1             | 1           |
| \_prisma_migrations       | 9             | 9           |

### Acceptance criteria

- [x] 1. The series page lists every word of every episode with words, by season and episode, with the default state, the search, and Expand all / Collapse all. Tested and run in the page.
- [x] 2. The book page lists words by page, then "No page". Tested and run in the page.
- [x] 3. Every entry point opens the right page, and an episode word count opens the page on that episode (table above).
- [x] 4. The series panel shows no word inline; "Mark watched" replaces the "+" button; "+ Word" works from the panel and from the new page. Live: the panel opened the add panel for S3 E13; from the page a word added on S3 E5 appeared in that episode and the totals went from 34 to 35 words.
- [x] 5. At 1920 × 1080 ten word rows of the expanded season are visible; rows are 49 px or more and the term is 24 px. At 390 px nothing overflows horizontally.
- [x] 6. Tests cover the grouping, the default expansion, the switch, the search, the book order and the new endpoints (table above).
- [x] 7. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 8. The five screenshots are in `docs/reports/0022-vocabulary-pages/`, with several episodes of three or more words.
- [x] No comment in the 55 code files written or changed (scanned), no Git command, no new dependency (no manifest and no lock file changed), no migration, no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`; `npm run build -w @lifeos/contracts` after the contract change.
- Stopping your API, at your request: `taskkill /PID 28656 /T /F`.
- Database: `psql` inside the `lifeos-postgres-1` container, every read of `lifeos` with `default_transaction_read_only` on. Docker Desktop and the two containers were already running.
- Seeding: `npm run db:seed -- lifeos_test` (369 days, 16 calendar events, The Office with 72 episodes and 43 viewings, 4 books, 26 words with 36 sightings).
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0`, and empty Garmin, Open Library, DeepL and MyMemory variables;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - headless Edge with its own temporary profile, extensions and sync off, on DevTools port 9342.
- Changes made to `lifeos_test` through the API: the 14 words and 3 sightings of the screenshots; one viewing recorded with "Mark watched" and deleted again; the word "paperwork" added from the new page and removed again. That word was looked up for real: one request to the dictionary and the machine translation of its six senses, with no contact address. The integration tests then emptied the database.
- Port 4000 was checked before each build and before the seeding: free every time after 13:25.
- At the end:
  - `lifeos_test` holds nine migrations and the empty default calendar; the integration tests ran last on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9342;
  - nothing listens on port 4000: your API stays stopped until you start it;
  - your web server on 5173 (29520) is running;
  - Docker Desktop and the database containers are running.

## Changes

### Documents

- `docs/specs/0022-vocabulary-pages.md`: the spec, verbatim.
- `docs/architecture.md`: the two routes, `place-vocabulary` in the domain and contract rows, the pages in the web row.
- `README.md`: the two routes and the two page addresses.
- `docs/reports/0022-vocabulary-pages.md` and `docs/reports/0022-vocabulary-pages/` (five images).
- `docs/reports/0022-progress.md`: created, maintained, deleted.

### Contracts

- New `learning/place-vocabulary.ts` and its spec: the entry, the vocabulary of a series, the vocabulary of a book.
- `learning/series.ts`: `wordCount` in the series summary. `learning/learning.spec.ts`, `index.ts`.

### API

- **Domain:** `learning/place-vocabulary.ts` and its spec (new): `seriesVocabulary`, `bookVocabulary`, `wordsMetInSeries`.
- **Application:** `learning/manage-vocabulary.ts` (`everyWord`).
- **Interface:** `learning/place-vocabulary-response.ts` and `learning/place-vocabulary.controller.spec.ts` (new); `learning/series.controller.ts`, `learning/books.controller.ts`, `learning/learning-response.ts`, `learning-contracts-agreement.spec.ts`.

### Web

- **Style:** `tokens/scale.ts`: text styles `term` (24 / 32, weight 600) and `reading` (16 / 24, weight 400); sizes `vocabularyTerm` 336, `vocabularyMeaning` 360, `vocabularyPage` 64, `vocabularyContextMin` 240.
- **UI:** `IconButton` (`describedBy`), `LinkButton` (`label`), `MediaTile.module.css` (the action row wraps).
- **Data:** `endpoints/learning-endpoints.ts`, `queries/learning-queries.ts` (`useSeriesVocabulary`, `useBookVocabulary`), `queries/query-keys.ts`, `index.ts`.
- **Features** (`features/learning`):
  - new: `SeriesVocabularyPage.tsx`, `BookVocabularyPage.tsx`, `VocabularyPageHeader.tsx`, `VocabularyEntryRow.tsx`, `place-vocabulary.module.css`, `series-vocabulary-view.ts`, `book-vocabulary-view.ts`, `vocabulary-entry-view.ts`, `vocabulary-target.ts`, `use-entry-layout.ts`, and three test files;
  - changed: `SeriesPanel.tsx`, `BookPanel.tsx`, `SeriesLibrary.tsx`, `VocabularyView.tsx`, `vocabulary-view.ts`, `LearningPage.tsx`, `learning-labels.ts`, `vocabulary.module.css` (two unused rules removed), `learning-series.test.tsx`, `learning-vocabulary.test.tsx`, `library-view.test.ts`.
- **App:** new `VocabularyRoutes.tsx`; `routes.tsx`, `paths.ts`, `LearningRoute.tsx`, `AppSidebar.tsx`, `learning-route.test.tsx`.
- **Test helpers:** `test/fake-learning-api.ts`, `test/fake-vocabulary-api.ts`, `test/render-learning.tsx`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, progress file |
| 1 | Contracts and API domain |
| 2 | API routes, controller and agreement tests |
| 3 | Web style tokens, data layer, test fakes |
| 4 | Series vocabulary page and route |
| 5 | Book vocabulary page and route |
| 6 | Series panel, book panel, library tile, Vocabulary view |
| 7 | Live run, layout tuned by measurement, screenshots, architecture and README, full checks, `lifeos` counts, report |

## Deviations

1. **`wordCount` in the series summary.** The spec asks for a link on each library tile of a series that has words; the library answer did not say which series have words. The count is computed from the vocabulary, not stored.
2. **Rows are sightings.** A word met twice in an episode has two rows, each with its own line and note; the counts ("3 words") are distinct words, as in Report 0020. Inside an episode the rows run from the oldest sighting to the newest, not alphabetically.
3. **Row padding of 8 px.** Needed for the ten rows of criterion 5; the season and episode headers are 32 px tall for the same reason.
4. **"Collapse all" closes seasons and episodes; "Expand all" opens every season and every episode with words.** An episode without words has nothing to expand and shows no toggle.
5. **Seasons without words are hidden with the switch off**, like their episodes. When the latest viewing is in a season without words, the last season with words is opened as well; with no viewing at all, the last season with words is opened.
6. **The own note of the sense sits under the French meaning; the context note sits under the line.** When a sense has no French, its own note is the meaning and is shown once.
7. **Book page: search only.** "Expand all" and "Collapse all" have nothing to act on in a flat list, and there is no "+ Word" on the book page: the spec does not ask for one. The book panel keeps it.
8. **The word count of a season in the series panel opens the page on the first episode with words of that season.** The spec names "the word counts of the series panel" without saying where the season count lands.
9. **"Mark watched" keeps the same name on an episode already watched.** The spec gives one label; the row says "Watched" beside it.
10. **The five latest words of the book panel come from the new book endpoint**, since the book detail carries no day per word. A word met twice is listed once, with the page of its latest sighting.
11. **Between 768 and 1280 px the row has two columns**: the term, then the meaning with the line under it. Three columns left 68 px for the term at 768 px.
12. **Links inside the feature layer are buttons styled as links with a callback**, as everywhere in the Learning area; the routes are driven from the app layer.
13. **The sidebar keeps "Learning" current on the two vocabulary pages** (`AppSidebar`): before, a row was current only on its exact address.
14. **Not verified live:** the play button on the new pages (the demo words have no pronunciation; covered by a test with a stubbed player), and a real poster in the page header (the demo series has none, so the screenshots show the hatched placeholder).

## Proposals for later specs

- "+ Word" on the book vocabulary page.
- Three or more words per episode in the demo data, so that a freshly seeded database shows the page as in the screenshots.
- Keep the search text and the switch of the vocabulary pages in the address.
- Edit or delete a sighting from its row, without opening the word panel.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api` (carried over from Reports 0020 and 0021).
- Split the bundle: it is 864 kB.

## Open questions

1. Rows: do you keep 8 px of padding and ten rows on a screen, or do you prefer 12 px (rows of 57 px) and eight rows?
2. Should "Collapse all" leave the seasons open and only collapse the episodes?
3. Should a watched episode read "Mark watched again" on its control?
4. Do you want "+ Word" on the book vocabulary page?
