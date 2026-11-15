Task 0019 — Learning: series and books

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (external catalogs, data model, cover storage, endpoints, area colour, page structure, components, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved, except the read-only catalog exploration of Part A, whose findings go into the plan. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

Context
- Report 0018 (calendars as views) is accepted. The project lead applied its migration to lifeos.
- Learning is the second pillar of the evolution score (ADR-0016, 300 points), shown today as "Not tracked yet". It is built in three tasks: this one (series and books, with their tracking), then vocabulary, then the Learning score. This task adds no vocabulary and no score.
- Learning covers series watched to learn English, in English by preference (rewatches included), and books read in French or English.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0009, ADR-0010, ADR-0014, ADR-0015, ADR-0016, ADR-0019, docs/garmin/personal-api.md (as the model for documenting an external service), docs/reports/0017-today-direction-a.md, docs/reports/0018-calendars-as-views.md, docs/ideas.md, and the daily log, entry panel, Today and Garmin code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000: ask first. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — External catalogs (explore first, read-only)
1. Series: TVmaze public API (no key). Books: Open Library (no key). Use the platform fetch; no new dependency.
2. Before the plan, make a few read-only requests and report in the plan: the search endpoints, the fields available (series: name, years, network, image, seasons, episodes with season, number, title, air date; books: title, authors, language, page count, cover, editions), response times, rate limits stated by each service, and how well French books are covered. Test at least: "The Office" (US), "Friends", "Le Petit Prince", "L'Étranger" by Camus, "Atomic Habits", and one recent French novel of your choice.
3. Record the findings in docs/learning/external-catalogs.md, in the style of docs/garmin/personal-api.md.
4. The browser never calls these services directly: the API searches them, and stores what is added. Once a series or a book is added, LifeOS shows it, its episodes and its cover without any network access. Propose in the plan where covers are stored.
5. Network failures and slow answers are handled: a search that fails says so in the page and offers manual entry; nothing already added is affected.

Part B — Series
1. Search with autocomplete (debounced) through the API; adding a series stores it with all its seasons and episodes.
2. Each series has a status: Want to watch, Watching, Finished, Dropped.
3. A viewing records: the episode, the log day (ADR-0009, before 05:00 belongs to the previous day), the audio language (English or French) and the subtitles (English, French or none). The defaults are the ones of the previous viewing of that series, and English audio with English subtitles for a first viewing.
4. An episode can be watched several times; each viewing is kept (rewatching counts).
5. "Mark next episode watched" is the main action of a series being watched: it picks the episode after the latest viewing, in season order.
6. A viewing can be edited and deleted.
7. Refreshing a series updates its episode list from TVmaze (new seasons) without touching viewings. On demand only, no background job.

Part C — Books
1. Search with autocomplete through the API, plus manual entry (title, authors, language, page count) when a book is missing.
2. Each book has a language (French or English), a page count (from the catalog when known, always editable) and a status: Want to read, Reading, Finished, Dropped.
3. Reading progress is entered as the current page on a log day. Pages read on a day are derived from the previous entry. Entering the last page, or marking the book finished, sets the status to Finished with that day as its finish date. Start date is the day of the first entry.
4. A progress entry can be edited and deleted; derived pages follow.
5. Without a page count, progress is still entered as a page number and shown without a percentage.

Part D — Interface
1. A new area "Learning" with its own colour square (ADR-0014). Propose two candidate colours in the plan, with their contrast against the existing area colours and the canvas; the project lead chooses.
2. A Learning page in the sidebar, under Areas, with two views: Series and Books. Each shows the library grouped by status (Watching or Reading first), with cover, title and progress ("S3 · E12 of 26" and "214 of 201 episodes watched" style for series; "142 of 320 pages" for books), and the search to add.
3. A detail panel for a series (seasons with their episodes, watched marks, viewing history with language, "Mark next episode watched", status, refresh) and for a book (cover, page count, progress history, current page entry, status).
4. Entry panel: a new "Learning" card with two quick actions for the open day: for each series being watched, "Next: S3 E13" with the audio and subtitle pills and an add button; for each book being read, the current page field. Collapsed summary line: "2 episodes · 30 pages".
5. Today: the Learning day card shows the day's episodes and pages ("2 episodes in English · 30 pages"), or "Not logged" with the hatch. The Learning pillar stays "Not tracked yet"; its description becomes "English, reading" (instrument practice is removed for now).
6. Visual rules: follow docs/design/visual-reference.md and the Today direction A rules (one sheet, hairlines, no badges, plain-text figures). Covers are the visual of the page: same aspect ratio everywhere, rounded like the cards, a neutral placeholder with the title when there is no cover. Use the frontend-design skill for this page.
7. Mobile at 390 px: library as a list with small covers, detail as a full-screen panel.

Part E — Data and documentation
1. db:seed (test databases only) adds demo learning data without network access: The Office (US) with several seasons and viewings over the last weeks, one finished and one current book in each language. Demo covers may be placeholders.
2. Record ADR-0021 below verbatim, with the headings of ADR-0019.
3. Update docs/architecture.md (Learning modules, external catalog clients, endpoints) and README.md (routes).
4. Append to docs/ideas.md, under Confirmed modules or Later: "Instrument practice sessions as part of Learning (removed from the pillar for now)."

ADR to record verbatim

--- BEGIN ADR-0021 ---
ADR-0021 — Learning catalog and tracking

Status
Accepted.

Context
Learning is the second pillar of the evolution score and is not tracked yet. The user learns English mainly by watching series in English, often rewatching them, and reads books in French and English. He wants to find a series or a book by typing its name, and to log what he watched or read with as little effort as possible.

Decision
Series come from the TVmaze public API and books from Open Library, both without a key. Only the API calls them; adding a series or a book stores it locally with its episodes and cover, so LifeOS keeps working without network access. Books can also be entered by hand.
A viewing is one episode on one log day, with its audio language and subtitles; every viewing is kept, rewatches included. Reading progress is the current page on a log day; pages read are derived. Series and books each have a status (want, in progress, finished, dropped). Learning becomes an area with its own colour. Time spent is not tracked.

Consequences
The library works offline once filled, and a refresh brings new episodes on demand. The vocabulary module and the Learning score can build on viewings and reading progress. Catalog quality depends on the two services, especially for French books, which is why manual entry exists.
--- END ADR-0021 ---

Acceptance criteria
1. docs/learning/external-catalogs.md exists with the findings of Part A.
2. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified.
3. A series is found by typing part of its name, added with all its episodes, watched episode by episode with "Mark next episode watched", and its viewings edited and deleted; a rewatch adds a viewing.
4. A book is found or entered by hand, its progress entered as current pages, and pages read are correct after edits and deletions; reaching the last page finishes it.
5. With the network cut (simulated in tests), search fails gracefully and every added series and book still shows with its cover.
6. The entry panel Learning card and the Today Learning day card work as in Part D. The pillar description reads "English, reading".
7. Tests cover the catalog clients (with recorded responses, no network in tests), the next-episode rule, viewing defaults, rewatches, derived pages, finishing, the log day rule, and the offline behaviour.
8. Build, lint, format:check, test and test:integration pass; the report gives real counts.
9. Screenshots in docs/reports/0019-learning-series-and-books/: learning-series-1920.png, learning-books-1920.png, series-detail-1920.png, book-detail-1920.png, search-autocomplete.png, entry-panel-learning.png, today-learning-card.png, learning-390.png, series-detail-390.png.

Out of scope
- Vocabulary, notes, and any change to the score.
- Instrument practice, time spent, films, podcasts.
- Calendar source for learning, achievements.
- Background synchronisation of catalogs.

Save this spec verbatim in docs/specs/0019-learning-series-and-books.md, write the report in docs/reports/0019-learning-series-and-books.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0019 approved, with these answers and one correction.

Correction
The series progress line in the spec ("214 of 201 episodes watched") was wrong: viewings can exceed episodes. Show distinct episodes watched against stored episodes ("112 of 201 episodes"), plus "S3 · E12 of 26" for the position of the latest viewing. The number of viewings and rewatches appears only in the series detail.

Answers
1. Stop it for me: stop only the API process tree on port 4000. Leave the web server on 5173 running; npm run build is allowed once the API is stopped.
2. Gold (#b98600), with the derived edge and tint of your table.
3. Covers in the database, as you recommend.
4. Yes: an optional .env variable for the Open Library contact address, documented in .env.example with an empty value and in docs/learning/external-catalogs.md. Sent in the User-Agent only when set; 1 request per second otherwise. Never write any address yourself.
5. Correct: manual entry for books only. A failed series search shows the message and "Try again".
6. Yes: the first viewing or progress entry moves Want to Watching or Reading. A series is never finished automatically. Deleting the entry that finished a book does not un-finish it.
7. Yes: "Mark finished" with a known page count also records the last page on that day.
8. Yes, add removal now for series and books, with an in-page confirmation that names what goes with it ("Remove "The Office" and its 214 viewings?"). Removal deletes its episodes, viewings, progress entries and cover.
9. Acceptable. Report the unfinished-word limits in docs/learning/external-catalogs.md and keep criterion 3 as met by whole words.
10. Agreed: specials without an episode number are left out.

Also confirmed: the Learning page is the area page of Learning, reached from its row under Areas; the paced queues, timeouts and 10-minute search cache; the 503 with catalog_unavailable; the TVmaze credit link; the six tables of migration 20261114200000_learning; refused out-of-order pages; refresh by TVmaze id keeping episodes that have viewings; the learning routes with GET /days/:date; the entry card saving through the learning routes; real titles added to lifeos_test only for the screenshots; the ten phases with the progress file.

Proceed.
