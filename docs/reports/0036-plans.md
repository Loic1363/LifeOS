# Report 0036 — Plans: recurring commitments in the calendar, home upkeep, goals with progress

## Status

Complete on the development side. The nine acceptance criteria are met on this PC. The update was checked on a local production stack (project `lifeos-planscheck`, port 8093, its data folder inside the Docker Desktop VM, a fake GitHub releases server): 0.1.0, then 0.2.2 with its updater, then 0.3.0 built from this code and installed from Settings → Versions, then plans created and used from the interface. Nothing ran on the Raspberry Pi or on GitHub. Read these first:

- **Before you start your API.**
  - There is one new migration, `20261128190000_plans`: run `npm run db:migrate`. `lifeos_test` already has it.
  - No npm dependency was added and nothing changes in `.env`.
  - The package versions still say 0.2.2: the release is yours.
- **Your processes and data.**
  - Nothing listened on port 4000 when I looked (20:20), and nothing does now. Port 4000 was never queried. Docker was running throughout.
  - `lifeos` was not modified. The only databases written were `lifeos_test` (by `npm run test:integration`, which empties it) and those of two scratch PostgreSQL servers of my own, now removed.
  - `.env` was never opened or printed. One scratch script of mine tried to load it with `process.loadEnvFile` to reach `lifeos_test`; the permission system refused it and I did not retry. From then on the live API and the demo seed ran against a scratch PostgreSQL container with its own password (Deviation 1).
  - Removed at the end: the check stack and its folders in the Docker VM, the `lifeos-local` images, the scratch container, my API on 4100, my web server on 5174, the fake releases server, the headless browsers.
- **The score changes for everyone who updates.** Health is now sleep 70, alcohol 70, running 65, weight 65, gym 65, home upkeep 65. With no home task settled, home upkeep is 0 and shown as "Not tracked yet", as you decided: on the demo data of the check stack the total was 793 after the update with no plan, stayed 793 after five plans were created, and reached 842 once one home task was done and one declined.
- **Three things you may not expect** (Deviations 2 to 4): an occurrence exists in the database only once it is settled or postponed; after a missed home task the next occurrence is open at once and shown as overdue; the first week or month of a goal that starts in the middle of its period has a prorated target ("0 of 29 pages" for 100 pages a week created on a Saturday).

`docs/reports/0036-progress.md` was updated after each phase. It is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Saturday 28 November 2026, after the last code change.

| Command | When | Result |
| --- | --- | --- |
| `npm run build` | 20:45 to 20:46 | passes |
| `npm run lint` | 20:46 to 20:47 | passes, no error and no warning |
| `npm run format:check` | 20:47 | passes |
| `npm run test` | 20:47 to 20:48 | contracts 26 files / 391 tests, api 248 / 3834 and 2 skipped, web 152 / 3021, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 20:48 to 20:49 | 31 files / 359 tests |

`format:check` was run again after this report was written. The two skipped API tests are the ones that cannot run on Windows (Report 0032).

| Moment | contracts | api | web | updater | release | integration |
| --- | --- | --- | --- | --- | --- | --- |
| Start of the task | 25 / 377 | 237 / 3659 and 2 skipped | 143 / 2894 | 11 / 199 | 1 / 18 | 29 / 342 |
| Phases 1 to 3, API and contracts, 19:50 | 26 / 391 | 248 / 3832 and 2 skipped | not run, did not compile yet | — | — | 31 / 359 |
| Phases 4 to 6, web, 20:20 | 26 / 391 | 248 / 3832 and 2 skipped | 152 / 3020 | 11 / 199 | 1 / 18 | 31 / 359 |
| End, 20:49 | 26 / 391 | 248 / 3834 and 2 skipped | 152 / 3021 | 11 / 199 | 1 / 18 | 31 / 359 |

One full run at 20:22 had one failure: the web test "shows every token with its name and value, over its sections" timed out at 5 s while I was running other commands on the machine. It takes 1 s alone, and passed in the web run that followed at 20:24 and in the final full run (Finding 1).

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Every recurrence shape produces the right occurrences | Met. `domain/plans/plan-timeline.spec.ts`, `plan.spec.ts`, `occurrence-actions.spec.ts`, `plan-records.spec.ts`: weekdays with and without a time, an interval counted from the day it was really done, early and late within the tolerance, the 31st in a shorter month and in February, goals per week and per month, a rhythm changed without touching what was settled, pause and resume |
| 2 | Automatic validation; manual corrections win | Met. A run of the distance, a gym session of the day, pages and episodes validate or advance (`plan-evidence`, `occurrence-verdict`, `application/plans/plans.spec.ts`, `plans.controller.spec.ts`). A row marked by hand is never judged again; an automatic one is, for 30 days, so a run synced late still counts |
| 3 | The calendar shows plans as a source with every state; done, decline and postpone work from it | Met. Source "Plans" with its switch per calendar; marks for done, declined, postponed and missed; actions in the detail card. Screenshots `calendar-*`, tests in `calendar-page.test.tsx` and `calendar-models.test.ts` |
| 4 | Health uses the new split; home upkeep follows decision 5 | Met. `score-rules`, `home-upkeep-criterion.spec.ts`; live: 45 / 65 on the demo data with 5 done, 1 declined and 2 missed, 49 / 65 with 1 done and 1 declined |
| 5 | Coins, streaks and achievements granted once, never before the tracking start | Met. `domain/milestones/plan-rewards.spec.ts`; live: 5 coins "Vacuum" once, the chest opens |
| 6 | The fresh start inventory test passes | Met. `plan` is kept, `plan_occurrence` is emptied by the sixth category "Plans history"; `fresh-start.integration.spec.ts` passes (31 tables kept, 14 emptied) |
| 7 | Plans page, statistics and Today section follow the design system, in the style guide in both themes, on desktop and phone in every listed state | Met. See "Screenshots" |
| 8 | 0.3.0 installed from 0.2.2 through the interface, migration applied, plans created and used from the interface | Met. See "The live check" |
| 9 | `build`, `lint`, `format:check`, `test`, `test:integration` pass | Met. See "Checks" |

