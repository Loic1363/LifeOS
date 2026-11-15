# LifeOS — architecture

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
| packages/contracts | Request and response types shared by the API and the web app |
| infra | Container definitions for the database services |

packages/contracts depends only on zod. apps/api and apps/web may depend on packages/contracts, never on each other.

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
| Style | apps/web/src/style | Design tokens and themes. The only place where colors, fonts and sizes are defined. |
| UI | apps/web/src/ui | Generic presentational components built on the tokens. |
| Data | apps/web/src/data | API client and data access, using packages/contracts. |
| Features | apps/web/src/features | Screens and feature components. |
| App | apps/web/src/app | Entry point, routing, providers. |

## Drink instants and the alcohol-free stretch
ADR-0019. Each layer keeps its usual role:

| Layer | Content |
|---|---|
| Database | Table `drink_time` holds the recorded instants of alcoholic drinks, beside the servings of ADR-0009, whose quantities are unchanged. A log day covers 05:00 to 05:00 in Europe/Brussels. |
| Domain | `apps/api/src/domain/day` validates recorded instants, computes the fallback instant of a drink without one, and derives the current and the longest alcohol-free stretch. Fallbacks and stretches are computed, never stored. |
| Application and interface | `GET /api/alcohol-free-stretch` returns the start of the current stretch and the longest stretch, or a no-data state. The day endpoints carry the recorded instants as `drinkTimes`. |
| Contracts | `packages/contracts` describes both. |
| Web | The browser counts the elapsed time from the start it received; the server never streams. |

## Outings and people
ADR-0024. An outing replaces the evening of ADR-0009.

| Layer | Content |
|---|---|
| Database | `outing` (log day, position, description, start minute, end minute; an end above 1439 is on the next calendar day), `person` (name, normalised name, unique) and `outing_person`. Check constraints keep a description that is not blank, an end only with a start, an end after its start and at most 24 hours later. Removing a day removes its outings. |
| Domain | `apps/api/src/domain/day/outing` validates an outing and the outings of a day, places an end earlier than the start on the next day, and gives the latest end of a day, which is the fallback instant of a drink without a time (ADR-0019). `apps/api/src/domain/people` normalises names (case, accents, spaces), orders people and counts the outings of each person over thirty days. `apps/api/src/domain/calendars/outing-occurrences` turns each outing into a calendar item on its time range, or an all-day item without times. |
| Application and interface | The day routes carry `outings`. `GET /api/people` lists the known names; `GET /api/people/seen` counts outings per person over the thirty days ending on a day. A person named on no outing any more is deleted when a day is saved or cleared. The calendar source is `outings`, named "Outings". |
| Contracts | `packages/contracts/src/day/outing.ts` and `people/people.ts`. |
| Web | `features/daily-entry/OutingsSection` is the "Outings" card of the entry panel, saved with the day; `ui/NamesField` is the comma-separated people field with suggestions. Today lists the outings of the day and the Social page lists the people seen and the outings. |

## Evolution score
ADR-0016, ADR-0017 and ADR-0023. The rules live in `apps/api/src/domain/score` and nothing is stored.

| Pillar | Criteria |
|---|---|
| Health, 400 | Sleep, alcohol, running and weight plan, 100 each |
| Learning, 300 | English episodes (120, viewings with English audio), reading (120, pages derived as ADR-0021) and vocabulary (60, senses counted on the log day of their first sighting) |
| Social, 300 | Outings |

Learning and Social are weekly-capped (`weekly-capped`): over the thirty days ending on a date, each ISO week counts at most its weekly target, an edge week having its target prorated by its days in the window, and a criterion earns its maximum times the capped total over the total target. The four weekly targets are goals with the defaults 5, 100, 30 and 2. `GET /api/score` rounds each criterion, then adds; `GET /api/score/history` computes one total per ISO week with the current rules and targets.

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
| Web | Learning is an area with its own colour. `features/learning` holds the page at `/areas/learning` (Series and Books views, search, detail panels), the Learning card of the entry panel and the view functions of the Today card. `ui` gains `Cover`, `MediaTile`, `SearchCombobox` and `SelectField`. The browser only talks to the LifeOS API; covers are served by it. |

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
| Contracts | `packages/contracts/src/learning/vocabulary.ts` and `place-vocabulary.ts` (the vocabulary of a series and of a book); series, books and the learning day carry their words and counts, and a series of the library its number of words. |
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

## Principles
- Layer boundaries are enforced by lint rules, so a violation fails the build.
- All visual styling lives in the style layer.
- The database schema changes only through versioned migrations.
- Every public behavior has tests.
