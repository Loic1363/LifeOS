# External catalogs: TVmaze and Open Library

Reference for the Learning catalog (ADR-0021). It records what the two services document and what 87 read-only requests returned on 2026-11-14, sent at least 1.2 s apart with a generic User-Agent and no personal data, followed by one run of the finished application against both services. Only the API calls these services; the browser never does.

Each finding is marked:

- **confirmed by probe**: seen in a real response.
- **documented only**: stated by the service, not seen in a response.

## Sources

| Service | Address | Content |
| --- | --- | --- |
| TVmaze API | https://www.tvmaze.com/api | Endpoints, caching, rate limit, licence |
| Open Library APIs | https://openlibrary.org/developers/api | Usage guidelines, rate limits, identification |
| Open Library search | https://openlibrary.org/dev/docs/api/search | Search parameters, editions inside works |
| Open Library covers | https://openlibrary.org/dev/docs/api/covers | Cover addresses, sizes, limits |

Neither service needs a key.

## Summary

| | TVmaze (series) | Open Library (books) |
| --- | --- | --- |
| Search | `GET https://api.tvmaze.com/search/shows?q=` | `GET https://openlibrary.org/search.json?q=&lang=&limit=&fields=` |
| Detail | `GET /shows/:id?embed[]=episodes` | `GET /books/:edition.json` |
| Image | `https://static.tvmaze.com/…` (address given in the show) | `https://covers.openlibrary.org/b/id/:coverId-L.jpg?default=false` |
| Response time, search | 28 to 215 ms, once 1.1 s | 0.2 to 1.1 s, once 3.8 s with a prefix |
| Response time, detail | 59 ms for 202 episodes (150 kB) | 0.2 s |
| Response time, image | 51 to 165 ms (14.5 kB) | 1.1 to 1.8 s (30 kB), through a redirect to archive.org |
| Stated rate limit | at least 20 calls per 10 s per IP, then HTTP 429 | 1 request per second; 3 per second when identified |
| Terms | CC BY-SA: credit TVmaze with a link | cache when possible, courtesy link appreciated |

## TVmaze

### Search (confirmed by probe)

`GET /search/shows?q=<text>` returns a JSON array of at most 10 `{ score, show }` items, best first. An unknown text returns `[]`.

| Field of `show` | Type | Use |
| --- | --- | --- |
| `id` | int | Identifier, stable; the key of a stored series |
| `name` | string | Name |
| `premiered`, `ended` | `yyyy-MM-dd` or null | Years shown beside the name |
| `network.name`, `network.country.code` | string | Broadcaster; null for a web-only show |
| `webChannel.name` | string | Streaming service when `network` is null |
| `image.medium` | address | Poster, 210 × 295 |
| `image.original` | address | Poster in its uploaded size (172 kB for The Office) |
| `url` | address | Page of the show on tvmaze.com, used for the credit link |
| `language`, `status`, `genres`, `runtime`, `rating`, `summary`, `externals` | — | Present, not used |

`image` is null when a show has no poster.

### Show with its episodes (confirmed by probe)

`GET /shows/:id?embed[]=episodes` returns the show with `_embedded.episodes`, in one call. An unknown id answers HTTP 404 with `{ "name": "Not Found", "status": 404 }`.

| Field of an episode | Type | Use |
| --- | --- | --- |
| `id` | int | Identifier, stable; the key used by a refresh |
| `season`, `number` | int | Position; `number` is null for a special |
| `name` | string | Title |
| `airdate` | `yyyy-MM-dd`, may be empty | Air date |
| `type` | string | `regular`, or a kind of special |
| `airtime`, `airstamp`, `runtime`, `rating`, `image`, `summary` | — | Present, not used |

- Specials are left out by default and only come with `?specials=1`. LifeOS does not ask for them, and ignores any episode without a number.
- `embed[]=seasons` also exists. Each season has `number`, `episodeOrder`, `premiereDate` and `endDate`. `episodeOrder` is the announced count and disagrees with the real list (The Office: season 7 announces 26 and has 27, season 9 announces 27 and has 25), so LifeOS counts the stored episodes and does not read seasons.

### Limits and terms (documented only)

- Rate limit: at least 20 calls every 10 seconds per IP address; beyond it HTTP 429. TVmaze asks clients to back off for a few seconds and retry.
- Answers are cached for 60 minutes by TVmaze; every probed answer carried `cache-control: public, max-age=3600`.
- Images can be cached for ever: the content behind an image address never changes.
- A descriptive User-Agent is recommended, not required.
- Licence CC BY-SA: the data can be used freely when TVmaze is credited, for example by a link to the show's page.

