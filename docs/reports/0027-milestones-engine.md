# Report 0027 — Milestones: experience, levels, traits, achievements engine, Character page

## Status

Complete. The eight acceptance criteria are met. Seven things to read first:

- **Apply the migration before you start your API.** `20261116210000_milestones` exists as a file and is applied to `lifeos_test` only. Run `npm run db:migrate`, then `npm run dev:api`. Without the migration the API starts, logs "The milestones could not be brought up to date" and the Character page shows "Couldn't load the character"; everything else works.
- **The first start on `lifeos` backfills your real history.** It writes only into the four new tables. On the demo data the first run took about one second.
- **The task was resumed on Tuesday 17 November.** The first session stopped in Phase 2 without updating the progress file. The spec with the plan approval was on disk; the plan text itself (choices 1 to 39) was not, and I read it back from the record of the first session on this machine. Nothing had to be reconstructed.
- **One mistake of mine to report.** I typed `git --version` inside one shell command. The whole command was refused before it ran, so no git command was executed, and I ran the rest again without it.
- **Docker Desktop was not running**, so Postgres was down. I started Docker Desktop and ran `npm run db:up`. Both are still running.
- **Nothing of yours was touched.** Nothing listened on port 4000 or 5173 at any moment of this session. `lifeos` has the same row counts and the same eleven migrations at 17:25 and at 17:45. My own API (4100) and web server (5174) are stopped. `lifeos_test` was seeded again at the end.
- **Not watched live:** the walk on hover, focus and tap, and the still frame under reduced motion, are covered by component tests only. I looked at the page in a real browser at 1920, 1366 and 390 px, at rest.

`docs/reports/0027-progress.md` was updated after Phases 2, 3, 4 to 6 and 7; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Tuesday 17 November 2026 between 17:43 and 17:45, with nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 18 files / 255 tests, api 166 / 2315, web 101 / 2165 |
| `npm run test:integration` | 15 files / 206 tests |

| Moment | contracts | api | web | integration |
| --- | --- | --- | --- | --- |
| Start of the task (Report 0026) | 17 / 247 | 128 / 2031 | 89 / 1974 | 14 / 198 |
| Start of this session | 17 / 247 | 131 / 2064 | 89 / 1974 | not run |
| After Phase 2 | 18 / 255 | milestones only, 12 / 87 | not run | not run |
| After Phase 3 | 18 / 255 | milestones only, 25 / 198 | not run | not run |
| After Phases 4 to 6 | 18 / 255 | 166 / 2310 | 98 / 2130, one failing | 15 / 206 |
| After Phase 7 | 18 / 255 | 166 / 2310 | 101 / 2165 | 15 / 206 |
| End | 18 / 255 | 166 / 2315 | 101 / 2165 | 15 / 206 |

The one failing web test after Phase 6 was the list of style-guide sections, which needed the two new sections; it was fixed in Phase 7.

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Migration as a file, applied cleanly to `lifeos_test`, `lifeos` not modified | Met. `prisma migrate deploy` applied it at 17:25; `lifeos` still ends at `20261115190000_gym`. |
| 2 | Domain tests for XP, freezing, badge XP, levels and stages, backfill, pending XP, each trait, one step, no data, weight at target, each family, backfilled unlock dates, progress | Met. 28 spec files under `apps/api/src/domain/milestones`, 226 tests. |
| 3 | Catalogue validated at start-up; a malformed file names the entry; an edited threshold applies after a restart | Met, in tests and live (below). |
| 4 | A drawn file replaces the generated part | Met. `asset-override.png`, with two test files. |
| 5 | The Character page matches `in-context.png` at 1920 × 1080 with real values from `lifeos_test` | Met, with the differences listed under Deviations 12. |
| 6 | Streak margin and `ideas.md` | Met. |
| 7 | Build, lint, format:check, test, test:integration | Met. |
| 8 | Six screenshots | Met, in `docs/reports/0027-milestones-engine/`. |

### Backfill on `lifeos_test` with the demo data

First run of my API on port 4100 after `npm run db:seed -- lifeos_test`. Its log line: "Milestones: 392 day(s) frozen, 336 trait state(s) stored, 139 tier(s) unlocked, 15 level-up(s)".

