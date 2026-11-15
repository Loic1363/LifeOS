# Report 0020 — Vocabulary, and fixes after Report 0019

## Status

Complete. The ten acceptance criteria are met. Six things to read first:

- **Your API is stopped and `lifeos` does not have the new migration.** Run `npm run db:migrate`, then `npm run dev:api`. Do not start the API before migrating: the series panel, the book panel and the Learning card now read the vocabulary tables.
- **I stopped your API at your request.** `npm run dev:api` was listening on port 4000 (root process 9908, API process 16196). At 20:55 I ended that process tree only. Your terminal and your web server on 5173 (31460) were left alone; the web server is still running.
- **Two rules changed after the plan, because of the live run.** The senses that Wiktionary gives in French are now listed first: for "work out", the exercise sense was tenth and hidden behind "Show all 14 meanings"; it is now second. And the usage labels in front of a definition ("(intransitive)") are no longer sent to the translator, which was translating them. See Deviations 1 and 2.
- **Seeding the test database:** `npm run db:seed -- lifeos_test`. Plain `npm run db:seed` refuses `lifeos` and names that command.
- **Today's MyMemory allowance is partly used.** The exploration and the live run sent about 3,500 of the 5,000 characters allowed per day from this address (my estimate, the service does not report it). If you try the add panel tonight you may see "Today's translation allowance is used up"; the meanings still show.
- **"Bird Box" was an Open Library record, not a mapping error.** Typing `birdbox` in one word returns an orphan work with no cover and an author record literally named "Malerman Josh". Details under Fixes.

`lifeos` was not modified: same row counts and the same eight migrations at 20:55 and at 22:09.

`docs/reports/0020-progress.md` was updated after each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root at 22:07 on Saturday 14 November 2026, after the last code change; the integration tests ran last.