No rate-limit header was returned and no 429 was received during the probe.

### Titles tested (confirmed by probe)

| Typed | Result |
| --- | --- |
| `the office` | The Office (NBC, 2005–2013, id 526) first, then four other shows of the same name (BBC Two 2001, Prime Video 2024, JioHotstar 2019, CBS 1995): years and broadcaster are needed to tell them apart. 9 seasons, 202 numbered episodes, one special without a number |
| `the office us` | The Office (NBC) alone |
| `friends` | Friends (NBC, 1994–2004, id 431) first. 10 seasons, 236 episodes |
| `office` | The Office (NBC) first |
| `breaking`, `stranger` | Breaking Bad first; Stranger Things second |

### Unfinished words (confirmed by probe)

TVmaze matches whole words and tolerates small typos ("a fuzziness value of 2"). It does not match the beginning of a word.

| Typed | Result |
| --- | --- |
| `the offic`, `offic` | The Office found |
| `the offi`, `the off` | not found |
| `breaking b`, `stranger th` | no result at all |
| `frien`, `friend` | Friends not listed |

LifeOS therefore sends the typed text and, when it holds several words, also the text without its last word. From that second answer it keeps only the names that contain what was typed, and lists such names first: `breaking b` gives Breaking Bad, `stranger th` gives Stranger Things, and `the office` gains nothing from the search for `the`. A single unfinished word stays as TVmaze answers it: `frien` does not find Friends, `friends` does.

## Open Library

### Search (confirmed by probe)

`GET /search.json?q=<text>&lang=<fr|en>&limit=<n>&fields=<list>` returns `{ numFound, docs }`. Each document is a work, with the one edition that best matches the text and the language in `editions.docs[0]`.

| Field | Type | Use |
| --- | --- | --- |
| `key` | `/works/OL…W` | Work identifier |
| `title` | string | Title of the work, often the original one |
| `author_name` | string[] | Authors |
| `first_publish_year` | int | Year |
| `number_of_pages_median` | int | Median page count of the editions; absent for some works |
| `cover_i` | int | Cover identifier of the work |
| `language` | string[] | Languages of all editions (`fre`, `eng`, …) |
| `editions.docs[0].key` | `/books/OL…M` | Edition identifier |
| `editions.docs[0].title` | string | Title of that edition, in its language |
| `editions.docs[0].language` | string[] | Language of that edition; absent for some |
| `editions.docs[0].cover_i` | int | Cover of that edition; absent for some |
| `editions.docs[0].publisher`, `publish_date`, `isbn` | — | Present, not used |

- `lang` prefers an edition in that language without excluding other works: `atomic habits` with `lang=fr` gives the edition "Un rien peut tout changer !" (Larousse, 2019); without it, the English edition.
- The edition inside a search result has no page count. `fields` must list every wanted field; `editions` must be listed for the edition to come.
- Accents and apostrophes can be typed or left out: `l'étranger` and `l etranger` give the same first result.

### Edition (confirmed by probe)

`GET /books/:edition.json` returns the edition. `number_of_pages` (int) is its own page count and is absent from many editions. `languages` is `[{ key: "/languages/fre" }]`, `covers` a list of cover identifiers. An unknown edition answers HTTP 404 with `{ "error": "notfound" }`.

### Covers (confirmed by probe)

`GET https://covers.openlibrary.org/b/id/<coverId>-<S|M|L>.jpg` redirects to archive.org and returns a JPEG (M: 14 kB, L: 30 kB). A missing cover returns a 43-byte blank image, or HTTP 404 with `?default=false`, which LifeOS uses.

### Limits and terms (documented only)

- Rate limit: 1 request per second by default; 3 per second for requests identified by a User-Agent holding an application name and a contact email or phone number.
- Covers asked by cover identifier are not rate limited; by ISBN, 100 requests per 5 minutes per IP.
- Requests should be useful and made on behalf of a person, answers cached when possible; no bulk download, no crawling of covers.
- A courtesy link back to Open Library is appreciated.

No rate-limit header was returned during the probe.

### Titles tested (confirmed by probe)

| Typed | Result |
| --- | --- |
| `le petit prince` | First result, 700 editions, a French edition chosen, cover, median 96 pages |
| `l'étranger` | First result (Camus, 470 editions); the Folio edition has a cover and 194 pages of its own; median 143 |
| `l'étranger camus` | Same first result |
| `atomic habits` | First result; the English edition (Random House Business, 2018) has 320 pages; median 322 |
| `atomic habits`, French preferred | "Un rien peut tout changer !" with a cover and no page count of its own |