### The live check

Final run, 20:50 to 20:54, with images built from the code as it is now. An earlier run at 20:40 was a rehearsal: it passed, then two small changes followed (the wording "Postponed to tomorrow" and the sample presets shown in the style guide), so I built the web image again and started over from an empty stack.

| Step | Result |
| --- | --- |
| 0.1.0 started; the demo dump of 0.2.0 restored (44 tables, 3106 rows); Files password set; `install-updater.sh 0.2.2` | 0.2.2 runs with its updater; 19 migrations; no `plan` table |
| Settings → Versions: releases token saved, "Install 0.3.0" offered | `prod-versions-before` |
| 0.2.2 → 0.3.0 from Settings → Versions, with the Files password | "LifeOS 0.3.0 is installed" in 30 s; `install-0.3.0-dialog`, `-progress`, `-result` |
| After the update | `GET /api/health` says 0.3.0; 20 migrations, the last one `20261128190000_plans`, finished; `plan` and `plan_occurrence` empty; the calendar includes plans; 382 days kept; `migrate` log: "All migrations have been successfully applied" |
| No plan yet | Plans page and statistics empty (`prod-plans-empty-0.3.0`, `prod-statistics-empty-0.3.0`); Today has no plans section; Health shows "Home upkeep — Not tracked yet" (`prod-health-breakdown-0.3.0`); score 793 |
| Five plans created in the panel | "Vacuum" and "Tidy the room" from their presets; "Evening session", gym, Wednesday and Saturday 18:30–19:30, linked to "Home routine"; "Weekly reading", 100 pages a week; "Long run", Sunday, 8 km or more. Each rule was read back ("Every 17 days, give or take 3; next on Sat 28 Nov"). Score still 793 |
| Used from Today | "Vacuum" done: 5 coins, the chest opens, streak 1, next on Tue 15 Dec. "Tidy the room" declined: stays on the day as declined, next on Tue 8 Dec. "Evening session" postponed: the panel proposes tomorrow, the row says "Postponed to tomorrow · 18:30–19:30" |
| After use | Home upkeep 49 / 65 (1 done, 1 declined), score 842; statistics and calendar show the three states |
| "Long run" deleted, then restored | The confirmation says what is kept; the plan moves to "Archived" with "deleted on Sat 28 Nov"; "Restore" brings it back |

On the scratch stack (API on 4100, demo data seeded with eight plans and twelve weeks of history) the same actions were played on a plan due today, an overdue one and a monthly one done three days early, and a decline was undone from Today.

### Your answers, as built

| # | Your answer | As built |
| --- | --- | --- |
| Layout | Plans page with the tabs "Plans" and "Statistics"; Today section between the sheet and "This week"; side panel with the rule read back | As asked. The address keeps the view and the open plan (`/plans?view=statistics`, `?plan=new`, `?plan=<id>`) |
| 1 | Home upkeep proportional | 65 × (1 − (missed + half the declined) ÷ settled) over the 30 days of the score |
| 2 | Nothing settled: 0 and "not tracked yet" | `tracked: false`, shown as "Not tracked yet"; creating a plan changes nothing |
| 3 | A late done leaves the missed one missed, fulfils the next one early and re-anchors | The next occurrence opens the day after the missed window; done on that day, it counts from that day |
| 4 | A postponed occurrence done in time earns coins and continues the streak; it can be postponed again within the same limit | As asked |
| 5 | A decline freezes the streak, a miss breaks it | As asked, in the row, the statistics and the two streak achievements |
| 6 | "Delete" archives | As asked: gone from the list, the calendar and Today; kept in the statistics (marked "deleted") and in Health; "Archived" list with "Restore"; pause stays |
| 7 | Colours as proposed, home in a named neutral token | `color.home`, the neutral set under its own name in both themes |
| 8 | Ninth achievement category "Plans" | Five achievements in `config/achievements.json`; shield frame; its line in `docs/design/character-assets.md` |
| 9 | 5, 15 and 40 coins | As asked |
| 10 | Sixth fresh start category "Plans history" | As asked |
| 11 | A period goal is one all-day item on the last day of its period, with its percentage | As asked, in the calendar and on Today |
| 12 | Gym: any session that day validates | As asked; the linked routine is what "Start" opens |
| Presets | As proposed | Tidy the room every 10 days ± 3, Vacuum every 17 days ± 3, Clean every 14 days ± 3, Change the sheets monthly on the 1st ± 3 |