| Item | Value |
| --- | --- |
| Days frozen | 392, from 20 October 2025 to 15 November 2026 |
| XP from days | 16,832 (scores from 110 to 853, 434 on average) |
| XP from tiers | 16,200, for 139 tiers: 56 bronze, 48 silver, 29 gold, 5 platinum, 1 diamond |
| Total | 33,032 XP |
| Level | 16, with 3,032 / 4,000 XP, 968 XP to level 17 |
| Stage | 5 of 7, first clothes and a tool; stage 6 at level 20, 14,468 XP away |
| Stage changes | Stage 2 on 11 November 2025, stage 3 on 24 January 2026, stage 4 on 18 June 2026, stage 5 on 6 November 2026 |
| Pending | +83 XP for 16 November, +84 XP for 17 November |
| Trait states | 336: six traits over 56 weeks, from the week of 20 October 2025 to the week of 9 November 2026 |

| Trait | State on 17 November | Figure | Next |
| --- | --- | --- | --- |
| Sleep | rested eyes | 7 h 04 average | holds above 7 h |
| Weight | heavier silhouette | 9.9 of 31.5 kg lost | middle from 10.5 kg lost |
| Activity | brisk walk | 22.4 km a week | holds above 15 km |
| Social | upright and open | 3 outings a week | holds above 1.5 a week |
| Gym | defined arms | 3 sessions a week | holds above 2.5 a week |
| Learning | glasses on | 7 learning days a week | stays on from 2 days a week |

| Category | Unlocked | Highest tier |
| --- | --- | --- |
| Running | 29 of 69 | gold |
| Sleep | 9 of 29 | gold |
| Weight | 8 of 25 | gold |
| Gym | 16 of 52 | silver |
| Learning | 22 of 65 | platinum |
| Social | 21 of 38 | platinum |
| Drinks | 19 of 46 | gold |
| Logging | 15 of 26 | diamond |

A day's stored score is the total that `GET /api/score` shows for that day: a test compares four days of the backfill with the score use case.

### The catalogue, live

- **Malformed file.** With a copy whose second entry had the tiers 10, 50, 50, 400, 1000 and whose twelfth entry had the family `steps`, the API refused to start with: `achievements catalogue, entry 2 "runs-total": tiers must be five increasing numbers, or one number` and `achievements catalogue, entry 12 "first-5k": family must be one of running-distance, longest-run, …`.
- **Edited threshold.** "Distance run" stood at 896.8 of 1,000 km with platinum locked. With platinum lowered to 800 in a copy of the file and a restart, the log said "Milestones: 1 tier(s) unlocked", platinum was unlocked with the date 18 October 2026 (the day 800 km was first met) and the count went from 139 to 140. No code changed.
- **Renamed entries.** I renamed nine entries in the file while the API ran; the page showed the old names until the restart and the new ones after it.

### Screenshots

In `docs/reports/0027-milestones-engine/`, taken in headless Microsoft Edge 157 at a device scale of 1.

| File | Content |
| --- | --- |
| `character-1920.png` | The page with the seeded demo data, 1920 × 1080, no scrolling |
| `character-390.png` | The same at 390 px, whole page (2,777 px high): character, level, traits, next stage and level-ups, badges, categories |
| `character-great-month-1920.png` | The last six weeks altered to 8 h nights and 88 kg: every trait at its best, level 17 |
| `character-bad-month-1920.png` | The last six weeks altered to 5 h nights, 108 kg, no run, outing, workout or learning entry: every trait at its worst, level 14, stage 4 |
| `badge-sheet.png` | The style-guide section: the eight shapes, then every family locked and at its five tiers |
| `asset-override.png` | The page with `artwork/character/stage-5.png` and `artwork/badges/frames/running-gold.png` in place |

The great and bad months come from real engine output: I altered `lifeos_test` with SQL, emptied the four tables and let the engine rebuild everything. For the asset override I wrote the two files while the API and the web server ran; the listing answered them at once and the reloaded page showed the drawn stage, with the generated glasses and bands over it, and the drawn frame on the Running badge. I removed the two files afterwards; the repository holds no `artwork/` folder.

### What was built