| Command                    | Result                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run build`            | passes                                                       |
| `npm run lint`             | passes, no error and no warning                              |
| `npm run format:check`     | passes                                                       |
| `npm run test`             | contracts 13 files / 184 tests, api 89 / 1494, web 67 / 1459 |
| `npm run test:integration` | 10 files / 135 tests                                         |

| Moment                   | contracts | api       | web       | integration |
| ------------------------ | --------- | --------- | --------- | ----------- |
| Start of the task (0019) | 12 / 169  | 82 / 1333 | 62 / 1381 | 9 / 119     |
| After Phases 1 and 2     | 13 / 184  | not run   | not run   | 10 / 134    |
| After Phases 3 and 4     | 13 / 184  | 87 / 1457 | not run   | not run     |
| After Phase 5            | 13 / 184  | 89 / 1492 | not run   | 10 / 135    |
| After Phases 6 to 8      | 13 / 184  | 89 / 1492 | 67 / 1459 | not run     |
| End                      | 13 / 184  | 89 / 1494 | 67 / 1459 | 10 / 135    |

The production script is 842.73 kB (254.19 kB gzipped) and the stylesheet 118.58 kB. The bundler still prints its notice about chunks over 500 kB.

### Dictionary and translation services (Part A)

`docs/learning/dictionary-services.md` records the endpoints, the fields, response times, stated limits, the nine words tested, the combination you chose, the option not retained (French Wiktionary meanings from kaikki.org) and how LifeOS uses each service. 135 read-only requests were sent before the plan, then the finished application was run against the services.

| Need | Source | Without a key |
| --- | --- | --- |
| Senses, part of speech, examples, phonetics | FreeDictionaryAPI.com (Wiktionary), one request | yes |
| French of a sense | the Wiktionary translation of that sense, when it has one | yes |
| French of a sense without one | machine translation of its definition, 12 senses at most: MyMemory, or DeepL when `DEEPL_API_KEY` is set | yes, 5000 characters a day |
| French of a term no dictionary knows | machine translation of the term, as a suggestion | yes |
| Pronunciation | MP3 address from kaikki.org, file from Wikimedia Commons | yes |

`DEEPL_API_KEY` and `MYMEMORY_CONTACT` are optional, empty in `.env.example`, and documented in the README.

### Model and migration (Part B, ADR-0022)

Migration `20261114220000_vocabulary`, one file, four tables and two enumerations:

| Table | Content |
| --- | --- |
| `learning_word` | term, normalised term (unique), phonetics, Wiktionary address, pronunciation |
| `learning_sense` | part of speech, definition, French translation, example, source (dictionary or own), own note |
| `learning_sighting` | a sense met in an episode, or in a book with an optional page, on a log day, with the line and a context note |
| `learning_word_audio` | media type and bytes of a pronunciation |

- Check constraints: exactly one place per sighting, a page only with a book and from 1, a definition for every dictionary sense, a translation or an own note for every sense, a term that is not blank.
- A sighting cannot lose its episode: the foreign key restricts the deletion, and a refresh keeps an episode that has a sighting. Removing a series or a book removes its sightings and keeps the words.
- Applied to `lifeos_test` with `prisma migrate deploy` (nine migrations); `prisma migrate diff` between `lifeos_test` and the schema reports no difference. `lifeos` holds eight migrations and no vocabulary table.
- ADR-0022 is recorded with the headings of ADR-0019 and the sentence you amended; its text equals the spec block with that one change (compared programmatically).
- A term is normalised for matching: case, spaces and apostrophe variants. An own sense may have no definition; every sense needs a French translation or an own note.

### Interface (Part C)

- **Add panel.** Opened by "+ Word" on each episode of the series panel, on each episode of the day in the entry panel Learning card, and in the book panel (with a page field). It takes the place of the open panel and gives it back on "Done". The term is typed large; the meanings are a list of choices with the French first, then the part of speech, the definition and an example; "machine translation" is plain muted text. After a choice come the French (editable), an own note, the day, the line heard and a context note. After "Save" the panel stays open and empty for the next word.
- **Existing word.** The panel says the word is already in the vocabulary and asks "Same meaning" (pick a stored meaning, add a sighting) or "Other meaning" (the dictionary senses not stored yet, or "Write my own meaning").
- **Failures.** "The dictionary can't be reached." with "Try again" and the manual fields; "No dictionary entry for …" with the machine suggestion; a plain sentence when the translation allowance is used up or the translator cannot be reached.
- **Series panel.** Each episode shows "2 words" and expands to list them with their meaning; a word opens its panel. The season header reads "12 of 25 episodes · 10 words".
- **Vocabulary view** (`?view=vocabulary`): one hairline row per word with its French meanings, the latest line heard as quoted text, where it was last met and how many times. Search, "Met in" (everywhere, a series, a book), then season and episode, and a sort (Recent, A to Z, Most met). A list at 390 px.
- **Word panel** (`?word=id`): term, phonetics, play button, "Met 4 times · last in The Office S3 E12", "Also met in The Office S3 E13, Friends S2 E3", each meaning with its source, definition, example, own note, "Edit meaning" and "Remove meaning" (confirmation in the page), and each sighting with its day, line, context note, a link to the series or the book and a delete control. "Remove word" asks `Remove "work out" with its 2 meanings and 4 sightings?`. The Wiktionary page and FreeDictionaryAPI.com are credited.
- **Book panel.** A "Words" card lists the words of the book with their page.
- The frontend-design skill was used for the add panel and the Vocabulary view, inside the direction A rules: one typeface, hairlines, no badges, no tags.

### Fixes (Part D)

1. **Day cards.** Four columns at desktop widths, so eight cards fill two rows; one column at 390 px, unchanged. Measured at 1920 px: columns at 264, 669, 1075 and 1480 px, rows at two heights.
2. **Mood and energy.** New tokens `--color-card-neutral-tint` (`#f5f5f5`) and `--color-card-neutral-edge` (`#6b6b6b`); "Not logged" keeps the hatch.
3. **Book covers.**
   - When the chosen edition has no cover, or its cover cannot be fetched, the API reads the editions of the work and takes the first cover that can be fetched, three attempts at most. Live: the English edition `OL44150686M` of "Bird Box" has no cover; the book was stored with the cover of the French edition of the same work.
   - "Change cover" in the book panel uploads a JPEG, PNG or WebP image, also for a book entered by hand. The browser shrinks it to 1200 px on its longest side as JPEG; the API accepts 2 MB at most and reads the type from the bytes.
   - **What Open Library holds for the failed case.** Typing `birdbox` in one word returns first the work `OL27678291W` "Birdbox", imported from an Amazon record on 2022-03-04, with one edition (`OL37738984M`, publisher Brainfood, 2019), no cover on the work or the edition, and its own author record `OL10335317A` whose name is literally "Malerman Josh". Typing `bird box` in two words returns the works of "Josh Malerman" (`OL7239758A`), all with covers. The mapping shows what Open Library sends, so it was not changed. The fallback cannot help that orphan work, which has no other edition; "Change cover" can.