### Tests whose expected numbers changed

You asked for every test whose expected numbers changed. Compared file by file with the untouched copy of 0.2.2. No rule changed; where a title stated a number, the title follows it.

**Score, new split (70, 70, 65, 65, 65, 65; alcohol parts 35, 21, 14; weight headlines 65, 52, 45.5, 32.5, 19.5, 0).**

- `apps/api/src/domain/score/score-rules.spec.ts`
  - "give health five criteria of 80 points, gym last" is now "give health six criteria, sleep and alcohol of 70 points and the others of 65, home upkeep last"
  - "scale the four earlier health criteria from 100 to 80 by the same factor" is now "scale the alcohol and weight points to their maximum, with the shares they had out of 100"
  - "split the alcohol points between free days, weeks within the limit and weeks with fewer drinks"
  - "give points to every plan headline, none without a headline"
- `apps/api/src/domain/score/criteria.spec.ts`
  - Sleep: "scores nothing without a night"; "gives the average sleep score of the nights as a share of its 70 points" (was 80); "reaches its maximum with perfect nights and never passes it"; "counts the first night of the window and ignores the nights outside"
  - Alcohol: "scores nothing without a logged day, against the default goals"; "reaches its maximum with sober weeks and never passes it"; "gives 35 points for the alcohol-free days, 21 for the weeks within the limit and 14 for the weeks not above the previous one" (was 40, 24, 16); "gives the full 35 points with a target of zero days" (was 40); "caps the alcohol-free days at their target"; "pools the alcohol-free days over the days elapsed, so a week in progress does not lower the score"; "does not count an unlogged day as alcohol-free"; "keeps a week exactly at the limit within it, and a week just above out of it"; "counts a week with as many drinks as the previous one, not a week with one more"; "leaves a week out of the comparison when its previous week has no logged day, with 0 of the 14 points when none is comparable" (was 16)
  - Running: "scores nothing without a run"; "gives the part of the target that was run"; "reaches its maximum at the target and never passes it"; "measures against 40 km without a goal"; "only counts the runs of the window"; "is complete with a goal of zero kilometres"
  - Weight: the table of headlines (`it.each`); "scores nothing without a weight in the window"; "reads the latest weight of the window with the weights logged before the window"; "ignores the weights logged after the date"
- `apps/api/src/domain/score/evolution-score.spec.ts`
  - "has the three pillars in order, each tracked with its criteria"; "adds the criteria into the pillars and the pillars into the total"; "gives the same score whatever was logged after the date"; "uses the goals it is given"
  - Gym: "is worth 65 points, in a health pillar of six criteria that add up to 400" (was "is worth 80 points, like each of the four earlier criteria"); "leaves the four earlier criteria at the share of their new maximum they had out of 100" (was "…at eight tenths of their former points"); "uses the default weekly target of 3 gym sessions without goals"; "counts a day with three sets as one session, against three a week"; "caps a week at its target, so seven sessions in one week count as three"; "follows the weekly target edited in the goals"
  - History: "counts the gym sessions of each ISO week in the health pillar"; "is recomputed when the gym target changes"; "scales the earlier health criteria in every week of the history"
- `apps/api/src/interface/score/score.controller.spec.ts`
  - "gives every criterion with its points, maximum and inputs"; "rounds each criterion, then adds the rounded points into the pillars and the total"; "gives the change against the score 30 days earlier"; "lists six health criteria, gym before home upkeep, with three sessions a week by default" (was "lists five health criteria of 80 points, gym last, …"); "counts a day as a session from three sets, over all its workouts"; "follows the gym target set in the goals"; "puts the sessions of each week in the history"; "gives one total per ISO week, at its Sunday, and at the end date for the last week: 35 points per outing within the weekly target plus the alcohol criterion"
- `packages/contracts/src/score/score.spec.ts`
  - "know the pillars, their states and the criteria"; "give Health six criteria: sleep and alcohol of 70 points, the four others of 65" (was five of 80); "scale the alcohol parts to 70 points and the weight plan points to 65" (was to 80)
- Web, whose score fixture `apps/web/test/score-fixtures.ts` now carries the new split and a home upkeep row with the same Health total of 236
  - `apps/web/src/features/today/hero.test.ts`: "are health, learning and social with their description and points out of their maximum"; "break down into their criteria with their points, and their counts for a weekly habit"
  - `apps/web/src/features/today/TodayPage.test.tsx`: "shows the three pillars as inline bars with their description and points"; "shows the criteria of a pillar and their points on focus and on hover"

**Other counts that grew by one, with no number of the score involved.**