| Part | Content |
| --- | --- |
| A, experience and levels | Daily XP from the score total, frozen at the first run after 05:00 on D + 2; tier XP; the level curve and seven stages; level-ups replayed in date order and stored with their date; pending XP computed on read |
| B, traits | Six traits evaluated per ended week, one step at a time, the last state kept without data, stored per week; the weight rule of choice 9 |
| C, achievements | `config/achievements.json`, 102 entries in 36 families; validation at start-up; one rule per family returning a best-so-far series; one generic unlock step; progress text |
| D, assets | The generator ported to TypeScript, `PixelCharacter` and `PixelBadge`, the artwork folder served by the API, `docs/design/character-assets.md` |
| E, page | The sidebar group "Milestones" with "Character" at `/milestones/character` |
| F, ADR | `docs/decisions/ADR-0028-milestones-experience-levels-traits-and-achievements.md`, written by the first session |
| G | The streak margin; the two `ideas.md` edits |

The engine runs at start-up, after every successful change request (one interceptor) and after a successful Garmin sync (the sync observer). It runs one at a time, and once more for the requests received meanwhile. A read never starts a run; it waits for the one in progress. Seeding does not go through HTTP, so it never starts one, and it empties the four tables.

The port of the generator was done by a parallel agent of this session, under my instructions. It reports that the port matches the exploration scripts pixel for pixel on every reference case: the 1,134 resting combinations of stage and traits, all idle and walk cells for three presets, the props, the scenes and 80 badge frames. A test fails when either side changes.

### The first catalogue

102 achievements: 62 with five tiers and 40 with one, 350 badges in all. Tiers read bronze / silver / gold / platinum / diamond.

| Category | Five tiers | One tier | Badges |
| --- | --- | --- | --- |
| Running | 11 | 14 | 69 |
| Sleep | 5 | 4 | 29 |
| Weight | 4 | 5 | 25 |
| Gym | 10 | 2 | 52 |
| Learning | 12 | 5 | 65 |
| Social | 7 | 3 | 38 |
| Drinks | 8 | 6 | 46 |
| Logging | 5 | 1 | 26 |