4. **Series posters.** The larger TVmaze image is stored, the 210 × 295 one only when the larger cannot be fetched. Live: The Office went from no poster to 172,634 bytes on a refresh (14,523 bytes in Report 0019); Friends was added with 114,618 bytes. A refresh replaces a stored small poster (tested).
5. **`db:seed`.** It refuses any database whose name does not end with `_test`. `npm run db:seed -- lifeos_test` takes the credentials from `.env` and the name from the command line, and creates the test database when it is missing. README updated. Run for real: plain seeding against a database named `lifeos` answered `db:seed refuses to write demo data into lifeos: it only seeds a database whose name ends with _test. Run "npm run db:seed -- lifeos_test".`; I ran that check against an address that reaches no database, so that `lifeos` could not be touched even by a faulty guard.

### Live check (test database, real services, no key)

Built API on port 4100 and Vite on 5174 against `lifeos_test`, seeded with `npm run db:seed -- lifeos_test` (368 days, The Office with 72 episodes, 4 books, 26 words with 27 senses and 36 sightings).

| Step | Result |
| --- | --- |
| Lookup "work out" | 14 senses, 2 with dictionary French ("calculer", "s'entraîner"), 12 by machine, phonetics, pronunciation; 3.9 s, then 0.5 s from the cache |
| Lookup "workout", "awkward", "get along" | 3, 5 and 3 senses; 1.2 to 1.3 s |
| Lookup "that's what she said" | 1 sense, machine French, pronunciation; 1.3 s |
| Lookup "nevertheless" | 1 sense with eight French words from the dictionary; 0.25 s |
| Lookup "bummer" | 7 senses, "déception, flop" from the dictionary; 2.0 s |
| Lookup "to pull a prank" | no entry; suggestion "faire une farce" |
| Lookup "assistant to the regional manager" | no entry; suggestion "adjoint au directeur" |
| Lookup "Working out" | answered for "work out", its base form |
| Add "work out" in the page, on S3 E13 | exercise sense, line "I'm working out today" and a context note: a word, a sense and a sighting stored; pronunciation stored (19,032 bytes, `audio/mpeg`) |
| Type "work out" again | "Same meaning" and "Other meaning" offered; "Same meaning" added a sighting; "Other meaning" added "bien se passer, marcher" with an own note |
| Sighting in Friends S2 E3 | the word panel reads "Also met in The Office S3 E13, Friends S2 E3" |
| Vocabulary view | 26 words; The Office, Season 3, "Most met" gives 10 of 26; searching "passer" gives 1 of 26 |
| Play button | the browser fetched `/api/learning/pronunciations/1`, 200, 19,032 bytes |
| Word by hand through the API | "to pull a prank", phrase, no definition, "faire une farce": 201 |
| Cover upload through the API | 200 twice, a new cover address each time; a text file sent as `image/png` answered 400 "must be a JPEG, PNG or WebP image" |
| Requests from the browser | none outside its own origin, in every scenario |
| At 390 px | document 390 px wide, add panel and word panel 390 × 844 |