- Five automatic calendar sources instead of four: `domain/calendars/occurrences.spec.ts` (ten tests, among them "lists the five sources with their fixed names and colours"), `domain/calendars/belgian-holidays.spec.ts`, `application/demo/demo-calendar.spec.ts`, `interface/calendars/calendar.controller.spec.ts` (two), `prisma-calendar-repositories.integration.spec.ts`, `packages/contracts/src/calendar/calendar.spec.ts` (three), and on the web `calendar-queries.test.tsx` (four), `calendars.test.tsx` (four).
- Six fresh start categories instead of five: `domain/fresh-start/fresh-start-rules.spec.ts` (two), `counted-history.spec.ts`, `interface/fresh-start/fresh-start.controller.spec.ts`, `fresh-start.integration.spec.ts` (kept tables 30 → 31, emptied 13 → 14; two titles say "six"), and on the web `fresh-start.test.tsx` (three), `fresh-start-details.test.tsx`.
- Nine achievement categories and 107 achievements (375 badges) instead of eight and 102: `domain/milestones/character.spec.ts`, `interface/milestones/milestones.controller.spec.ts` (four; the coins of the history now include the plan coins of the demo data), `repository-catalogue.spec.ts`, `missions-catalogue.spec.ts`, and on the web `achievements-view.test.ts`, `CharacterPage.test.tsx`, `ui/pixel/badges.test.ts` (three).
- Nineteen style guide sections instead of eighteen: `app/routes.test.tsx` (two), `style-guide-themes.test.tsx`.
- Demo data with plans: `application/demo/demo-data-summary.spec.ts` (two), `scripts/demo-seed.spec.ts` (two), `demo-garmin.integration.spec.ts`.

### Screenshots

In `docs/reports/0036-plans/`, 85 files. `-1920` is the desktop, `-390` the phone; a name without a phone file is noted.

| State you listed | Files |
| --- | --- |
| Empty | `prod-plans-empty-0.3.0`, `prod-statistics-empty-0.3.0`, `prod-today-no-plans-0.3.0` |
| A plan due today, an overdue one | `plans` ("Tidy the room — Today", "Vacuum — Overdue by 2 days"), `today`, `today-plans-section`, `prod-today-plans` (desktop) |
| Declined and postponed occurrences | `plans-after-actions`, `today-after-actions`, `today-plans-section-after-actions`, `calendar-day-2026-11-28`, `calendar-day-2026-11-29`, `calendar-detail-declined`, `calendar-detail-postponed`, `plans-postpone-picker` (desktop), `prod-today-after` (desktop), `prod-plans-used` |
| Statistics | `statistics`, `prod-statistics-used` |
| Calendar | `calendar-week`, `calendar-month`, `calendar-week-after-actions`, `calendar-month-after-actions`, `prod-calendar-week` |
| Panel | `panel-new-preset`, `panel-new-weekdays`, `panel-new-goal`, `panel-edit`, `prod-create-vacuum` and `prod-create-gym` (desktop), `prod-delete-question` and `prod-plans-archived` (desktop) |
| Style guide, both themes | `style-guide-plans-default`, `style-guide-plans-default-dark`, `style-guide-calendar-marks-default`, `style-guide-calendar-marks-default-dark`, `style-guide-colours` |
| Rewards, badges, fresh start | `plans-done-reward` and `prod-done-reward` (desktop), `achievements-plans`, `character`, `fresh-start-categories` |
| The update | `prod-versions-before`, `install-0.3.0-dialog`, `install-0.3.0-progress`, `install-0.3.0-result` (desktop), `prod-versions-after`, `prod-health-breakdown-0.3.0` (desktop), `prod-plans-created` |

### What was built

| Layer | Content |
| --- | --- |
| Decision | `docs/decisions/ADR-0035-plans-and-home-upkeep.md`, verbatim |
| Database | Tables `plan` and `plan_occurrence`, column `calendar.includes_plans`, the coin sources `plan_occurrence` and `plan_period`, the reset category `plans`. No instant column |
| Contracts | `plans/plans.ts`; additions to the calendar, the score, the milestones and the fresh start |
| API, domain | `domain/plans` (rhythms, dates, evidence, timeline, verdict, settlement, actions, streak, day, statistics, presets, home upkeep), `score/home-upkeep-criterion`, `milestones/coins/plan-coins`, three achievement families, `calendars/plan-occurrences` |
| API, application | `PlanTimelines`, `SettlePlans` (first step of every milestones run), `ManagePlans`, `ActOnOccurrence`, `GetPlanDay`, `GetPlanStatistics`; the calendar, the score and the milestones read the same timelines; demo plans |
| API, interface | Eight routes under `/api/plans` (README, "Plans") |
| Web | `style/format/plans`, `color.home`; `ui/StateMark`, `ui/PlanTile`, marks in the calendar grids; `data` queries and actions; `features/plans` (page, sheet, panel, actions, statistics), `features/today/TodayPlans`; `/plans` and its sidebar row; style guide section "Plans" |
| Documents | `README.md`, `docs/architecture.md` ("Plans", score), `docs/operations/raspberry-pi.md`, `docs/design/visual-reference.md` ("Plans"), `docs/design/character-assets.md`, `docs/design/themes.md` |

### Progress, phase by phase

