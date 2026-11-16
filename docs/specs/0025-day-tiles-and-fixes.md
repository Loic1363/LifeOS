Task 0025 — Today day row as tiles, and pending fixes

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (day row layout and breakpoints, tile content, each fix, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status or git diff: none at all.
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
- Report 0024 (gym) is accepted. Design exploration 03 (docs/design/explorations/03-today-simplified/) is done. The project lead keeps the current Today page as it is, from the header down to and including "This week" (score hero, the six current KPIs, right column, the "This week" bars and the "Running · 12 weeks" chart), and replaces only the "Day" section with the single row of tiles of direction B (direction-b.png, direction-b-detail.png, direction-b-mobile.png).
- This task also closes the small items accepted in Reports 0021 to 0024.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/explorations/03-today-simplified/README.md and its images, docs/decisions/ADR-0009, ADR-0019, ADR-0022, ADR-0023, ADR-0024, ADR-0025, docs/reports/0021 to 0024, docs/ideas.md, and the Today, entry panel, drinks, vocabulary, outings, calendar and gym code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. If a migration is needed, create it as a file and apply it to lifeos_test only; the project lead applies it to lifeos with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Today: the day row as tiles
1. Everything above "Day" stays exactly as it is now. Only the "Day" section changes.
2. The nine day cards (three rows of three) become one row of nine tiles, as in direction-b.png: a 2 px top line in the area colour, a very pale tint (the drawing's mix), no left edge, no colour square, title, value, one detail line. Tile widths follow their content as drawn.
3. Tile content, as in direction-b-detail.png: Weight (value); Sleep (duration, bed and wake times); Run (distance and pace, start and end) or Activity (steps) when there is no run; Heart (lowest and highest); Drinks (alcohol, then water and coffee); Social (outings with times and people, or "No outing"); Learning (episodes, pages); Gym (routine, start, sets, duration, or "No workout"); Mood and energy. Report any value not yet available from the API and how you obtain it.
4. "Not logged" keeps the hatch; "No outing" and "No workout" stay plain. The calendar line beside the "Day" heading stays.
5. Each tile opens its section of the entry panel and has a visible keyboard focus.
6. One row from 1600 px wide. Below that, propose in the plan a regular grid with no tile alone on a row. At 390 px follow direction-b-mobile.png.
7. The page fits 1920 × 1080 with no scrolling. Report the bottom of the last element.

Part B — Drinks: last drink time
1. The time moves out of the beer tile to the "Alcohol" heading of the entry panel: "Alcohol · Last drink at 20:39". All alcoholic tiles have the same height again.
2. It is one time per day: the latest instant among all alcoholic drinks of that day. Editing it changes the latest drink of the day, whatever its type. ADR-0019 behaviour is otherwise unchanged; report any test that changes.
3. Under the alcohol-free timer on Today and on Drinks, a discreet "Edit last drink" link opens the entry panel on the day of the latest alcoholic drink, with the time field focused.

Part C — Vocabulary pages
1. Word rows get 12 px of vertical padding; the "ten rows" target of Task 0022 is dropped.
2. "Collapse all" collapses episodes and leaves the seasons open.
3. The "Mark watched" control of an episode already watched has the tooltip and accessible name "Mark watched again".
4. "+ Word" on the book vocabulary page, with the page field.

Part D — Outings and people
1. The people field saves a name only when it is complete: at a comma, at Enter or Tab, or when the field loses focus. A name being typed is never stored.
2. The Social pillar description becomes "People seen".
3. An outing or a gym workout whose start time is between 00:00 and 04:59 on a log day sits on the next calendar date in the calendar and in every time computation, as drink times do (05:00 rule of ADR-0009).

Part E — Gym
1. Choosing a routine in an empty workout panel no longer saves the workout. It is saved at the first edit or at "Done"; closing the panel without either leaves nothing stored.

Part F — Documentation
1. docs/design/visual-reference.md: the day row as tiles, with direction-b-detail.png as the target.
2. Append to docs/ideas.md, under a "Later" heading, one line each: Achievements and milestones page (badges in the gym figure style, experience bar, levels, history and recap, not on Today); Customisable Today (edit mode, show, hide and reorder blocks by drag and drop); Files on the home network (requires authentication first); Home renovation section (rooms, progress, budget, photos, isometric view of the house); Ambient display mode for a screen running all day; Dark theme and switchable themes, including a pixel-art theme; Timeline of the day (exploration 03, direction C); Weekday marks in the week row (exploration 03); Hold countdown for timed exercises in guided mode; Chart insight sentences on area pages (next task).

Acceptance criteria
1. Today above "Day" is unchanged (compare with a screenshot taken before the change); the day row is one row of nine tiles at 1920 px; the page does not scroll at 1920 × 1080.
2. Below 1600 px no tile is alone on a row; at 390 px the row follows the mobile drawing.
3. The last drink time sits on the "Alcohol" heading, is one per day, and "Edit last drink" opens the panel on the right day with the field focused.
4. Vocabulary rows, "Collapse all", "Mark watched again" and "+ Word" on the book page work as described.
5. A partly typed name is never stored; an outing at 01:00 on a log day shows on the next calendar date; choosing a routine alone stores no workout.
6. Tests cover every part.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0025-day-tiles-and-fixes/: today-before-1920.png, today-1920.png, today-1366.png, today-390.png, entry-alcohol-heading.png, vocabulary-page-1920.png, calendar-outing-after-midnight.png.

Out of scope
- Any other change to Today, including KPIs and "This week".
- Chart insight sentences (next task).
- Achievements, themes, files, home section.

Save this spec verbatim in docs/specs/0025-day-tiles-and-fixes.md, write the report in docs/reports/0025-day-tiles-and-fixes.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0025 approved, with these answers and one ADR.

Answers
1. Stop it for me: stop only the API process tree on port 4000. Leave the web server on 5173 running; npm run build is allowed once the API is stopped.
2. Sleep, Run (or Activity) and Heart open their area page (/areas/sleep, /areas/activity, /areas/heart), with the same focus ring.
3. Yes, the rules of choice 8 for several runs, alcohol types, outings and workouts.
4. Acceptable: from Drinks, "Edit last drink" goes to Today with the panel open in that state.
5. No cut text. One row from 1800 px wide; from 768 to 1799 px the regular grid of three columns and three rows. Drop the ellipsis rule.
6. Use the existing 12 px style for the detail line. No new text style.

ADR to record verbatim, with the headings of ADR-0019, as docs/decisions/ADR-0026-day-last-drink-and-early-starts.md. Do not edit ADR-0019 or ADR-0024; this ADR amends them.

--- BEGIN ADR-0026 ---
ADR-0026 — One last drink time per day, and the 05:00 rule for timed items

Status
Accepted. Amends ADR-0019 and ADR-0024.

Context
The entry panel showed a "last drink" time per alcoholic type, under the beer tile, which made the tiles uneven and the time hard to find. Outings and workouts starting after midnight were placed on the calendar date of their log day, while drink times already followed the 05:00 rule.

Decision
The entry panel shows and edits one last drink time per log day, beside the "Alcohol" heading: the latest instant among all alcoholic drinks of that day. Editing it moves that latest instant, whatever its type; with no recorded time, the typed time goes to the first alcoholic type that holds a drink. Times remain stored per type. An outing or a gym workout whose start is before 05:00 on a log day falls on the next calendar date, in the calendar and in every time computation, as drink times do. The log day itself, the storage and the score do not change.

Consequences
The alcohol tiles have equal heights and the last drink time is found in one place. Late outings and workouts appear where they happened. Per-type times can still be used later for a drink history.
--- END ADR-0026 ---

Also confirmed: DayTile in the ui layer with its style guide sample, the tile tokens and tint mix, the tile content and empty states of choice 7, the mobile order with Social across two columns, today-before-1920.png taken before any change and the comparison above "Day", lastDrinkDay on GET /api/alcohol-free-stretch, TimeField starting in edit mode, the vocabulary changes, the people field draft rules, the single domain rule for 05:00 with its three uses, the gym panel "Not saved yet" state with closing storing nothing, the documents, and the eight phases with the progress file.

Proceed.
