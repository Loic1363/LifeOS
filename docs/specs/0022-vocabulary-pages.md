Task 0022 — Vocabulary page per series and per book

Mode: direct implementation. A missing or unexpected prerequisite never stops the task: report it and continue.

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
- Report 0021 (polish) is accepted.
- In the series panel, the words of an episode expand inside a narrow side panel: with several words per episode it is cramped and hard to read. The project lead wants a dedicated, full-width page per series ("The Office · Vocabulary"), and the same for a book, with generous sizes: the point is to read and review his words comfortably.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0021, ADR-0022, docs/reports/0020-vocabulary.md and its screenshots, docs/reports/0021-polish.md, and the learning code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. No migration is expected; if one becomes necessary, stop and ask. Seed the test database with npm run db:seed -- lifeos_test.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Series vocabulary page
1. Route: /areas/learning/series/:id/vocabulary. Reached from an "Open vocabulary" action in the series panel, from the word counts of the series panel, from each library tile of a series that has words, and from the Vocabulary view when filtered on that series.
2. Full content width and full height, no side panel. Header: small cover, series name as the title, "Vocabulary", the totals ("34 words · 41 sightings · 9 episodes"), a back link to the Learning page, a search field limited to this series, "Expand all" and "Collapse all".
3. Body: seasons as sections, each with its episodes. Each episode is a row that expands: "E1 · Pilot", its word count, and "+ Word". Expanded, it lists every word met in that episode.
4. A word row, large and airy: the term in a large text style (new token if needed, in the order of 22 to 24 px), phonetics and the play button, the French meaning of the sense met there, its part of speech in muted text, the line heard as quoted text, the context note, and the own note of the sense if any. Clicking the term opens the existing word panel. Rows are separated by hairlines, no cards, no tags, no badges.
5. Default state: the season of the latest viewing is open and its episodes with words are expanded. Episodes without words are hidden behind a "Show episodes without words" switch, off by default, so the page lists only what matters.
6. The search filters terms, French meanings, lines and notes within the series, and expands the matching episodes.
7. Mobile at 390 px: same structure as a single column; the word row stacks term, meaning, line and note.

Part B — Book vocabulary page
1. Route: /areas/learning/books/:id/vocabulary, reached from the book panel ("Open vocabulary") and from the Vocabulary view when filtered on that book.
2. Same header and word rows as Part A. Body: words ordered by page, the page number shown in front of each row ("p. 52"); words without a page come last under "No page".

Part C — Series panel cleanup
1. The series panel no longer expands words inside episodes. Each episode keeps its word count as a link to the series vocabulary page, opened on that episode.
2. The "+" button that marks an episode watched is replaced by a check control labelled "Mark watched" (accessible name and tooltip), so it is no longer confused with "+ Word". An episode already watched shows "Watched" and keeps the control for a rewatch.
3. The book panel "Words" card keeps a short list (latest five) and an "Open vocabulary" link.

Part D — API
1. One read endpoint per page if the existing routes do not give the grouped data cheaply: GET /api/learning/series/:id/vocabulary (seasons → episodes → sightings with their sense and word) and GET /api/learning/books/:id/vocabulary (sightings with sense, word and page), with zod contracts and agreement tests. No write route changes.

Acceptance criteria
1. The series vocabulary page lists every word of every episode with words, grouped by season and episode, with the defaults of Part A 5, the search of Part A 6, and Expand all / Collapse all.
2. The book vocabulary page lists words by page, then "No page".
3. Every entry point of Part A 1 and Part B 1 opens the right page, and an episode word count opens the page on that episode.
4. The series panel no longer shows words inline; "Mark watched" replaces the "+" button; "+ Word" still works from the panel and from the new page.
5. At 1920 × 1080 the series page shows at least ten word rows of an expanded season without feeling cramped (report row height and term size); at 390 px nothing overflows horizontally.
6. Tests cover the grouping, the default expansion, the switch for episodes without words, the search, the book order and the new endpoints.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0022-vocabulary-pages/: series-vocabulary-1920.png, series-vocabulary-search-1920.png, book-vocabulary-1920.png, series-panel-1920.png, series-vocabulary-390.png. The test data must hold enough words (seed or API) to show several episodes with three or more words each.

Out of scope
- Chart insight sentences, spaced-repetition review, the Learning score.
- Any change to the vocabulary model or to adding a word.

Save this spec verbatim in docs/specs/0022-vocabulary-pages.md, write the report in docs/reports/0022-vocabulary-pages.md, and print the full report at the end.