Started on Saturday 28 November 2026 at 18:50. The progress file recorded one time per group of phases.

| # | Phase | Recorded done at |
| --- | --- | --- |
| 0 | Spec saved verbatim with your approval, ADR-0035 recorded, the untouched tree of 0.2.2 copied aside for the update check | 19:50, with phases 1 to 3 |
| 1 | API domain `domain/plans` with its tests | |
| 2 | Migration, schema, repository, use cases, controller, contracts | |
| 3 | Score, coins, streaks, achievements, fresh start category | |
| 4 | Calendar source: API, then marks and actions on the web | 20:20, with phases 5 and 6 |
| 5 | Plans page: list, panel, archived list, statistics | |
| 6 | Today section, style guide, home colour, fresh start form, reward cards, ninth badge category | |
| 7 | Documents, full checks, screenshots, the live update, clean-up | 20:55 |
| 8 | This report | 20:58 |

Choices fixed while building, as the progress file listed them: `active_from`, `paused_on` and `archived_on` on a plan; an occurrence identified by its plan and its due date, with its window, its planned date, its state, its done date, who resolved it and a snapshot of the name, times, distance and goal; an occurrence settled on its done date, on its planned date when declined, on the day after its window when missed; the 30 days during which an automatic verdict is computed again; the prorated first period; home upkeep at 0 and not tracked while nothing is settled; the plan coins of a first run counted as history; missions on their eight categories; eight demo plans.

## Deviations

1. **The live API ran against a scratch PostgreSQL container, not against `lifeos_test` on your server.** A launcher of mine that loaded `.env` was refused, rightly. I started `postgres` in a container of my own on port 5433 with a random password, applied the migrations and seeded the demo data there, and ran my API on 4100 against it. `prisma migrate diff` between the migrations and the schema was run on that server too: no difference. `npm run test:integration` and nothing else used `lifeos_test`.
2. **An occurrence is stored only when it is settled or postponed.** Planned occurrences are computed when read, like the missions before their first run. `SettlePlans` writes the verdicts at the start of every milestones run: at start-up, after each change, after a Garmin sync. Automatic verdicts of the last 30 days are computed again each time; rows marked by hand never are. The spec did not say where occurrences live; this keeps a rhythm change from having anything to rewrite.
3. **After a miss, the next occurrence is open at once and shown as overdue.** This is how your answer 3 is carried out: the missed one stays missed, and "Vacuum — Overdue by 2 days" on Today and on the Plans page is the next occurrence, which you can do now. In the calendar that occurrence sits on its due date and the missed one on its own day.
4. **The first period of a goal is prorated.** A goal of 100 pages a week created on a Saturday asks for 29 pages by Sunday, like the edge weeks of the score. Without it the first period would nearly always be missed.
5. **A new rhythm counts from today.** Changing the days, the interval or the amount of a plan leaves every settled occurrence as it was and derives the future from the day of the change. Renaming, linking or changing the distance does not restart anything.
6. **Plan coins of a first run are part of the history.** On a database that already holds settled occurrences at its first milestones run (the demo seed), the plan coins are summed into the history figure instead of opening dozens of chest cards. On an installation that updates there is no plan yet, so every coin is a gain of its own.
7. **The ninth achievement category has no mission.** Missions keep their eight categories; `config/missions.json` is unchanged.
8. **The day view of the calendar shows every all-day item.** The time grid kept three all-day lanes at most and turned the rest into "+ N more", which opens the day; in the day view there was nowhere further to go, and with plans a Sunday easily holds five items. The limit still applies to the week views.
9. **The name of a calendar item says its state.** "Vacuum, all day, Plans, Declined": a mark alone is not read by assistive technology.
10. **An overdue occurrence is postponed to tomorrow by default, and "Postponed" is said without a date when the occurrence was moved earlier than its due date.** Found on the live data before the first walk-through: for the overdue "Vacuum", due on 10 December, the picker would have proposed today, and a tile on 29 November would have said "Postponed from Thu 10 Dec".
11. **The demo data has plans.** Eight plans with twelve weeks of history; the seed counts plans among the data it asks before replacing, and prints a "Plans" line.
12. **Rates are whole percentages** ("17 %", not "16.7 %"), and the goal of a period chart is written beside its title, because the label of the shared chart is drawn over a bar that passes the goal (Finding 3).

## Findings outside this task

1. **A web test can time out on a busy machine.** "shows every token with its name and value, over its sections" renders every style guide section; it now has nineteen. It takes 1 s alone and timed out once at 5 s while other commands ran. Not changed.
2. **The week view hides all-day items beyond two when a day has more than three.** Existing behaviour; plans make it frequent (a Sunday with a long run, two weekly goals and a home task). The items are reachable from the day view, Today and the Plans page.
3. **The goal label of a bar chart is drawn over a bar that passes the goal.** Visible on "Running · 12 weeks" on Today whenever the current week exceeds the goal. I avoided it in the plan charts only.
4. **The web bundle is 1.33 MB (396 kB compressed)** and Vite warns above 500 kB, as before this task.

## Open questions