### Screenshots

In `docs/reports/0020-vocabulary/`, taken with headless Edge 157 on `lifeos_test` on Saturday 14 November 2026 around 22:05. The data is the demo data plus what the live run added.

| File | Content |
| --- | --- |
| `add-word-senses.png` | "work out" typed on S3 E13, its meanings with French |
| `add-word-existing.png` | "work out" typed again: Same meaning / Other meaning |
| `series-panel-words.png` | The Office: words per episode, three episodes expanded, season totals |
| `vocabulary-view-1920.png` | Vocabulary view at 1920 × 1080 |
| `word-panel-1920.png` | "work out": two meanings, four sightings, "Also met in" |
| `entry-panel-word.png` | Entry panel Learning card with "+ Word" on the episodes of the day |
| `today-day-cards-1920.png` | Today: eight day cards in two rows of four, Mood and energy tinted |
| `book-cover-fallback.png` | "Bird Box" with the cover of another edition, and "Change cover" |
| `vocabulary-390.png` | Vocabulary view at 390 px, full height |
| `add-word-390.png` | Add panel at 390 × 844 |

### Development database

Row counts of `lifeos`, read-only (`default_transaction_read_only` on):

| Table                     | Start (20:55) | End (22:09) |
| ------------------------- | ------------- | ----------- |
| day_log                   | 261           | 261         |
| drink_serving             | 7             | 7           |
| drink_time                | 6             | 6           |
| goals                     | 1             | 1           |
| garmin_daily_summary      | 209           | 209         |
| garmin_sleep              | 199           | 199         |
| garmin_activity           | 8             | 8           |
| garmin_sync               | 17            | 17          |
| calendar                  | 1             | 1           |
| calendar_event            | 1             | 1           |
| learning_series           | 1             | 1           |
| learning_episode          | 202           | 202         |
| learning_viewing          | 1             | 1           |
| learning_book             | 1             | 1           |
| learning_reading_progress | 0             | 0           |
| learning_cover            | 1             | 1           |
| \_prisma_migrations       | 8             | 8           |

`lifeos` has no `learning_word` table.

### Acceptance criteria

- [x] 1. `docs/learning/dictionary-services.md` exists with the findings of Part A.
- [x] 2. The migration exists as a file and applied cleanly to `lifeos_test`. `lifeos` was not modified.
- [x] 3. Typing "work out" offers 14 senses with French; choosing the exercise sense with the line "I'm working out today" and a context note stored a word, a sense and a sighting on S3 E13. Verified by tests and live.
- [x] 4. Adding "work out" again offers Same meaning / Other meaning, and both paths work. Verified by tests and live.
- [x] 5. A word is entered entirely by hand with the services unreachable; stored words, senses and pronunciation answer without one request to a service. Verified by tests with the network cut.
- [x] 6. The series panel shows words per episode and season; the Vocabulary view filters, searches and sorts; the word panel shows every sighting and the other works. Verified by tests and live.
- [x] 7. Today shows eight day cards in two rows of four at 1920 px, Mood and energy with a neutral tint. A book whose edition has no cover gets a cover of the same work, and an uploaded cover replaces any cover. New and refreshed posters are the larger image. `db:seed` refuses the development database.
- [x] 8. Tests cover the service clients on recorded responses (12 fixtures, no network), normalisation and duplicate detection, Same meaning / Other meaning, sightings on episodes and books, deletions, offline behaviour, the cover fallback and upload, and the seed guard.
- [x] 9. Build, lint, format:check, test and test:integration pass; counts above.
- [x] 10. The ten screenshots are in `docs/reports/0020-vocabulary/`.
- [x] No comment in the new code files (scanned), no Git command, no new dependency (no manifest and no lock file changed), no instruction file addressed to development tools, no file mentioning the tools used to produce the code (scanned).

## Commands