### French books (confirmed by probe)

Classics and translations are well covered. Recent French novels are found, but not always complete:

| Novel | Found | Cover | Page count |
| --- | --- | --- | --- |
| La plus secrète mémoire des hommes (2021) | yes | yes | 448 (median) |
| L'anomalie (2020) | yes, by title | yes | 340 (median) |
| Chien 51 (2022) | yes | yes | 290 (median) |
| Jacaranda (2024) | yes | yes | 381 (median) |
| Houris (2024) | yes | yes | none |
| Veiller sur elle (2023) | yes | none | none; no language either |

- Adding the author can hide the book: `l'anomalie le tellier` returns only a study guide, `l'anomalie` returns the novel first.
- A page count is usually the median of the editions, not the count of the copy in hand. This is why the page count stays editable and why a book can be entered by hand.

### Unfinished words (confirmed by probe)

Open Library matches whole words: `atomic hab` returns nothing and `veiller sur el` returns another book.

A prefix (`hab*`) matches unfinished words, but a prefix alone loses whole words: `la plus secrète mémoire des hommes*` returns nothing, while the same title without the star is found first. Asking for the word or its prefix works in both cases.

| Typed | Sent | Result |
| --- | --- | --- |
| `atomic hab` | `atomic hab*` | Atomic Habits first, 0.5 to 1.1 s |
| `atomic hab` | `atomic (hab OR hab*)` | Atomic Habits first, 4.3 s |
| `atomic habits` | `atomic (habits OR habits*)` | Atomic Habits first, 0.3 s |
| `veiller sur ell` | `veiller sur (ell OR ell*)` | Veiller sur elle first, 0.6 s |
| `les misérab` | `les (misérab OR misérab*)` | Les Misérables first, with or without the accent |
| `la plus secrète mémoire des hommes` | `… des hommes*` | nothing |
| `la plus secrète mémoire des hommes` | `… des (hommes OR hommes*)` | the novel first, 0.7 s |
| `project hail mary` | `project hail (mary OR mary*)` | Project Hail Mary first, 0.8 s |
| `l'etran` | `l'etran*` | L'étranger not found |

LifeOS sends the last word as `(word OR word*)` when it has at least three letters and no apostrophe. A last word with an apostrophe is sent as typed, so `l'étran` finds nothing and `l'étranger` finds the book.

## How LifeOS uses the services

| Rule | TVmaze | Open Library |
| --- | --- | --- |
| Pause between two requests | 0.5 s | 1 s; 0.34 s when identified |
| Timeout | 5 s | 8 s; 10 s for a cover |
| Search cache, in memory | 10 minutes | 10 minutes |
| Requests for one search | 1, or 2 when several words are typed | 1 |
| Requests to add | 1 for the show and its episodes, 1 for the poster | 1 for the edition, 1 for the cover |
| User-Agent | `LifeOS` | `LifeOS`, or `LifeOS (<contact>)` when identified |

- **Identification.** The optional variable `OPEN_LIBRARY_CONTACT` of the root `.env` holds a contact address. When it is set, it is sent to Open Library in the User-Agent and the pause drops to a third of a second. It is never sent to TVmaze and never stored in the repository.
- **Failures.** A timeout, an unreachable service, HTTP 429, a server error or an unreadable body all make the search route answer HTTP 503 with the code `catalog_unavailable`. The page says so and offers "Try again", and manual entry for a book. Nothing stored is touched.
- **Offline.** A series is stored with its episodes and poster, a book with its cover. The library, the detail panels and the covers are answered from the database alone.
- **Posters and covers.** The TVmaze medium poster (210 × 295) and the Open Library large cover are stored. When the image cannot be fetched, the series or the book is stored without it and shows the placeholder; refreshing a series tries again.
- **Page count.** The page count of the chosen edition is used when it has one, otherwise the median of the work. An edition can be an unusual one: on 2026-11-14 the first English edition of Project Hail Mary had 794 pages against a median of 496, and the first French edition of La plus secrète mémoire des hommes 461 against 448. The page count stays editable.
- **Refresh.** On demand only. Episodes are matched by their TVmaze identifier; an episode that TVmaze no longer lists is removed only when it has no viewing.
- **Credit.** The series panel links to the show's page on TVmaze, and the book panel to the book's page on Open Library.