| # | Category | Achievement | What counts | Tiers | Family and parameters |
|---|---|---|---|---|---|
| 1 | Running | Distance run (`running-distance`) | Kilometres run in total. | 25 / 100 / 300 / 1,000 / 2,500 | `running-distance` |
| 2 | Running | Runs (`runs-total`) | Runs recorded by the watch. | 10 / 50 / 150 / 400 / 1,000 | `runs` |
| 3 | Running | Runs of 10 km or more (`long-runs`) | Runs of at least 10 km. | 1 / 5 / 20 / 50 / 100 | `runs`: minKm 10 |
| 4 | Running | Early runs (`early-runs`) | Runs started before 8 in the morning. | 1 / 5 / 20 / 50 / 100 | `runs`: beforeHour 8 |
| 5 | Running | Kilometres in one week (`best-running-week`) | The most kilometres run in one week. | 10 / 20 / 30 / 45 / 60 | `running-best-period`: period week, measure km |
| 6 | Running | Kilometres in one month (`best-running-month`) | The most kilometres run in one calendar month. | 40 / 80 / 120 / 180 / 250 | `running-best-period`: period month, measure km |
| 7 | Running | Runs in one week (`runs-in-a-week`) | The most runs in one week. | 2 / 3 / 4 / 5 / 6 | `running-best-period`: period week, measure runs |
| 8 | Running | Metres climbed (`running-climb`) | Elevation gained while running, in total. | 500 / 2,000 / 5,000 / 15,000 / 40,000 | `running-climb` |
| 9 | Running | Weeks at the running goal (`running-goal-weeks`) | Weeks whose distance reached the weekly running goal. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target running |
| 10 | Running | Running goal streak (`running-goal-weeks-in-a-row`) | Weeks in a row at the weekly running goal. | 2 / 4 / 8 / 16 / 26 | `weeks-at-target-in-a-row`: target running |
| 11 | Running | Running on a public holiday (`holiday-run`) | Runs on a Belgian public holiday. | 1 / 3 / 6 / 10 / 20 | `runs`: holiday any |
| 12 | Running | First 5 km (`first-5k`) | A run of 5 km. | 5 (bronze) | `longest-run` |
| 13 | Running | First 10 km (`first-10k`) | A run of 10 km. | 10 (silver) | `longest-run` |
| 14 | Running | First half marathon (`first-half-marathon`) | A run of 21.1 km. | 21.1 (platinum) | `longest-run` |
| 15 | Running | First marathon (`first-marathon`) | A run of 42.2 km. | 42.2 (diamond) | `longest-run` |
| 16 | Running | New Year's Day run (`run-on-new-years-day`) | A run on New Year's Day. | 1 (gold) | `runs`: holiday new-years-day |
| 17 | Running | Easter Monday run (`run-on-easter-monday`) | A run on Easter Monday. | 1 (gold) | `runs`: holiday easter-monday |
| 18 | Running | Labour Day run (`run-on-labour-day`) | A run on Labour Day. | 1 (gold) | `runs`: holiday labour-day |
| 19 | Running | Ascension Day run (`run-on-ascension-day`) | A run on Ascension Day. | 1 (gold) | `runs`: holiday ascension-day |
| 20 | Running | Whit Monday run (`run-on-whit-monday`) | A run on Whit Monday. | 1 (gold) | `runs`: holiday whit-monday |
| 21 | Running | National Day run (`run-on-national-day`) | A run on National Day. | 1 (gold) | `runs`: holiday national-day |
| 22 | Running | Assumption run (`run-on-assumption`) | A run on Assumption. | 1 (gold) | `runs`: holiday assumption |
| 23 | Running | All Saints' Day run (`run-on-all-saints-day`) | A run on All Saints' Day. | 1 (gold) | `runs`: holiday all-saints-day |
| 24 | Running | Armistice Day run (`run-on-armistice-day`) | A run on Armistice Day. | 1 (gold) | `runs`: holiday armistice-day |
| 25 | Running | Christmas Day run (`run-on-christmas-day`) | A run on Christmas Day. | 1 (gold) | `runs`: holiday christmas-day |
| 26 | Sleep | Nights of 7 h or more (`nights-7h`) | Nights with at least 7 hours of sleep. | 7 / 30 / 100 / 250 / 500 | `nights`: minHours 7 |
| 27 | Sleep | Nights of 8 h or more (`nights-8h`) | Nights with at least 8 hours of sleep. | 5 / 20 / 60 / 150 / 300 | `nights`: minHours 8 |
| 28 | Sleep | Nights with a score of 80 or more (`nights-score-80`) | Nights whose sleep score reached 80. | 5 / 25 / 75 / 200 / 400 | `nights`: minScore 80 |
| 29 | Sleep | Streak of 7 h nights (`nights-7h-in-a-row`) | Nights in a row with at least 7 hours of sleep. | 3 / 5 / 7 / 14 / 30 | `nights-in-a-row`: minHours 7 |
| 30 | Sleep | Nights of deep sleep (`deep-sleep-nights`) | Nights with at least 90 minutes of deep sleep. | 5 / 25 / 75 / 200 / 400 | `deep-sleep`: minMinutes 90 |
| 31 | Sleep | Sleep score of 85 (`sleep-score-85`) | A night with a sleep score of 85 or more. | 85 (silver) | `best-sleep-score` |
| 32 | Sleep | Sleep score of 90 (`sleep-score-90`) | A night with a sleep score of 90 or more. | 90 (gold) | `best-sleep-score` |
| 33 | Sleep | Sleep score of 95 (`sleep-score-95`) | A night with a sleep score of 95 or more. | 95 (platinum) | `best-sleep-score` |
| 34 | Sleep | A night of 9 h (`night-9h`) | A night with at least 9 hours of sleep. | 1 (bronze) | `nights`: minHours 9 |
| 35 | Weight | Kilograms lost (`kilograms-lost`) | Kilograms lost since the first weigh-in. | 2 / 5 / 10 / 20 / 30 | `kilograms-lost` |
| 36 | Weight | Weigh-ins (`weigh-ins-total`) | Days with a weight entered. | 10 / 50 / 150 / 365 / 1,000 | `weigh-ins` |
| 37 | Weight | On-plan streak (`weigh-ins-on-plan-in-a-row`) | Weigh-ins in a row inside the corridor of the weight plan, or ahead of it. | 7 / 14 / 30 / 60 / 120 | `weigh-ins-in-a-row`: onPlan true |
| 38 | Weight | Weigh-in streak (`weigh-in-days-in-a-row`) | Days in a row with a weight entered. | 7 / 14 / 30 / 60 / 120 | `weigh-ins-in-a-row` |
| 39 | Weight | Under 100 kg (`under-100`) | A weigh-in under 100 kg. | 1 (gold) | `weigh-ins`: belowKg 100 |
| 40 | Weight | Under 95 kg (`under-95`) | A weigh-in under 95 kg. | 1 (gold) | `weigh-ins`: belowKg 95 |
| 41 | Weight | Under 90 kg (`under-90`) | A weigh-in under 90 kg. | 1 (platinum) | `weigh-ins`: belowKg 90 |
| 42 | Weight | Under 85 kg (`under-85`) | A weigh-in under 85 kg. | 1 (platinum) | `weigh-ins`: belowKg 85 |
| 43 | Weight | Target weight reached (`target-weight-reached`) | A weigh-in at the target weight of the plan. | 1 (diamond) | `weigh-ins`: atTarget true |
| 44 | Gym | Gym sessions (`gym-sessions`) | Days with a session of at least three sets. | 5 / 25 / 75 / 150 / 300 | `gym-sessions` |
| 45 | Gym | Load lifted (`load-lifted`) | Kilograms lifted in total, repetitions times weight. | 1,000 / 5,000 / 20,000 / 60,000 / 150,000 | `load-lifted` |
| 46 | Gym | Load in one session (`load-in-one-session`) | The most kilograms lifted in one day. | 250 / 500 / 1,000 / 2,000 / 3,500 | `load-lifted`: inOneSession true |
| 47 | Gym | Repetitions (`repetitions-total`) | Repetitions done in total. | 500 / 2,500 / 10,000 / 30,000 / 80,000 | `repetitions` |
| 48 | Gym | Push-ups (`push-ups-total`) | Push-ups done in total. | 100 / 500 / 2,000 / 6,000 / 15,000 | `repetitions`: exercise pushUp |
| 49 | Gym | Squats (`squats-total`) | Bodyweight squats done in total. | 100 / 500 / 2,000 / 6,000 / 15,000 | `repetitions`: exercise bodyweightSquat |
| 50 | Gym | Longest plank (`longest-plank`) | The longest plank held, in seconds. | 30 / 60 / 90 / 120 / 180 | `best-set`: exercise plank, measure seconds |
| 51 | Gym | Push-ups in one set (`push-ups-in-one-set`) | The most push-ups in one set. | 10 / 20 / 30 / 45 / 60 | `best-set`: exercise pushUp, measure repetitions |
| 52 | Gym | Weeks at the gym target (`gym-target-weeks`) | Weeks whose sessions reached the weekly gym target. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target gym |
| 53 | Gym | Gym target streak (`gym-target-weeks-in-a-row`) | Weeks in a row at the weekly gym target. | 2 / 4 / 8 / 16 / 26 | `weeks-at-target-in-a-row`: target gym |
| 54 | Gym | First workout of the year (`first-workout-of-the-year`) | A gym session in the first week of January. | 1 (silver) | `gym-sessions`: monthDay 01-01, untilMonthDay 01-07 |
| 55 | Gym | Workout on a public holiday (`holiday-workout`) | A gym session on a Belgian public holiday. | 1 (silver) | `gym-sessions`: holiday any |
| 56 | Learning | Episodes in English (`english-episodes`) | Episodes watched with English audio. | 10 / 50 / 150 / 400 / 1,000 | `episodes` |
| 57 | Learning | Episodes without French subtitles (`episodes-without-french-subtitles`) | Episodes in English with English subtitles or none. | 5 / 25 / 100 / 250 / 600 | `episodes`: subtitles not-french |
| 58 | Learning | Pages read (`pages-read`) | Pages read in total. | 100 / 500 / 2,000 / 5,000 / 15,000 | `pages-read` |
| 59 | Learning | Pages read in English (`pages-read-in-english`) | Pages read in books in English. | 50 / 250 / 1,000 / 3,000 / 8,000 | `pages-read`: language english |
| 60 | Learning | Pages in one day (`pages-in-one-day`) | The most pages read in one day. | 20 / 40 / 60 / 100 / 150 | `pages-read`: inOneDay true |
| 61 | Learning | Words learned (`words-learned`) | Words added to the vocabulary. | 25 / 100 / 300 / 750 / 2,000 | `words-learned` |
| 62 | Learning | Books finished (`books-finished`) | Books marked as finished. | 1 / 3 / 8 / 15 / 30 | `books-finished` |
| 63 | Learning | Seasons watched (`seasons-watched`) | Seasons of which every episode was watched. | 1 / 3 / 6 / 12 / 25 | `seasons-watched` |
| 64 | Learning | Learning streak (`learning-days-in-a-row`) | Days in a row with an English episode, ten pages read or a new meaning. | 3 / 7 / 14 / 30 / 60 | `learning-days-in-a-row` |
| 65 | Learning | Weeks at the episodes target (`episodes-target-weeks`) | Weeks whose English episodes reached the weekly target. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target episodes |
| 66 | Learning | Weeks at the pages target (`pages-target-weeks`) | Weeks whose pages read reached the weekly target. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target pages |
| 67 | Learning | Weeks at the vocabulary target (`words-target-weeks`) | Weeks whose new meanings reached the weekly target. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target words |
| 68 | Learning | A book in English (`english-book-finished`) | A book in English finished. | 1 (gold) | `books-finished`: language english |
| 69 | Learning | A long book (`long-book-finished`) | A book of 400 pages or more finished. | 1 (silver) | `books-finished`: minPages 400 |
| 70 | Learning | 100 words from one series (`hundred-words-one-series`) | One hundred words met in the same series. | 100 (gold) | `words-from-one-source`: source series |
| 71 | Learning | 50 words from one book (`fifty-words-one-book`) | Fifty words met in the same book. | 50 (silver) | `words-from-one-source`: source book |
| 72 | Learning | A whole series (`whole-series-watched`) | Every episode of a series watched. | 1 (platinum) | `seasons-watched`: wholeSeries true |
| 73 | Social | Outings (`outings`) | Outings logged. | 5 / 20 / 50 / 100 / 250 | `outings` |
| 74 | Social | Group outings (`group-outings`) | Outings with three people or more. | 1 / 5 / 15 / 40 / 100 | `outings`: minPeople 3 |
| 75 | Social | People seen (`people-seen`) | Different people named on outings. | 3 / 8 / 15 / 25 / 40 | `people-seen` |
| 76 | Social | Outings in one week (`outings-in-one-week`) | The most outings in one week. | 2 / 3 / 4 / 5 / 7 | `outings-in-a-period`: period week |
| 77 | Social | Outings with the same person (`outings-with-one-person`) | The most outings shared with one person. | 3 / 10 / 25 / 50 / 100 | `outings-with-one-person` |
| 78 | Social | Weeks at the outings target (`outings-target-weeks`) | Weeks whose outings reached the weekly target. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target outings |
| 79 | Social | Outings target streak (`outings-target-weeks-in-a-row`) | Weeks in a row at the weekly outings target. | 2 / 4 / 8 / 16 / 26 | `weeks-at-target-in-a-row`: target outings |
| 80 | Social | 10 outings in a month (`ten-outings-in-a-month`) | Ten outings in one calendar month. | 10 (gold) | `outings-in-a-period`: period month |
| 81 | Social | A big outing (`big-outing`) | An outing with five people or more. | 1 (silver) | `outings`: minPeople 5 |
| 82 | Social | New Year's Eve out (`new-years-eve-outing`) | An outing on 31 December. | 1 (bronze) | `outings`: monthDay 12-31 |
| 83 | Drinks | Alcohol-free days (`alcohol-free-days`) | Logged days without alcohol. | 10 / 50 / 150 / 365 / 1,000 | `alcohol-free-days` |
| 84 | Drinks | Days without alcohol (`alcohol-free-streak`) | Logged days in a row without alcohol. | 7 / 14 / 30 / 100 / 365 | `alcohol-free-days-in-a-row` |
| 85 | Drinks | Dry weekend (`alcohol-free-weekend`) | Weekends whose Friday, Saturday and Sunday were all logged without alcohol. | 1 / 5 / 10 / 25 / 50 | `alcohol-free-periods`: period weekend |
| 86 | Drinks | Dry weeks (`alcohol-free-weeks`) | Weeks whose seven days were all logged without alcohol. | 1 / 3 / 8 / 20 / 40 | `alcohol-free-periods`: period week |
| 87 | Drinks | Days with 2 litres of water (`water-days`) | Days with at least 2 litres of water. | 5 / 25 / 75 / 200 / 400 | `water-days`: minLitres 2 |
| 88 | Drinks | Weeks within the drink limit (`drink-limit-weeks`) | Logged weeks at or under the weekly drink limit. | 2 / 8 / 20 / 40 / 80 | `weeks-at-target`: target drink-limit |
| 89 | Drinks | Drink limit streak (`drink-limit-weeks-in-a-row`) | Weeks in a row at or under the weekly drink limit. | 2 / 4 / 8 / 16 / 26 | `weeks-at-target-in-a-row`: target drink-limit |
| 90 | Drinks | Weeks at the alcohol-free days target (`alcohol-free-days-target-weeks`) | Weeks with at least the targeted number of alcohol-free days. | 1 / 4 / 12 / 26 / 52 | `weeks-at-target`: target alcohol-free-days |
| 91 | Drinks | Dry Friday the 13th (`dry-friday-13`) | A logged Friday the 13th without alcohol. | 1 (gold) | `alcohol-free-days`: weekday friday, dayOfMonth 13 |
| 92 | Drinks | Dry New Year's Eve (`dry-new-years-eve`) | A logged 31 December without alcohol. | 1 (gold) | `alcohol-free-days`: monthDay 12-31 |
| 93 | Drinks | Dry January (`dry-january`) | A January whose days were all logged without alcohol. | 1 (platinum) | `alcohol-free-periods`: period month, month 1 |
| 94 | Drinks | Dry February (`dry-february`) | A February whose days were all logged without alcohol. | 1 (platinum) | `alcohol-free-periods`: period month, month 2 |
| 95 | Drinks | Dry birthday week (`dry-birthday-week`) | The week of your birthday, all logged without alcohol. Give the date as "around": "MM-DD". | 1 (gold) | `alcohol-free-periods`: period week, around null |
| 96 | Drinks | Dry National Day (`dry-national-day`) | A logged 21 July without alcohol. | 1 (silver) | `alcohol-free-days`: holiday national-day |
| 97 | Logging | Days logged (`days-logged`) | Days with something logged. | 30 / 100 / 250 / 500 / 1,000 | `days-logged` |
| 98 | Logging | Logging streak (`days-logged-in-a-row`) | Days in a row with something logged. | 7 / 30 / 100 / 200 / 365 | `days-logged-in-a-row` |
| 99 | Logging | Days with a memo (`memo-days`) | Days with a memo written. | 5 / 25 / 75 / 200 / 500 | `days-logged`: with memo |
| 100 | Logging | Days with mood and energy (`mood-days`) | Days with both mood and energy entered. | 10 / 50 / 150 / 365 / 1,000 | `days-logged`: with mood |
| 101 | Logging | Best evolution score (`best-evolution-score`) | The highest evolution score of a complete day. | 400 / 500 / 600 / 700 / 800 | `best-evolution-score` |
| 102 | Logging | Evolution score of 900 (`score-900`) | A complete day with an evolution score of 900 or more. | 900 (platinum) | `best-evolution-score` |