- `npm run build`, `lint`, `format:check`, `test` and `test:integration`.
- Per workspace: `npx vitest run`, `npx tsc --noEmit`, `npx eslint`, `npx prettier --write`, `npx prisma format`, `npx prisma validate`, `npx prisma generate`.
- Stopping your API, at your request: `taskkill /PID 9908 /T /F`.
- Database states: `psql` inside the `lifeos-postgres-1` container; every read of `lifeos` with `default_transaction_read_only` on.
- Migration: `npx prisma migrate diff --from-config-datasource --to-schema` to write the SQL, then `npx prisma migrate deploy` and the same diff again, each with `DATABASE_URL` pointing to `lifeos_test`.
- Seeding: `npm run db:seed -- lifeos_test`.
- Service exploration: Node scripts using the platform fetch, kept outside the repository with the saved responses; twelve documentation pages were read for the stated limits and terms.
- Verification, with scripts kept outside the repository:
  - API: the built `dist/main.js` with `API_PORT=4100`, `DATABASE_URL` pointing to `lifeos_test`, `GARMIN_SYNC_INTERVAL_MINUTES=0`, and empty Garmin, Open Library, DeepL and MyMemory variables;
  - web: the Vite server on port 5174 with `--strictPort` and `API_PORT=4100`;
  - the live check through the API, then headless Edge with its own temporary profile, extensions and sync off, on DevTools port 9337.
- My API on 4100 was stopped, rebuilt and restarted twice during the live run, for the two corrections.
- At the end:
  - `lifeos_test` holds nine migrations and the empty default calendar; the integration tests ran last on it;
  - my processes are stopped; nothing listens on 4100, 5174 or 9337;
  - nothing listens on port 4000: your API stays stopped until you migrate and restart it;
  - your web server on 5173 (31460) is running;
  - the database containers are running.

## Changes

### Documents

- `docs/specs/0020-vocabulary.md`: the spec, verbatim, with the plan approval.
- `docs/decisions/ADR-0022-vocabulary-from-series-and-books.md`.
- `docs/learning/dictionary-services.md`.
- `docs/architecture.md`: a section "Vocabulary" with the layers and the routes; the cover upload route.
- `README.md`: the seed command and its guard, the demo vocabulary, covers and posters, a Vocabulary section (variables, routes).
- `docs/reports/0020-vocabulary.md` and `docs/reports/0020-vocabulary/` (ten images).
- `docs/reports/0020-progress.md`: created, maintained, deleted.
- `.env.example`: `DEEPL_API_KEY=` and `MYMEMORY_CONTACT=`, empty.

### Contracts

- New `learning/vocabulary.ts` and `learning/vocabulary.spec.ts`.
- `learning/shared.ts` (a word of a place), `books.ts` (words, sighting count, upload limits), `series.ts` (words per episode, word count per season, sighting count), `learning-day.ts` (word count per episode of the day), `common/error.ts` (`dictionary_unavailable`), `index.ts`, `learning.spec.ts`.

### API

- **Prisma:** `schema.prisma` and the migration `20261114220000_vocabulary`.
- **Domain** (`domain/learning`): `vocabulary-term.ts`, `vocabulary.ts`, `vocabulary-list.ts`, `vocabulary-places.ts`, `cover-file.ts`, two specs.
- **Application** (`application/learning`): `dictionary.ts`, `vocabulary-repository.ts`, `look-up-word.ts` with its spec, `manage-vocabulary.ts`; changed `catalogs.ts`, `book-repository.ts`, `manage-books.ts`, `manage-series.ts`, `get-learning-day.ts`.
- **Infrastructure:**
  - `dictionary/`: `free-dictionary-mapping.ts`, `free-dictionary-client.ts`, `kaikki-client.ts`, `my-memory-translator.ts`, `deepl-translator.ts`, `translation-text.ts`, `create-dictionary-services.ts`, one spec;
  - `catalogs/`: `catalog-http.ts` (text and file downloads, POST, extra headers), `open-library-client.ts`, `open-library-mapping.ts`, `tvmaze-mapping.ts`, two specs;
  - `database/`: `prisma-vocabulary-repository.ts` with its integration spec, `prisma-series-repository.ts`, `prisma-book-repository.ts`, two integration specs.
