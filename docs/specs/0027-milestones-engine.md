Task 0027 — Milestones: experience, levels, traits, achievements engine, Character page

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (data model and migration, XP storage and backfill, traits evaluation, achievement catalogue format and rules, sprite and badge asset contract, port of the generator, Character page, tests).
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
- Report 0026 (chart insights) is accepted. Two small items from it are part of this task (Part G).
- Design exploration 04 (docs/design/explorations/04-character-pixel/) is the visual basis: direction B (Accent) for the character with glasses for Learning, the scenes of direction C behind it, the badges of direction B, and in-context.png as the layout of the Character page. Its README holds the trait-to-data table, the XP curve and the stage thresholds: they are the starting rules of this task. Exploration 05 (vector) was rejected; do not use it.
- The pixel character and the badges are a provisional drawing. A real artist may redraw them later. Everything visual must therefore go through a file contract so that drawn files can replace generated ones without code changes.
- This is the first of two tasks. This one: the engine (XP, levels, stages, traits, achievements and their unlocking), the achievement catalogue, and the Character page. Next task (0028): the Achievements and Records pages and the unlock animation.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/explorations/04-character-pixel/ (README, images, preview.html, tools/), docs/decisions/ADR-0016, ADR-0017, ADR-0023, ADR-0025, ADR-0027, docs/reports/0023 to 0026, docs/ideas.md, and the score, goals, records, Garmin, drinks, outings, learning, vocabulary and gym code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Experience and levels (ADR-0028)
1. Daily XP = the evolution score of that log day divided by 10, rounded down (0 to 100). A day's XP is stored once the day is complete (its log day has ended, 05:00 rule) and never changes afterwards, even if score rules or goals change later.
2. Each achievement tier unlocked gives XP once: 50, 100, 200, 400, 800 from bronze to diamond.
3. XP is never removed. Level L to L + 1 costs 250 × L XP. Stages from exploration 04: 1 at level 1, 2 at 4, 3 at 8, 4 at 12, 5 at 16, 6 at 20, 7 at 25. Levels continue past 25.
4. Backfill: when the engine first runs on a database, it computes and stores the XP of every past complete day from the first logged or synced day, with the current rules, then freezes it. Report the backfill on lifeos_test with the demo data (days, XP, level, stage).
5. The current day shows its pending XP (not stored yet).
6. Level-ups and stage changes are recorded with their date.

Part B — Traits
1. Six traits from the exploration 04 README table (sleep, weight, activity, social, gym, learning), with its data, windows and thresholds, thresholds following the user's goals where the table says so.
2. Evaluated once a week (Monday, for the week that ended), moving at most one step per evaluation. The state of each trait per week is stored, so the history is stable.
3. No data for a whole window: the trait keeps its last state and the page says "No data".
4. Backfill the weekly states the same way as XP, from the first complete week.
5. The weight rule when the plan target is reached or the plan redefined: the silhouette stays lean while the weight stays within the target band; propose the rule.

Part C — Achievements
1. A catalogue file, readable and editable by the project lead without touching code: propose its place and format (JSON or YAML validated at start-up). Each achievement: id, family, category (running, sleep, weight, gym, learning, social, drinks, logging), name, description, and its five tier thresholds. The family names the rule the code applies.
2. Write a first catalogue of about 100 achievements in about 20 families, five tiers each, covering every category, using the data that exists: distance run in total, longest run, runs in a week, weeks at the running goal, kilograms lost, weigh-ins on plan in a row, nights of 7 h or more, best sleep score, alcohol-free days in a row, weeks within the drink limit, alcohol-free weekends, days logged in a row, outings, people seen, episodes in English, pages read, words learned, books finished, gym sessions, gym sessions in a row of weeks at target, total load lifted, and others you find. Special dated ones are welcome as single-tier achievements (a run on a Belgian holiday, an alcohol-free Friday 13th, a run on 1 January). Thresholds must be reachable and progressive (bronze within weeks, diamond within years); report the list as a table.
3. Unlocking: evaluated after every data change that can affect it (day saved, Garmin sync, workout, learning entry), and at start-up. Each tier stores its unlock date. Backfill: on first run, tiers already met in the history are unlocked with the date they were first met.
4. Progress towards the next tier is available for every achievement ("38 of 50 km").

Part D — Assets: character and badges
1. Port the exploration 04 generator to TypeScript in the web app (direction B colours, glasses for Learning, the bands on every stage, the scenes of direction C), drawn to a canvas at whole-number scales with nearest-neighbour rendering, idle loop and walk by activity, still frame under reduced motion.
2. File contract: any stage, trait layer, scene or badge can be replaced by a PNG or SVG file placed in one documented folder, with a documented naming scheme and grid, without code changes. When a file exists it is used; otherwise the generator draws. Document the contract in docs/design/character-assets.md.
3. Badges: the eight shapes and five tiers of exploration 04 direction B, a pictogram per family (reuse and complete the drafts), locked state in grey. Same file contract.