## Deviations

1. **The six entries of `docs/achievements/catalog.json`.** The file is untouched. All six are carried under their id and title. What could not be carried:
   - `alcohol-free-weekend` had seven thresholds (1, 2, 5, 10, 25, 50, 100); it has five (1, 5, 10, 25, 50).
   - `alcohol-free-streak` had six (7, 14, 30, 60, 100, 365); it has five (7, 14, 30, 100, 365).
   - `holiday-run` had three (1, 5, 10); it has five (1, 3, 6, 10, 20). Ten more entries cover one holiday each, as you asked.
   - The condition language (`kind`, `period`, `on`, `condition`) is not carried: a family and its parameters say the same.
   - The categories `alcohol` and `body` become `drinks` and `weight`, the two names of the spec.
2. **An achievement with one tier** is written with one number in `tiers` and an optional `tier`, gold when absent.
3. **"First workout of the year"** is a gym session between 1 and 7 January. A literal first workout of a year would unlock for anyone who trains once.
4. **"Alcohol-free birthday week"** is in the file with `"around": null` and stays locked until you write a date as `"MM-DD"`. The week is the Monday-to-Sunday week that holds the date.
5. **Alcohol-free weeks and months** need every day logged without alcohol, as the weekend rule you approved.
6. **Weeks at a target** count ended weeks only and are dated on their Sunday. Goals have no history, so a past week is judged with the goals in force when the engine reaches it; the same holds for the daily score and the traits.
7. **"Kilograms lost"** is measured from the first weigh-in. The weight trait measures from the further of the plan start weight and the first weigh-in. With the demo data both are 111.5 kg.
8. **"Words learned"** counts words, on the day of their first sighting. The weekly vocabulary target counts new meanings, as the score does.
9. **"Best evolution score"** reads frozen days only, so it follows two days behind.
10. **The trait table** stores the kind of reading (measured, no data, no target) where the plan said a no-data flag: "No target" had to be kept apart.
11. **The engine reads the whole history at each run.** It is simple and fast enough today; it will grow with the Garmin history. See Proposals 1.
12. **Differences from `in-context.png`:**
    - the scene of direction C stands behind the character, as the spec asks; the mock showed the tree alone;
    - a line "Pending: +84 XP today, +83 XP yesterday" sits under the bar;
    - "All achievements" is not shown, as planned;
    - the group "Milestones" sits between "Calendars" and "Others"; the mock has no "Calendars";
    - the badge of a category carries the pictogram of its highest badge;
    - "Level N" uses a new text token of 64 px.