- **Interface:** `learning/vocabulary.controller.ts` with its spec, `vocabulary-response.ts`, `learning-response.ts`, `series.controller.ts`, `books.controller.ts`, `learning.module.ts`, two controller specs; `configuration/dictionary-configuration.ts` with its spec, `configuration.module.ts`; `validation/contract-pipes.ts`, `api-exception.filter.ts`; `configure-app.ts`, `main.ts`; `repository/repository.module.ts`; `learning-contracts-agreement.spec.ts`; `demo/demo-data-database.ts`; three specs for the seeding arguments or the application type.
- **Demo:** `application/demo/demo-vocabulary.ts`, `demo-vocabulary-words.ts`, `demo-vocabulary.spec.ts`, `generate-demo-data.ts`, `demo-data-summary.ts`, `demo-data-seeding.ts` and their specs; `scripts/demo-seed.ts`, `seed-database.ts`, `demo-seed.spec.ts`.
- **Tests:** `test/fake-catalog-server.ts`, `fake-learning-repositories.ts`, `learning-test-api.ts`, `start-test-api.ts`, `integration/create-test-database.ts`, `integration/global-setup.ts`, `integration/test-database.ts`, `dictionary-fixtures/` (12 recorded responses, trimmed), `catalog-fixtures/open-library-work-editions.json`.

### Web

- **Style:** `tokens/theme.ts`, `themes/light.ts` (neutral card), `tokens/scale.ts` (three sizes), `format/learning.ts` with its test, `index.ts`, `tokens.test.ts`.
- **UI:** `EntryCard/EntryCard.module.css`.
- **Data:** `endpoints/vocabulary-endpoints.ts` with its test, `queries/vocabulary-queries.ts`, `queries/query-keys.ts`, `endpoints/learning-endpoints.ts`, `queries/learning-queries.ts`, `index.ts`.
- **Features:**
  - `learning/`: `add-word.ts`, `AddWordPanel.tsx`, `VocabularyView.tsx`, `WordPanel.tsx`, `vocabulary-view.ts`, `vocabulary.module.css`, `pronunciation.ts`, `shrink-cover.ts`, `SeriesPanel.tsx`, `BookPanel.tsx`, `LearningEntrySection.tsx`, `LearningPage.tsx`, `library-view.ts`, three new test files and three extended ones;
  - `daily-entry/EntryPanel.tsx`; `today/today.module.css`, `today/day-cards-layout.test.ts`; `style-guide/ColorSection.tsx`.
- **App:** `LearningRoute.tsx`, `learning-route.test.tsx`.
- **Test helpers:** `test/fake-vocabulary-api.ts`, `test/fake-learning-api.ts`, `test/fake-api.ts`.

### Phases

| Phase | Content |
| --- | --- |
| 0 | Your API stopped, `lifeos` counts, spec, ADR-0022, dictionary-services document, progress file |
| 1 | Contracts and API domain |
| 2 | Schema, migration, repositories |
| 3 | Service clients on recorded responses |
| 4 | Use cases, vocabulary controller, wiring, counts in series, book and day responses |
| 5 | Cover fallback and upload, larger posters, seed guard, demo vocabulary |
| 6 | Web style tokens and data layer |
| 7 | Add panel, Vocabulary view, word panel, "+ Word" in the three places |
| 8 | Day cards grid, neutral card, "Change cover" |
| 9 | Architecture, README, full checks, live run, two corrections, screenshots, `lifeos` counts, report |

## Deviations

