Task 0023 — Learning score and social outings

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (score formulas, outing model, migration and data conversion, endpoints, interface, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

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
- Report 0022 (vocabulary pages) is accepted.
- Two problems seen in real use. The Learning pillar still reads "Not tracked yet" although the project lead watches episodes in English and adds words: the Learning score was planned for after vocabulary and is this task. The Social pillar only counts evenings out, one per day: a shopping afternoon with friends, a date or any daytime outing cannot be logged.
- The project lead defines an outing as anything that makes him see people or leave his comfort zone (a date, a bar, a shopping day he rarely does). He decides what to log; every logged outing counts. He wants to note, optionally, who he was with, to see later how often he saw each person.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0009, ADR-0016, ADR-0017, ADR-0018, ADR-0019, ADR-0020, ADR-0021, ADR-0022, docs/reports/0017 to 0022, and the score, daily log, entry panel, Today, Social, calendar, goals and learning code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data, including evenings out. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Outings (ADR-0024)
1. An outing replaces the single evening of a day. A log day can hold any number of outings. Each has a description (required), a start time and an end time (both optional), and optional people.
2. An outing belongs to the log day it starts on (ADR-0009 rule kept). An end time earlier than the start time means the next calendar day.
3. People: a person is a first name or short name, stored once and reused. Adding people to an outing offers the names already known (autocomplete) and creates new ones. Names are matched without case or accents.
4. "Stayed in" disappears: a day without outings is a day without outings. The evening fields of day_log go away after conversion.
5. Migration and conversion: every existing evening out becomes one outing on the same day with its description, start and end. Evenings marked "stayed in" are dropped. Prove it on lifeos_test with a read-only copy of the day_log evening columns of lifeos (count, descriptions, times identical before and after), then delete the copied rows. lifeos stays read-only.
6. The calendar source "Evenings out" becomes "Outings" (ADR-0020 switch renamed, value kept). Each outing shows on its real time range; an outing without times shows as an all-day item of its day.
7. The alcohol-free timer fallback of ADR-0019 that used "the end of that day's evening" now uses the latest end among that day's outings. Behaviour is otherwise unchanged.

Part B — Score: Learning and Social (ADR-0023)
1. Shared rule for weekly-capped criteria: over the rolling 30-day window, each ISO week's count is capped at its weekly target (a partial week at the window edges has its target prorated by its days in the window). The criterion earns maxPoints × min(1, sum of capped counts ÷ sum of targets). Rounding per criterion, as ADR-0016.
2. Learning, 300 points:
   - English episodes, 120: viewings with English audio (rewatches count), weekly target 5;
   - Reading, 120: pages read (derived as ADR-0021), weekly target 100;
   - Vocabulary, 60: new senses added (a new word or a new meaning of a known word), weekly target 30.
3. Social, 300 points: outings, weekly target 2. This replaces the formula 300 × min(1, evenings/6).
4. The four weekly targets are goals, editable in "Edit goals" with the existing goals (ADR-0017 style), with these defaults.
5. Health and its criteria are unchanged. The total stays out of 1000, and the history per ISO week (ADR-0016) is recomputed with the new rules.
6. Today: the Learning pillar shows its points ("84 / 300") and its hover panel lists the three criteria with points and counts; Social lists outings. "Not tracked yet" disappears.

Part C — Interface
1. Entry panel: the "Evening" card becomes "Outings": the day's outings as rows (description, time range, people), "Add outing", and for each outing an inline form with description, start and end (TimeField), and a people field with autocomplete. Remove with an in-page confirmation. Collapsed summary: "2 outings · Romain, Sarah".
2. Today: the Social day card lists the day's outings ("Shopping at Rive Gauche, 13:00–16:00 · with Romain"), or "No outing".
3. Social page: outings replace evenings in its charts and figures; a new "People seen" block lists, for the last 30 days, each person with the number of outings ("Romain · 4"), most seen first. No other change to the page.
4. Visual rules: docs/design/visual-reference.md and the direction A rules. People read as plain text, not tags or chips with colours.
5. Mobile at 390 px for the entry card and the Social page.

ADRs to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0023 ---
ADR-0023 — Learning and Social in the evolution score

Status
Accepted. Supersedes the Social formula of ADR-0016 and gives the Learning pillar its criteria.

Context
The Learning pillar scored nothing while the user watched episodes in English, read and added words. The Social pillar counted evenings out over thirty days without a weekly rhythm. The score is meant to reward regular habits, not bursts.

Decision
Learning and Social use weekly-capped criteria: over the rolling thirty days, each ISO week counts at most its weekly target, partial weeks at the edges have prorated targets, and a criterion earns its maximum times the capped total over the total target, at most one. Learning is English episodes (120 points, 5 a week, rewatches included), pages read (120 points, 100 a week) and new senses (60 points, 30 a week). Social is outings (300 points, 2 a week). The weekly targets are goals the user can edit. Health is unchanged and the total stays out of 1000.

Consequences
A busy week cannot make up for an empty one, so regularity is what the score rewards. Changing a target changes the score and its history, which is recomputed. Gym, planned next, can join Health with the same weekly rule.
--- END ADR-0023 ---

--- BEGIN ADR-0024 ---
ADR-0024 — Outings replace the evening

Status
Accepted. Supersedes the evening of ADR-0009 and renames the "Evenings out" source of ADR-0020.

Context
A day held one evening, out or in. Daytime outings, dates and several outings in one day could not be logged, and the Social pillar missed them. The user also wants to know whom he sees and how often.

Decision
A log day holds any number of outings. An outing has a description, optional start and end times, and optional people; it belongs to the day it starts on, and an end before its start falls on the next day. People are names stored once and reused. "Stayed in" is removed. Existing evenings out were converted to outings; evenings in were dropped. The calendar source becomes "Outings" and shows each outing on its time range. The alcohol-free timer uses the latest outing end of a day where it used the evening end.

Consequences
Any social moment can be logged and counted. People seen can be listed and counted. Achievements and statistics about outings and people can build on this model.
--- END ADR-0024 ---

Acceptance criteria
1. The migration exists as a file, applies cleanly to lifeos_test, and the conversion proof of Part A 5 passes. lifeos was not modified.
2. A day can hold several outings with times and people; an outing ending after midnight belongs to its start day; people autocomplete and are matched without case or accents.
3. The calendar shows outings on their time range under the "Outings" source; switching it off hides them.
4. Domain tests cover the weekly-capped rule (full weeks, partial edge weeks, a burst week capped, an empty window), each Learning criterion (English-only episodes with rewatches, derived pages, new senses), Social outings, edited targets, and the weekly history.
5. Today shows Learning points with its criteria and Social points from outings; "Not tracked yet" is gone.
6. The Social page lists people seen in the last 30 days with counts.
7. The alcohol-free timer fallback uses the latest outing end; its existing tests are adapted and pass.
8. Build, lint, format:check, test and test:integration pass; the report gives real counts.
9. Screenshots in docs/reports/0023-learning-score-and-outings/: today-score-1920.png (with a pillar panel open), entry-outings-1920.png, entry-outings-390.png, social-people-1920.png, calendar-outings-week-1920.png, edit-goals-1920.png.

Out of scope
- Gym and any change to Health.
- Chart insight sentences and the vocabulary page follow-ups (next task).
- Achievements, milestones, spaced-repetition review.

Save this spec verbatim in docs/specs/0023-learning-score-and-outings.md, write the report in docs/reports/0023-learning-score-and-outings.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0023 approved, with these answers.

1. Stop it for me: stop only the API process tree on port 4000 (root npm process and its watcher). Leave the web server on 5173 running; npm run build is allowed once the API is stopped.
2. Yes, the proof of choices 19 and 20 is acceptable: no evening out exists in lifeos. Report the 3 "stayed in" rows that the migration drops.
3. Agreed: a new sense counts on the log day of its first sighting.
4. Agreed: an end time without a start time is refused.
5. Agreed: outing edits save automatically; an outing without a description is held back with a hint.
6. Agreed: one plain comma-separated people field with suggestions for the name being typed.
7. Agreed: a person no longer on any outing is forgotten.

Also confirmed: the weekly-capped module with prorated edge weeks, the four criterion keys, the nullable goal fields with defaults 5, 100, 30 and 2 (minimum 1), the outing, person and outing_person tables with minutes above 1439 for an end past midnight, the limits of choice 13, the single migration of choice 18, outings carried by the day routes, GET /api/people and GET /api/people/seen, the calendar source "Outings", the interface choices 26 to 33, the demo data with daytime outings and first names, and the eight phases with the progress file. A book's first progress entry counts its page as ADR-0021 derives it; the weekly cap limits its effect.

Proceed.