13. **One existing insight expectation changed** with the streak margin: 14 nights at 60 against an average of 62 were "14 nights below your average in a row" and are now "In line with your 15-night average (62)".
14. **`DemoDataSeeding` takes one more argument**, the milestones repository, so that seeding empties the four tables. Its seven call sites were updated.
15. **The health spec replaces the engine** by one that does nothing, because that spec points at an unreachable database on purpose.

## Open questions

1. **Bands on the primates.** The exploration left it open; the port keeps the bands on every stage, as Part D says.
2. **Titles of badges.** A badge of an achievement with five tiers reads "Distance run, 100 km" (name, then threshold). Tell me if you prefer the form of the mock ("10 kg lost").
3. **The default `artwork/` folder does not exist.** A missing folder is not an error. Tell me if you want an empty one in the repository.

## Proposals for later specs

1. Lean reads for the engine (no Garmin payloads) or an engine that only reads what changed.
2. A history of goals, so that a past week is judged with the goals of its time.
3. The birthday as a setting instead of a line in the catalogue.
4. A step count that keeps Activity at "normal" without a run, as the exploration suggested.
5. A pass by hand on the heads, the hands and the pictograms; a dark value for every sprite colour.
6. A check in a real browser of the walk on hover and of reduced motion, with a short recording.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0027-milestones-engine.md`, `docs/decisions/ADR-0028-…md`, `docs/design/character-assets.md`, `docs/architecture.md` (section "Milestones", the streak margin), `docs/ideas.md`, this report and its six screenshots |
| Configuration | `config/achievements.json`, `.env.example` (`ACHIEVEMENTS_CATALOG_PATH`, `ARTWORK_PATH`) |
| Contracts | `packages/contracts/src/milestones/milestones.ts` and its spec, `src/index.ts` |
| API, database | `prisma/migrations/20261116210000_milestones/migration.sql`, `prisma/schema.prisma` |
| API, domain | `domain/milestones/**` (experience, levels, level-ups, life-history, milestone-records, character, `traits/*`, `achievements/*`, `achievements/families/*`), `domain/score/whole-score.ts`, `domain/garmin/local-date-time.ts`, `domain/insights/streak-rule.ts` |
| API, application | `application/milestones/*`, `application/demo/demo-data-seeding.ts` |
| API, infrastructure | `infrastructure/database/prisma-milestones-repository.ts`, `infrastructure/milestones/*` |
| API, interface | `interface/milestones/*`, `interface/configuration/milestones-configuration.ts`, `configuration.module.ts`, `repository.module.ts`, `score/score-repositories.provider.ts`, `score/score.module.ts`, `score/score-response.ts`, `garmin/garmin.module.ts`, `app.module.ts`, `demo/demo-data-database.ts` |
| API, tests | `test/achievement-history.ts`, `test/demo-stores.ts`, `test/fake-milestones-repository.ts`, `test/start-test-api.ts`, `test/integration/test-database.ts`, and the specs beside each module |
| Web, style | `style/tokens/scale.ts`, `style/tokens/theme.ts`, `style/themes/light.ts`, `style/format/milestones.ts`, `style/index.ts` |
| Web, ui | `ui/pixel/*`, `ui/PixelCharacter/*`, `ui/PixelBadge/*`, `ui/index.ts` |
| Web, data | `data/endpoints/milestones-endpoints.ts`, `data/queries/milestones-queries.ts`, `query-keys.ts`, the six places that reload the score, `data/index.ts` |
| Web, features and app | `features/milestones/*`, `features/style-guide/PixelCharacterSection.tsx`, `PixelBadgeSection.tsx`, `StyleGuidePage.tsx`, `app/paths.ts`, `app/routes.tsx`, `app/AppSidebar.tsx` |
| Web, tests and scripts | `test/character-fixtures.ts`, `test/fake-api.ts`, `test/fake-canvas.ts`, `test/setup.ts`, `scripts/pixel-reference/*`, `package.json` (one script, no dependency) |

No dependency was added.