1. **Senses with a dictionary French come first.** The plan kept the order of the dictionary. In the live run the exercise sense of "work out" was tenth and hidden. The senses Wiktionary translates are the common ones, so they are now listed first, each group in dictionary order. Recorded in the services document and tested.
2. **Usage labels are not sent to the translator.** "(intransitive) To succeed…" came back as "(intransitif) Réussir…". The definition is now translated without its leading labels; the stored English definition keeps them.
3. **The add panel shows six senses,** then "Show all 14 meanings".
4. **Source of a sense whose French is rewritten.** When a dictionary sense is chosen and its French rewritten before saving, the sense stays "Dictionary": its definition is the dictionary's. Editing the definition or the translation of a stored sense later turns it to "Own", as planned. See Open questions 2.
5. **The add panel takes the place of the open panel** instead of stacking over it, so one Escape key and one focus trap are active.
6. **A "Day" field** sits in the add panel, set to the log day, or to the day of the entry panel.
7. **A separate route finds an existing word:** `GET /api/learning/vocabulary/words/match?term=`, instead of a parameter of the list.
8. **The pronunciation address travels through the browser.** The lookup gives it, the browser sends it back when the word is saved, and the API only accepts an address under `https://upload.wikimedia.org/`. The browser never fetches it.
9. **An American recording is preferred,** then the first one listed.
10. **The vocabulary list is not paginated,** and its filters are applied by the API in memory. The filters of the view live in the page, not in the address.
11. **Search covers** the term, the French translations and the own notes; not the definitions or the lines heard.
12. **Word counts are distinct words:** a word met twice in an episode counts once there, and once in its season.
13. **Removing the last meaning of a word leaves the word without meaning** in the list; "Remove word" removes it. See Open questions 3.
14. **Cover upload limits.** Above 2 MB the API answers 400 with an issue on `cover`; above 8 MB it answers 400 "request entity too large" without reading the body. The browser sends a JPEG, PNG or WebP file of 1200 px or less as it is, and re-encodes anything else as JPEG at quality 0.85.
15. **The cover fallback tries three other covers at most,** and runs only when the chosen cover is missing or cannot be fetched.
16. **The seed script creates the test database when it is missing** and still asks you to type the database name when data is there. The README sentence saying `db:reset` removes the demo data was removed with the old behaviour.
17. **The demo vocabulary holds 26 words** (the plan said about 25), with short invented lines, no pronunciation.
18. **The HTTP helper of the catalogs was extended** rather than copied (text and file downloads, POST, extra headers, HTTP 456), and the dictionary services reuse its unavailable error under their own names.
19. **No new ui component.** The choice list and the text actions are styled in `features/learning/vocabulary.module.css` with tokens only; the style guide gains the neutral card token.
20. **Not verified live:** DeepL (no key), a used-up MyMemory allowance and an HTTP 429 from the dictionary (handled and tested on written responses), the offline behaviour (tested with the network cut, not by unplugging), and "Change cover" through the file picker of a real browser: the upload was exercised live through the API, and the shrinking is unit-tested with a stubbed canvas.

## Proposals for later specs

- Offer the French Wiktionary meanings as a second group of choices.
- Read a word aloud with the browser's speech synthesis when no recording exists.
- Edit a sighting (day, line, note, place), and retry the pronunciation of a stored word.
- Remove a word automatically with its last meaning, or refuse to remove the last meaning.
- Keep the filters and the sort of the Vocabulary view in the address; paginate the list.
- Add a word from the Vocabulary view itself, choosing the episode or the book in the panel.
- Spaced-repetition review and the Learning score, on senses and sightings.
- A separate output folder for `npm run build`, so that building no longer disturbs a running `npm run dev:api`.
- Split the bundle: it is 843 kB.

## Open questions

1. Do you agree with listing first the senses that have a dictionary French (Deviation 1), or do you prefer the order of the dictionary with all senses shown?
2. When you rewrite the French of a dictionary sense while adding it, should the sense read "Own" at once, like after a later edit?
3. Should removing the last meaning of a word remove the word too?
4. The free allowance covers about eight lookups of a 14-sense word, or 25 ordinary ones, per day. Do you want to set `MYMEMORY_CONTACT` or a DeepL key after trying it?
5. Open Library keeps the orphan "Birdbox" record. Should a search result without cover, page count and language be listed after the complete ones?