Part E — Character page
1. A new sidebar group "Milestones" with "Character" (this task). Achievements and Records come with the next task and are not shown yet.
2. The page follows docs/design/explorations/04-character-pixel/in-context.png: the character large in its scene, "Stage N of 7, name", "Level N", the XP bar with "2,340 / 3,000 XP" and "660 XP to level 13", today's pending XP, the six traits in plain words with their figure and the next threshold, the next stage as a grey outline with its level, the latest level-ups with dates, the latest unlocked badges, and the eight categories with the highest tier reached and counts.
3. Today stays unchanged.
4. Mobile at 390 px: the character on top, then level, traits, badges.

Part F — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0028 ---
ADR-0028 — Milestones: experience, levels, traits and achievements

Status
Accepted.

Context
The user wants a game layer that rewards his habits over months and years: a character that evolves, a level that never goes back, and many achievements with tiers. The character must mirror his recent habits honestly, and the drawing is provisional until an artist redraws it.

Decision
Each complete log day earns experience equal to its evolution score divided by ten, stored once and never changed; each achievement tier earns a fixed bonus. Experience is never removed. Level L to L + 1 costs 250 × L; seven stages follow the level. Six traits (sleep, weight, activity, social, gym, learning) are evaluated weekly from the user's data and goals, move one step at a time, keep their state without data, and are stored per week. Achievements come from a catalogue file the user can edit; the code implements one rule per family, unlocks tiers when their threshold is met, and stores the unlock date. Past data is backfilled once with the rules in force, then frozen. The character and the badges are drawn by a generator, and any part can be replaced by a drawn file placed in a documented folder.

Consequences
The game layer reflects the whole history from its first run and stays stable when rules change. Thresholds and names can be tuned by editing a file. An artist can replace the drawing piece by piece without code changes.
--- END ADR-0028 ---

Part G — Small items from Report 0026
1. Streak rule: a value counts in a streak only if it lies outside the 5 % band of the average.
2. Remove the line "Chart insight sentences on area pages (next task)" from docs/ideas.md, and add under "Later": "Loading animation: the pixel evolution from exploration 04 as a progress indicator".

Acceptance criteria
1. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified.
2. Domain tests cover daily XP and its freezing, badge XP, the level curve and stages, the backfill, pending XP, each trait with its thresholds, the one-step rule, the no-data rule, the weight rule at target, each achievement family, backfilled unlock dates, and progress to the next tier.
3. The catalogue file is validated at start-up; a malformed file fails with a clear message naming the entry. Editing a threshold in the file changes the result after a restart without code changes.
4. A drawn file placed in the asset folder replaces the generated stage, layer, scene or badge (shown in the report with one test file).
5. The Character page matches in-context.png at 1920 × 1080, with real values from lifeos_test.
6. The streak margin and the ideas.md edits are done.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0027-milestones-engine/: character-1920.png, character-390.png, character-bad-month-1920.png, character-great-month-1920.png, badge-sheet.png (every family, five tiers and locked), asset-override.png.

Out of scope
- Achievements and Records pages, the unlock animation and notifications (next task).
- Any change to Today or the area pages, except the streak margin.
- Exploration 05 vector character.

Save this spec verbatim in docs/specs/0027-milestones-engine.md, write the report in docs/reports/0027-milestones-engine.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0027 approved, with these answers.

1. About 100 achievements, not 100 badges: extend the first catalogue to about 100 entries, of which about 60 with five tiers and about 40 single-tier or dated ones, all computable from existing data. Use families with parameters to reach that number without one rule per entry (for example distance in one run at 5, 10, 21.1 and 42.2 km as separate dated firsts, runs on each Belgian holiday, alcohol-free Friday 13th, alcohol-free birthday week if a date is given, first workout of the year, sleep score of 90 or more, 10 outings in a month, a book in English finished, 100 words from one series). Report the full list as a table.
2. Yes, the weight rule of choice 9.
3. Each single-tier achievement names its tier in the file; gold (200 XP) by default.
4. Give each day one more day before freezing: day D is frozen at the first engine run after 05:00 on D + 2.
5. Idle loop on the page; the walk at the activity speed on hover, keyboard focus or tap.
6. Serve the artwork folder through the API, replaceable without a rebuild: a configurable folder (ARTWORK_PATH, default documented), a manifest route, and the generator used for anything missing. Document it in docs/design/character-assets.md.
7. Leave docs/achievements/catalog.json untouched. Carry its six entries into the new catalogue where its rules allow, and list the ones that could not be carried under Deviations.
8. Yes, one interceptor on successful change requests plus the Garmin sync observer, queued and never during seeding, never on read requests.
9. An alcohol-free weekend is the Friday, Saturday and Sunday log days, all three logged and without alcohol.

Also confirmed: the four tables of migration 20261116210000_milestones, daily XP from the score total, the replay of levels in date order, pending XP on read, the trait rules and no-data rules of choices 10 to 15, config/achievements.json with ACHIEVEMENTS_CATALOG_PATH and start-up validation, the generic unlock step with best-so-far series, the TypeScript port with fidelity digests, PixelCharacter and PixelBadge in the ui layer, the grids and names of the asset contract, the two milestones routes, the sidebar group, Part G as described, and the nine phases with the progress file.

Proceed.
