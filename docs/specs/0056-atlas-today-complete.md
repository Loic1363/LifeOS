Task 0056 — Atlas style, part 2: weekly targets, day list, Logged today, Atlas as default

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the weekly targets (which targets, their data, rings, wording, empty and reached states), the Atlas day list (groups, line anatomy, actions, header), the "Logged today" block (rows, values, empty day, edit action), the records alignment, the Character level wording, how Atlas becomes the default (migration, first paint, fallback), layouts at 1920, 1440, 1280 and 390 px, tests.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command or the gh command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
13. Verification budget: while working, run only the tests of the modules you touch; run the full suites once at the end. Screenshots at 1920 and 390 px in the default theme, plus one in dark, unless the spec asks for more. No other browser and no parallel agents unless the spec asks for them.
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, FILES_ROOT empty), and on a database you checked by its printed target. Never let a check reach an outside service with the project lead's keys.

Context
- Report 0055 is accepted: Atlas part 1 (frame, level hero, key figures, records rail) is merged. ADR-0039 applies.
- The target design is docs/private/references/atlas-today.png (private, never committed; never copy it, describe it in the repository or reproduce any place name or map from it). Its "On the road" block stays out of scope and must not appear.
- In Atlas, the main column holds, under the hero and key figures: the weekly targets, then the day list. The right rail holds, from the top: "Logged today", then "Records". Classic's "This week" section is not shown in Atlas; anything it shows that Atlas does not cover elsewhere must be listed in the plan.
- Read: docs/architecture.md (The Atlas Today, The Source hero, Today: the day list, Evolution score, Routines, Milestones, Learning: videos), features/today (day-list and its parts, the week section, atlas/), ui/RingGauge, ui/GroupedList, ui/HighlightList, features/daily-entry, features/milestones (Character page), the goals and week routes, the preview demo data, app_settings and the style registry, first-appearance.
- Data safety: never write to lifeos; never open or print .env; never query port 4000; build in a scratch copy if the preview is running.

Part A — Weekly targets (main column, under the key figures)
1. A section titled "Weekly targets" with the end of the week ("ends Sun 20 Dec") and "Edit goals" opening the goals panel.
2. One ring per target, as in the reference: percentage inside the ring, the target name, "value / target unit", and what is left ("2 sessions to go", or "Reached"). At least: gym sessions, English episodes (with videos counted as today), reading pages, alcohol-free days (with the week's drinks against their maximum as the second line). Running kilometres when its goal is above 0. Propose the order and the rule for a target without a goal.
3. Rings use the area colours and the existing RingGauge. Four or five in one row on wide screens; propose the folding at 1440 and on a phone.

Part B — Day list in Atlas
1. A header with the day name and its counts ("Thursday 3 to do, 3 closed") and "All routines".
2. Groups "To do" and "Closed" as in the reference (closed holds done and declined, declined struck through), plus "To watch" if the day list has such lines; same data and actions as today's day list (Done as the primary button, Postpone, the more menu, Undo on closed lines).
3. Reuse the day list model; Atlas changes the presentation only. Propose the line anatomy and widths so names, area, context and actions stay aligned at 1167 and 703 px, and fold on a phone.

Part C — "Logged today" (rail, top)
1. Rows as in the reference: Drinks (alcohol status and the day's water and coffee), Workout (name and time, sets, duration), Learning (episodes and pages, videos if any), Mood and Energy as five-step bars with "n / 5". "Edit" opens the entry panel on today.
2. A row with nothing logged shows a quiet "Not logged" with its log action; a fully empty day stays compact.

Part D — Records alignment
In the rail, each record shows its name on the left and its value then its date aligned on the right, as in the reference.

Part E — Character level wording
The Character page and anything else showing the milestones level says "Character level" (ADR-0039). Atlas's score level keeps "Level".

Part F — Atlas as the default
1. New installations and the existing installation switch to Atlas: a migration sets the default of app_settings.style_id to atlas and sets the stored style to atlas once. The style can still be changed from the menu.
2. The web fallback for an unknown or missing style becomes Atlas; the first-paint local copy keeps working.
3. Tests for the migration (on lifeos_test), the fallback and the registry order (Atlas, Classic, Source or as proposed).

Acceptance criteria
1. Weekly targets, Atlas day list, Logged today and aligned records match the reference in arrangement and hierarchy, on demo data, at 1920, 1440, 1280 and 390 px in the default theme, and 1920 and 390 in dark.
2. "Character level" wherever the milestones level is shown; Classic and Source tests pass.
3. Atlas is the default after migration and for a missing style; switching style still works.
4. No outside service was reached during the task (state how it was ensured).
5. Build, lint, format:check, test and test:integration pass.

Out of scope
- "On the road" and Dawarich; any change to Classic or Source beyond the Character wording and the default; any version change.

Save this spec verbatim in docs/specs/0056-atlas-today-complete.md, write the report in docs/reports/0056-atlas-today-complete.md, and print the full report at the end.

Plan approved with the following decisions.

1. Weekly targets: option (a), the single route GET /api/weeks/:isoWeek/targets backed by domain/goals/weekly-targets, reusing the score's rules.
2. Atlas day list: leave out what Atlas shows elsewhere (the logged lines and "Not logged" prompts covered by Logged today, and the gym and running week lines covered by the rings). The weight prompt, outings, runs and every routine stay.
3. Character level wording: the title and the level-up rows only, as proposed.
4. A target without a goal uses the score's default target, as proposed.
5. Logged today and Weekly targets follow the day being viewed, as proposed.
6. Add to docs/ideas.md, under Atlas: the weight journey, the running total and number of runs without a goal, the week's alcohol energy, and the 12-week running chart, which Classic's This week shows and Atlas does not yet.
7. Everything else as planned: the frame props { hero, week, day }, the lead layout of OccurrenceActions, the columns layout of HighlightList, the small RingGauge tokens, the migration to Atlas with its tests, CLASSIC_STYLE_ID kept as the reference style, the registry order Atlas, Classic, Source, the live run with every outbound setting cleared (rule 14), the eight phases with the progress file.

Proceed with implementation.