1. Is the prorated first period what you want (Deviation 4), or should a goal created in the middle of a week start with the next full week?
2. A weekday occurrence in the future offers "Done" today ("Home routine" of Monday marked done on Saturday). Keep it, or allow it only from the day itself?
3. A linked book or series narrows the pages and episodes counted; the unit "books" counts every finished book whatever the link. Is that right?

## Proposals for later specs

- Reminders and notifications, plans as score targets and the bedtime plan: already in `docs/ideas.md`, left out as you asked.
- Week view of the calendar: let the all-day area grow, or fold plans into one line per day.
- Plan statistics on the Health page, beside home upkeep.
- Presets for gym, running and reading plans.
- Correcting a past occurrence from the statistics, beyond the days the actions allow today.

## Files

| Area | Files |
| --- | --- |
| Documents | New `docs/specs/0036-plans.md`, `docs/decisions/ADR-0035-plans-and-home-upkeep.md`, `docs/reports/0036-plans.md`, `docs/reports/0036-plans/` (85 screenshots). Edited `README.md`, `docs/architecture.md`, `docs/operations/raspberry-pi.md`, `docs/design/visual-reference.md`, `docs/design/character-assets.md`, `docs/design/themes.md`. Deleted `docs/reports/0036-progress.md` |
| Configuration | `config/achievements.json` (five achievements) |
| Contracts | New `plans/plans.ts`, `plans/plans.spec.ts`. Edited `index.ts`, `calendar/calendar.ts`, `score/score.ts`, `milestones/milestones.ts`, `fresh-start/fresh-start.ts` and their specs |
| API, domain | New `plans/*` (fourteen modules, four specs), `score/home-upkeep-criterion.ts` and spec, `milestones/coins/plan-coins.ts`, `milestones/achievements/families/plans.ts`, `milestones/plan-rewards.spec.ts`, `calendars/plan-occurrences.ts` and spec. Edited `score/score-rules.ts`, `score/evolution-score.ts`, `calendars/{occurrence,automatic-sources,user-calendar}.ts` and the five occurrence builders, `fresh-start/{reset-categories,counted-history}.ts`, `milestones/{life-history,reward-records}.ts`, `milestones/coins/{coin-ledger,gains}.ts`, `milestones/achievements/{achievement,history,family-rules}.ts`, `milestones/missions/{mission,mission-catalogue,mission-eligibility}.ts` |
| API, application | New `plans/*` (ten modules, one spec), `demo/demo-plans.ts` and spec. Edited `calendars/list-occurrences.ts`, `score/score-sources.ts`, `milestones/{run-milestones,life-history-reader}.ts`, `demo/{demo-data-seeding,demo-data-summary,generate-demo-data}.ts` |
| API, infrastructure | New `database/prisma-plan-repository.ts`, migration `20261128190000_plans`, two integration specs. Edited `prisma/schema.prisma`, `database/{prisma-calendar-repository,prisma-rewards-repository,prisma-fresh-start-repository,fresh-start-tables}.ts` |
| API, interface and scripts | New `interface/plans/*` (four modules, one spec), `interface/plans-contracts-agreement.spec.ts`. Edited `app.module.ts`, the repository, calendars, score and milestones modules, the score, calendar and fresh start responses, `validation/contract-pipes.ts`, `demo/demo-data-database.ts`, `scripts/demo-seed.ts` |
| API, test support | New `test/plan-samples.ts`, `test/fake-plan-repository.ts`. Edited `test/{start-test-api,demo-stores,life-history,achievement-history}.ts`, `test/integration/test-database.ts`, and the existing specs listed above |
| Web, style | New `style/format/plans.ts` and test. Edited `style/index.ts`, `tokens/{theme,scale}.ts`, `themes/{default,default-dark}.ts`, `themes.test.ts` |
| Web, ui | New `StateMark`, `PlanTile`, `calendar/ItemMark.tsx` with tests. Edited `calendar/{calendar-types,TimeGrid,MonthGrid,EventDetailCard}` and `calendar.module.css`, `DateField`, `AreaMarker`, `pixel/{badges,pictograms}.ts`, `index.ts` |
| Web, data | New `endpoints/plans-endpoints.ts`, `queries/plans-queries.ts` and test. Edited `queries/{query-keys,gym-queries,learning-queries,garmin-queries}.ts`, `index.ts` |
| Web, features | New `plans/*` (page, sheet, panel, actions, statistics, four view modules, samples, styles, four tests), `today/TodayPlans.tsx` and test, `style-guide/PlansSection.tsx`. Edited `today/{TodayPage.tsx,hero.ts}`, `calendar/{CalendarPage.tsx,calendar-directory.ts,calendar-grid-model.ts,occurrence-detail.ts,event-layout.ts}`, `milestones/character-view.ts`, `rewards/reward-cards.ts`, `settings/{fresh-start-view,fresh-start-samples}.ts`, `style-guide/{ColorSection,CalendarSection,PixelBadgeSection,guide-sections}.tsx` |
| Web, app and test support | New `app/PlansRoute.tsx`, `test/fake-plans-api.ts`, `test/plan-fixtures.ts`. Edited `app/{paths.ts,routes.tsx,AppSidebar.tsx,TodayRoute.tsx}`, `scripts/pixel-reference/{cases,tools,reference.test}.ts`, `test/{fake-api,fake-calendar-api,render-today,score-fixtures}.ts`, `test/themes/test-contrast.ts` |

