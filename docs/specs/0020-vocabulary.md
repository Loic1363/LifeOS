Task 0020 — Vocabulary, and fixes after Report 0019

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (dictionary and translation services, data model, endpoints, interface, fixes, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved, except the read-only service exploration of Part A, whose findings go into the plan. A missing or unexpected prerequisite never stops the task: report it and continue.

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
- Report 0019 (Learning: series and books) is accepted. The project lead applied its migration to lifeos.
- The project lead notes English words while watching series (and sometimes reading). Automatic translation alone fails on words with many meanings: "work out" can mean to exercise, to solve, or to turn out well. He wants to type a word, see its meanings with French translations, pick the one that fits the scene, and add the line he heard and his own note when the dictionary is not enough. Each word is tied to the episode (or the book and page) where he met it.
- No import of an existing list: words are entered by hand. Spaced-repetition review and the Learning score are later tasks.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0016, ADR-0021, docs/learning/external-catalogs.md, docs/reports/0019-learning-series-and-books.md and its screenshots, docs/ideas.md, the learning, entry panel and Today code in apps/api, apps/web and packages/contracts, and the demo seeding scripts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000: ask first. Run your own instances on API port 4100 and web port 5174 against lifeos_test.
- Secrets: if a service needs a key, it lives only in the root .env, documented with an empty value in .env.example. Never ask for it, print it or write it anywhere else. The feature must work without it, with whatever the keyless services give.

Part A — Dictionary and translation services (explore first, read-only)
1. Explore keyless English dictionaries (for example dictionaryapi.dev, the Wiktionary REST API) and English-to-French translation services (for example DeepL API Free, which needs a key, MyMemory, Wiktionary translation sections). Use the platform fetch; no new dependency.
2. Test at least: "work out", "workout", "awkward", "that's what she said", "to pull a prank", "nevertheless", "bummer", "get along", "assistant to the regional manager". Report for each service: senses with part of speech, definitions, examples, phonetics, pronunciation audio, French translation per sense or only per word, quality on these examples, response times, stated limits, terms.
3. In the plan, recommend a combination (for example: senses from one dictionary, a French translation per sense from another), with what works without a key and what a key would add. The project lead chooses.
4. Record the findings in docs/learning/dictionary-services.md, in the style of docs/learning/external-catalogs.md.
5. As for the catalogs: only the API calls these services, a word once added is stored with everything shown, and LifeOS works without network access. A lookup that fails says so and lets the project lead enter the meaning by hand.

Part B — Vocabulary model (ADR-0022)
1. A word is an English term (a single word or an expression), normalised for matching (case, surrounding spaces, apostrophe variants).
2. A word has one or more senses. A sense holds: part of speech, English definition, French translation, an optional dictionary example, its source (dictionary or own), and an optional own note that the project lead writes when the dictionary meaning is not right. A sense can be edited entirely by hand.
3. A sighting records where a sense was met: an episode of a series or a book with an optional page, the log day (ADR-0009, before 05:00 belongs to the previous day), the line heard or read (optional), and a context note (optional, e.g. what it meant in that scene).
4. Adding a word that already exists shows its senses and asks: "Same meaning" (pick the sense, add a sighting) or "Other meaning" (add a new sense, from the dictionary or by hand, with its sighting).
5. Phonetics and the pronunciation audio, when the dictionary gives them, are stored with the word and played from LifeOS without network access. Propose the audio storage in the plan (same approach as covers).
6. Deleting a sighting, a sense (with its sightings) and a word (with everything) is possible, with in-page confirmation for senses and words.

Part C — Interface
1. Adding a word, from three places: "+ Word" on each episode in the series panel, on the episode(s) of the day in the entry panel Learning card, and in the book panel (with a page field). The add panel: type the term, see the dictionary senses with their French translations as choices (the matching sense is chosen, not guessed), then the optional line heard and context note, then Save. Existing words switch to the Same meaning / Other meaning choice of Part B 4.
2. Vocabulary in the series panel: each episode shows the number of words met in it and expands to list them; the season header shows its total.
3. A third view of the Learning page, "Vocabulary": every word with its chosen French meaning, filterable by series, season, episode or book, searchable, sortable (recent, alphabetical, most met). Each line shows where it was met most recently.
4. A word panel: term, phonetics, play button, its senses (with source, own note, edit), and every sighting with its line, context note and link to the episode or book. A word met in several series shows them all ("Also met in Friends S2 E3").
5. Visual rules: docs/design/visual-reference.md and the direction A rules (sheet, hairlines, no badges, plain text figures). Expressions and lines heard read as text, not as tags. Use the frontend-design skill for the add panel and the Vocabulary view.
6. Mobile at 390 px: the add panel and the word panel are full screen; the Vocabulary view is a list.

Part D — Fixes after Report 0019
1. Today day cards: there are now eight. Lay them out as a regular grid of four columns and two rows at desktop widths (two columns at 390 px, as today). No card alone on a row.
2. The "Mood and energy" day card gets a neutral tint and edge, like the area tint and edge of the other cards, through tokens. "Not logged" keeps the hatch.
3. Book covers: when the chosen edition has no cover, use the cover of the work or of another edition of the same work. Add a "Change cover" action in the book panel to upload an image (JPEG, PNG or WebP, size limit proposed in the plan), stored like the other covers, also for books entered by hand. Report what Open Library holds for "Bird Box" by Josh Malerman, the case that failed: why no cover and why the author read "Malerman Josh". Fix the author mapping if it is a mapping error.
4. Series posters: store the larger TVmaze image instead of 210 × 295. "Refresh episodes" also replaces an existing small poster.
5. db:seed must never write to the development database. Make it refuse any database whose name does not end with _test, and accept lifeos_test. Update README.md. Report the exact command to seed the test database.

ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0022 ---
ADR-0022 — Vocabulary from series and books

Status
Accepted.

Context
The user learns English vocabulary from the series he watches and the books he reads. A word often has several meanings, and an automatic translation of the word alone is often wrong for the scene where it was heard. He wants to note a word quickly, without searching its meaning himself, and to keep the line and the context that gave it its meaning.

Decision
A word is an English term or expression with one or more senses. A sense holds a part of speech, an English definition, a French translation, an optional example, its source (dictionary or own) and an optional own note. A sighting ties a sense to an episode, or to a book and page, on a log day, with the optional line heard and a context note. When a word is added, the dictionary senses are offered with their translations and the user chooses the one that fits; a word that already exists is either met again with an existing sense or given a new one. Only the API calls the dictionary and translation services; what is added is stored locally, pronunciation included, so the vocabulary works without network access. Every sense can be written by hand.

Consequences
Vocabulary can be browsed by series, season, episode or book, and a word met in several works links them. Spaced-repetition review and the Learning score can build on senses and sightings. The quality of suggestions depends on the external services, which is why the chosen sense, the own note and manual entry exist.
--- END ADR-0022 ---

Acceptance criteria
1. docs/learning/dictionary-services.md exists with the findings of Part A.
2. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified.
3. Typing "work out" offers several senses with French translations; choosing the "exercise" sense with the line "I'm working out today" and a context note stores a word, a sense and a sighting on the current episode.
4. Adding "work out" again offers Same meaning / Other meaning, and both paths work.
5. A word can be entered entirely by hand, with the services unreachable (simulated in tests); stored words, senses and pronunciation still show offline.
6. The series panel shows words per episode and season; the Vocabulary view filters, searches and sorts; the word panel shows every sighting and the other works where the word was met.
7. Today shows eight day cards in two full rows of four at 1920 px, Mood and energy with a neutral tint. A book without an edition cover gets the work's cover when Open Library has one, and an uploaded cover replaces any cover. New and refreshed series posters are the larger image. db:seed refuses the development database.
8. Tests cover the service clients on recorded responses (no network in tests), normalisation and duplicate detection, Same meaning / Other meaning, sightings on episodes and books, deletions, offline behaviour, the cover fallback and upload, and the seed guard.
9. Build, lint, format:check, test and test:integration pass; the report gives real counts.
10. Screenshots in docs/reports/0020-vocabulary/: add-word-senses.png (work out with its senses), add-word-existing.png (Same meaning / Other meaning), series-panel-words.png, vocabulary-view-1920.png, word-panel-1920.png, entry-panel-word.png, today-day-cards-1920.png, book-cover-fallback.png, vocabulary-390.png, add-word-390.png.

Out of scope
- Spaced-repetition review, the Learning score, any change to the score.
- Import of an existing word list.
- Words in languages other than English; translations into languages other than French.
- Any other visual change to Today or the Learning page.

Save this spec verbatim in docs/specs/0020-vocabulary.md, write the report in docs/reports/0020-vocabulary.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0020 approved, with these answers and one ADR wording change.

ADR-0022 wording change (record this version verbatim)
In the Decision paragraph, replace "A sense holds a part of speech, an English definition, a French translation," with "A sense holds a part of speech, an English definition (optional for an own sense), a French translation,". Everything else in ADR-0022 stays as in the spec. Save the spec itself unchanged, with this approval appended.

Answers
1. Stop it for me: stop only the API process tree on port 4000. Leave the web server on 5173 running; npm run build is allowed once the API is stopped.
2. Yes, the combination of choices 1 to 4. Do not add the French Wiktionary meanings of kaikki.org as a second list; record the option in docs/learning/dictionary-services.md.
3. No key and no contact address for now. Keep DEEPL_API_KEY and MYMEMORY_CONTACT empty in .env.example and documented. When the daily translation allowance is used up, the add panel says so plainly and the senses still show without French.
4. Yes: an own sense may have an empty English definition, but must have a French translation or an own note.
5. Yes: npm run db:seed -- lifeos_test, with plain npm run db:seed refusing lifeos.
6. Keep one column at 390 px, as the code does now. My spec wording was wrong.
7. Shrink the image in the browser before upload (longest side 1200 px, JPEG or WebP, no new dependency), then keep the 2 MB limit on the API.
8. Yes: removing a series or a book removes its sightings and keeps the words; the confirmation names the count.

Also confirmed: services and normalisation of choices 1 to 7, the model and migration of choices 8 to 14, endpoints 15 to 20, the interface 21 to 28, fixes 29 to 35, and the ten phases with the progress file.

Proceed.