## Follow-ups

### Follow-up 1, Sunday 29 November 2026: answers to the open questions and three corrections

Your message is appended verbatim to `docs/specs/0036-plans.md`. Read these first:

- **Your processes and data.**
  - At 08:05 Docker Desktop was not running and nothing listened on 4000 or 5432. I started Docker Desktop and ran `npm run db:up`, which `npm run test:integration` needs; both are still running. Port 4000 was never queried and `.env` was never opened.
  - `lifeos` was not modified. `lifeos_test` was emptied by the integration tests. The screenshots came from a scratch PostgreSQL container of my own on port 5433, removed since, with my API on 4100 and my web server on 5174, both stopped.
- **No migration, no dependency, nothing in `.env`.** The package versions still say 0.2.2.
- **The update on the production stack was not run again.** The changes are in the API domain and in the web application; the check of 0.2.2 → 0.3.0 in this report predates them.
- **Two points to know** (below, "Choices"): a day with a single all-day plan keeps that plan under its name instead of "Plans · 1"; a phone has no week view, so its screenshots are the day and the month.

#### Checks

Run from the repository root after the last code change. Nothing listened on port 4000.

| Command | When | Result |
| --- | --- | --- |
| `npm run build` | 08:13 to 08:14 | passes |
| `npm run lint` | 08:14 | passes, no error and no warning |
| `npm run format:check` | 08:15 | passes |
| `npm run test` | 08:15 to 08:16 | contracts 26 files / 391 tests, api 248 / 3841 and 2 skipped, web 152 / 3034, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 08:16 to 08:17 | 31 files / 359 tests |

`format:check` was run again after this section was written.

| Moment | contracts | api | web | updater | release | integration |
| --- | --- | --- | --- | --- | --- | --- |
| Report 0036 | 26 / 391 | 248 / 3834 and 2 skipped | 152 / 3021 | 11 / 199 | 1 / 18 | 31 / 359 |
| This follow-up | 26 / 391 | 248 / 3841 and 2 skipped | 152 / 3034 | 11 / 199 | 1 / 18 | 31 / 359 |

#### Your answers

| # | Your answer | As built |
| --- | --- | --- |
| 1 | Keep the prorated first period | Unchanged |
| 2 | "Done" on the own day of an occurrence, when it is overdue, or within its tolerance; never ahead of a fixed weekday | `domain/plans/occurrence-actions`: "Done" is offered from the first day of the tolerance (the due day minus the tolerance; a fixed weekday has none), and at once when the occurrence before was missed and the task stays to be done. The days "Another day" accepts start at the same day. An occurrence postponed to today can be done today; one postponed to a later day can still be done from its original day. Period goals are unchanged |
| 3 | Keep the linked book or series rule | Unchanged |

Tests for each case of answer 2:

- `apps/api/src/domain/plans/occurrence-actions.spec.ts`
  - "is offered from the first day of the tolerance, for a plan every N days": refused the day before, accepted on the first day
  - "is offered on its own day and after it, for a day of its tolerance up to today"
  - "never reaches back into the occurrence before"
  - "is offered within the tolerance of a day of the month"
  - "is not offered ahead of time for a plan on fixed days, only on the day"
  - "is offered for a fixed day once it was postponed to today"
  - "stays offered on its own day for an occurrence postponed to a later day"
  - "is offered at once when overdue: the one before was missed, whatever the tolerance" (was "fulfils the next occurrence when the one before was missed"; same expectations)
- `apps/api/src/interface/plans/plans.controller.spec.ts`
  - "offers Done for a fixed day on that day only, or once it is postponed to today"
  - "offers Done for a flexible task from the first day of its tolerance"
- `apps/web/src/features/plans/plans-page.test.tsx`
  - "does not offer Done ahead of a fixed day: the occurrence is postponed to today, then done"

Two specs described the earlier behaviour and were replaced by the first, second and fifth above: "takes today or an earlier day after the occurrence before" and "is offered for the next occurrence only".

On the seeded data of Sunday 29 November: "Tidy the room" (due today), the overdue "Vacuum" and "Change the sheets" (due on 1 December, tolerance 3) offer "Done"; "Clean" (due on 7 December), "Home routine" (Monday) and "Long run" (next Sunday) offer "Decline" and "Postpone" only (`followup-plans-done-rule`).

#### Corrections

| # | Correction | As built |
| --- | --- | --- |
| A | The plans of a day stay visible in the week view | In the week and work week views the all-day plans have a line of their own under the other all-day items, outside the limit of three lanes. Two plans or more on a day are one line, "Plans · 5", with one mark per plan in the order of their names; its name for assistive technology lists each plan with its state; it opens the day, where every plan has its own line and its actions. `features/calendar/calendar-grid-model`, `ui/calendar/TimeGrid` |
| B | The goal label never over a bar that passes the goal | In the shared model `ui/charts/bar-chart-model`: the label is written above the tallest bar that stands under it when that bar passes the goal, and the scale keeps room for it above that bar, so it stays inside the plot even when every bar passes the goal. Every bar chart with a goal or a limit gets it. On Today, measured in the browser: the two bars under "Goal 20 km" reach 49 and 45, the label ends at 42. The plan charts show "Goal 100 pages" on their line again, and the text beside their title only says in how many periods it was reached |
| C | Three ideas under "Later" | Added to `docs/ideas.md`: presets for gym, running and reading plans; plan statistics on the Health page; correcting a past occurrence from the statistics |

Tests: `ui/charts/chart-models.test.ts` (four: the label on its line, lifted above a passing bar, inside the plot when every bar passes, the scale unchanged otherwise), `ui/charts/charts.test.tsx` (two), `features/calendar/calendar-models.test.ts` (five: the folded line, its own lane under a full all-day area, a single plan, the day view, a timed plan), `ui/calendar/calendar.test.tsx` (one), `features/calendar/calendar-page.test.tsx` (one: the line opens the day). `features/plans/statistics-view.test.ts`, "chart each period goal against its target", expects the label and the shorter note.

#### Choices

1. **A single all-day plan keeps its name.** "Plans · 1" would hide the name and gain nothing; the plan sits on the plans line under its own name and opens its details. From two plans on, the day is folded.
2. **The plans line is one more lane.** A week with plans shows up to three lanes of other all-day items, then the plans line, so the all-day area can be four lanes high.
3. **Timed plans are not folded.** A gym session at 18:30 stays at its hour in the grid.
4. **A phone has no week view**, only the day and the month. `followup-calendar-busy-day-390` and `followup-calendar-busy-month-390` show the same Sunday there: every plan on its line in the day view, coloured dots with "+ 10" in the month. The month view is unchanged (open question below).
5. **The width of the goal label is estimated**, 7 px per character, from two new chart tokens (`--chart-tick-character`, `--chart-tick-height`); a chart is drawn without measuring text. A label wider than the estimate would need a larger figure.
6. **Docker Desktop and the development database were started by me**, as in Report 0035.

#### Screenshots

Eleven more files in `docs/reports/0036-plans/`, 96 in all.

| What you asked | Files |
| --- | --- |
| A busy week, desktop | `followup-calendar-week-busy-1920` (Sunday: "Brunch at Ines's", "+ 2 more", "Plans · 5"), `followup-calendar-day-from-plans-line-1920` (after a click on the line), `followup-calendar-work-week-1920` |
| The same, phone | `followup-calendar-busy-day-390`, `followup-calendar-busy-month-390` |
| "Running · 12 weeks" with a week above its goal | `followup-running-chart-above-goal-1920`, `-390` (the current week at 26.1 km for a goal of 20) |
| Also | `followup-statistics-goal-charts-1920`, `-390`; `followup-plans-done-rule-1920`, `-390` |

#### Superseded in the report above

- Open questions 1 to 3 are answered.
- Deviation 12 and Finding 3: the goal label is fixed in the shared chart, and the plan charts no longer avoid it.
- Finding 2: the week views no longer hide plans.
- The second and third proposals for later specs are in `docs/ideas.md`, with the correction of past occurrences.

#### Open question

1. In the month view a day shows three lines at most on a desktop and coloured dots on a phone, then "+ N", which opens the day. Plans count among them like any other item. Should they have a line of their own there too?

#### Progress

| # | Step | Done at |
| --- | --- | --- |
| 1 | Answer 2, the rule for "Done" | 08:08 |
| 2 | Correction B, the goal label | 08:10 |
| 3 | Correction A, the plans line | 08:12 |
| 4 | Correction C and the documents | 08:14 |
| 5 | Spec appended, full checks, screenshots | 08:19 |
| 6 | This section | 08:20 |

#### Files

| Area | Files |
| --- | --- |
| Documents | Edited `docs/specs/0036-plans.md` (your message appended), `docs/reports/0036-plans.md`, `docs/ideas.md`, `README.md`, `docs/architecture.md`, `docs/design/visual-reference.md`. Eleven screenshots added. `docs/reports/0036-progress.md` created for this follow-up, folded in and deleted |
| API | Edited `domain/plans/{occurrence-actions,plan-rhythm,plan-day}.ts`, `domain/plans/occurrence-actions.spec.ts`, `interface/plans/plans.controller.spec.ts` |
| Web, style and ui | Edited `style/tokens/scale.ts`, `style/themes.test.ts`, `ui/charts/{bar-chart-model.ts,ChartAxes.tsx,BarChart.tsx,chart-models.test.ts,charts.test.tsx}`, `ui/calendar/{calendar-types.ts,TimeGrid.tsx,calendar.module.css,calendar.test.tsx}`, `ui/index.ts` |
| Web, features and test support | Edited `features/calendar/{calendar-grid-model.ts,calendar-models.test.ts,calendar-page.test.tsx}`, `features/plans/{statistics-view.ts,statistics-view.test.ts,plan-samples.ts,plans-page.test.tsx}`, `test/fake-plans-api.ts` |
