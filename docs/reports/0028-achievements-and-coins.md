# Report 0028 — Achievements page, coins, missions, chest animation, Shop placeholder

## Status

Complete. The seven acceptance criteria are met. Seven things to read first:

- **Apply the migration before you start your API.** `20261117183000_coins_and_missions` exists as a file and is applied to `lifeos_test` only. Run `npm run db:migrate`, then `npm run dev:api`. The migration writes the day the missions start: the log day at the moment you run it.
- **The first start on `lifeos` grants the coins of your history.** Every tier already stored gets its coins, dated on its unlock date and flagged as history. The first page you open then shows one chest with one card, "From your history: N badges, M coins", once. Nothing but the four new tables is written.
- **The task was resumed on Wednesday 18 November.** Phases 1 to 5 were done on Tuesday 17 November and the progress file was complete, so nothing had to be reconstructed. The spec already held the plan approval and its six answers, so I appended nothing to it. This session did Phase 6: the checks, the live run, the screenshots and this report.
- **Your processes.** Your `dev:api` was stopped on 17 November on your instruction ("Stop it for me"). At the start of this session nothing listened on port 4000 or on port 5173, and nothing does now: I started and stopped nothing of yours. Your web server was not running, so I left it that way.
- **Docker Desktop was not running**, so Postgres was down. I started Docker Desktop and ran `npm run db:up`. Both are still running.
- **`lifeos` was not touched.** Its row counts, read in a read-only session at 17:22, are identical to those saved on 17 November at 18:33 before the migration existed, and its last migration is still `20261116210000_milestones`. My own API (4100) and web server (5174) are stopped. `lifeos_test` was seeded again at the end.
- **Not watched live:** a drawn file replacing the chest or the coin, the chest after a Garmin sync, after a save in the entry panel, in the workout panel and at the end of the guided mode, and the day of grace across 05:00. They are covered by tests. Live, I watched the chest on page load, on navigation and after a save in the Learning page.

`docs/reports/0028-progress.md` was updated after Phases 1, 3, 4 and 5; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Wednesday 18 November 2026 between 17:23 and 17:25, with nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 18 files / 263 tests, api 174 / 2454, web 109 / 2267 |
| `npm run test:integration` | 16 files / 215 tests |

| Moment | contracts | api | web | integration |
| --- | --- | --- | --- | --- |
| Start of the task (Report 0027) | 18 / 255 | 166 / 2315 | 101 / 2165 | 15 / 206 |
| After Phase 1 | 18 / 263 | not run | not run | not run |
| After Phases 2 and 3 | 18 / 263 | 173 / 2454 | not run | 16 / 215 |
| After Phase 4 | 18 / 263 | not run | three files only, 104 tests | not run |
| After Phase 5 | 18 / 263 | 173 / 2454 | 109 / 2266 | not run |
| Start of this session | 18 / 263 | 174 / 2454 | 109 / 2267 | 16 / 215 |
| End | 18 / 263 | 174 / 2454 | 109 / 2267 | 16 / 215 |

The api and web suites did not compile between Phase 1 and Phase 5, as planned, because the contracts changed first. The progress file gave 173 api files and 2,266 web tests after Phase 5; the suites hold 174 and 2,267. I added no test in this session, so both differences come from edits made after those counts were written (the progress file says the tier title was added after the api count).

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | The migration exists as a file and applies cleanly to `lifeos_test`; `lifeos` not modified | Met. Applied to `lifeos_test` with `prisma migrate deploy` on 17 November at 18:34; `lifeos` still ends at `20261116210000_milestones` with unchanged row counts. |
| 2 | Domain tests for the ledger and balance, tier coins and their backfill, catalogue validation, the draw and its variety, each family, completion, bonus, expiry, start date | Met. Six spec files under `domain/milestones/coins`, `domain/milestones/missions` and `reward-records`, 111 tests. |
| 3 | An edited amount or coins changes the next draw after a restart; a malformed file fails at start-up naming the entry | Met, in tests and live (below). |
| 4 | The chest plays for a tier and for a mission, queues, plays each once, shows the history once, respects reduced motion | Met, in tests and live (below). |
| 5 | Achievements page with tiers, dates, progress, filters and sorts; balance and missions on Character; balance and history on Shop | Met. |
| 6 | Build, lint, format:check, test, test:integration | Met. |
| 7 | Nine screenshots | Met, in `docs/reports/0028-achievements-and-coins/`. |

### First run on `lifeos_test` with the demo data

First start of my API on port 4100 after `npm run db:seed -- lifeos_test`. Its log line: "Milestones: 393 day(s) frozen, 336 trait state(s) stored, 143 tier(s) unlocked, 15 level-up(s), 6 mission(s) drawn, 4085 coin(s) earned".

| Item | Value |
| --- | --- |
| Coins from the history | 4,070, for 143 tiers, each dated on its unlock date |
| Coins from a mission in the same run | 15: "2 episodes in English", already true in the demo data of the day |
| Balance | 4,085 |
| Missions start | 18 November 2026, the seed day |

| Period | Mission | Progress at the first run | Coins |
| --- | --- | --- | --- |
| Wednesday 18 November | 8,000 steps | 7,773 of 8,000 steps | 10 |
| | 2 episodes in English | Done | 15 |
| | 40 dumbbell curls | 0 of 40 dumbbell curls | 10 |
| | All of today | | 25 |
| Week of 16 November | 5 episodes in English (the weekly target) | 2 of 5 episodes in English | 40 |
| | 200 crunches | 0 of 200 crunches | 40 |
| | 5 nights of 7 hours | 1 of 5 nights of 7 hours | 40 |
| | All of this week | | 100 |

The example of the spec, "From your history: 139 badges, 16,200 coins", used the XP figure of Report 0027. With the tier coins of Part A the demo data gives 143 badges and 4,070 coins.

### The chest, live

Headless Microsoft Edge 157 against my own instances, in this order.

| Step | What I did | What happened |
| --- | --- | --- |
| 1 | Opened Today after the seed | The chest opened on "From your history: 143 badges, 4,070 coins", "1 of 2", counting from 0 to 4,070. The second card followed by itself: "Daily mission complete, 2 episodes in English, +15 coins, Balance 4,085", "2 of 2", with "Done". |
| 2 | Pressed "Done", reloaded | The chest closed. No chest after the reload; `GET /api/milestones/gains` answered no history and no gain. |
| 3 | Logged a workout through the API: 20 push-ups in one set, a 60-second plank, 20 curls a side | The run unlocked two silver tiers and completed "40 dumbbell curls": three gains, 60 coins. |
| 4 | Opened Character and closed the browser on the first card | "Silver badge unlocked, Longest plank, 60 seconds, +25 coins", "1 of 3", the badge in its silver frame. Only that card was marked as shown; the two others were still to reveal. |
| 5 | Opened Character under reduced motion | The card was there at once with the chest open and the full amount, "1 of 2", with "Skip" and "Next". "Next" showed the mission with "Done". No chest after the reload. |
| 6 | Recorded two episodes through the API, then clicked "Mark S3 E15 watched" on the Learning page | The chest appeared 123 ms after the click, over the Learning page, with no navigation: "Weekly mission complete, 5 episodes in English, +40 coins". This is answer 2. |
| 7 | Restarted with an edited catalogue (below), opened Character at 390 px | "7,000 steps, +12 coins", then "Bonus, All daily missions, +25 coins, Balance 4,222". |

Timing without reduced motion: the card is revealed between 650 and 780 ms after the chest appears, and the next card is revealed 2.87 to 2.92 s after the first chest appeared. A gain takes 2,190 ms: 250 closed, four frames of 110, 700 of counting, 800 of hold.

### The catalogue, live

- **Malformed file.** With a copy in which `steps-8000` had 0 coins, the API refused to start with: `missions catalogue, entry 8 "steps-8000": coins must be a whole number above 0`. With a copy in which `curls-40` had no family: `missions catalogue, entry 5 "curls-40": family must be one of repetitions, hold-seconds, gym-sessions, steps, runs, running-distance, episodes, pages-read, new-words, outings, alcohol-free-days, water-litres, water-days, days-logged, nights`. Both through `MISSIONS_CATALOG_PATH`; nothing listened on 4100 afterwards.
- **Edited file.** A stored draw keeps the amount and the coins it had when it was drawn, so I removed the stored draw of the day from `lifeos_test` to stand for the next draw, and restarted with a copy in which `steps-8000` asked for 7,000 steps and gave 12 coins. The log said "Milestones: 3 mission(s) drawn, 37 coin(s) earned". The same three missions were drawn, "7,000 steps" was complete at 7,773 steps for 12 coins, and the three missions being done gave the bonus of 25. No code changed.

### The pages, live

- **Achievements.** "145 of 350 badges unlocked", "4,120 coins from achievements", 102 rows. "Gym" gives `?category=gym` and 12 rows; with "In progress" 10 rows, "Locked" 1 row ("First workout of the year"), "Unlocked" 11 rows. `?sort=category` starts with "Distance run"; `?sort=closest` starts with "Sleep score of 90, 88 of 90 points", then "Runs, 143 of 150 runs". A row opens the panel at `?achievement=learning-days-in-a-row` with the five tiers at 4×, their titles, dates and coins, and the focus on "Close". At 390 px the list is one column and the panel takes the whole screen (390 × 844).
- **Character.** The balance sits beside the level, the Missions band under the traits. The page is 1,344 px high at 1920 × 1080, the slight scroll you accepted. "All achievements" leads to `/milestones/achievements`.
- **Shop.** The balance, the "Coming soon" block and the coin history, the newest first (148 entries at that moment).

### Screenshots

In `docs/reports/0028-achievements-and-coins/`, taken in headless Microsoft Edge 157 at a device scale of 1, with the seeded demo data and the gains described above.

| File | Content |
| --- | --- |
| `achievements-1920.png` | The Achievements page, 1920 × 1080: header, filters, sort, the first eight rows sorted by recent |
| `achievement-detail-1920.png` | The panel of "Learning streak": four tiers unlocked with their dates and coins, diamond locked |
| `achievements-390.png` | The page at 390 × 844 |
| `character-missions-1920.png` | The whole Character page (1920 × 1344): the balance, the Missions band with two of three daily missions done |
| `chest-frames.png` | The style-guide section: the five frames at 4×, the coin at 1×, 2× and 4× |
| `chest-badge-1920.png` | The chest over Character: "Silver badge unlocked, Longest plank, 60 seconds, +25 coins", 1 of 3 |
| `chest-mission-1920.png` | The chest over Today: "Daily mission complete, 2 episodes in English, +15 coins", 2 of 2 |
| `history-summary-1920.png` | The chest over Today: "From your history: 143 badges, 4,070 coins", 1 of 2 |
| `shop-1920.png` | The Shop page, 1920 × 1080 |

### What was built

| Part | Content |
| --- | --- |
| A, coins | A ledger of entries that are only ever added; the balance is their sum. Three source kinds: `achievement-tier` (`achievementId:tier`), `mission` (`periodKey:missionId`) and `mission-bonus` (`periodKey`); a source kind and id are unique together, which is what "once" means. Tier coins 10, 25, 50, 100, 250, dated on the unlock date and granted in the engine run that unlocks the tier; everything granted by the first run is flagged as history. |
| B, missions | `config/missions.json` (`MISSIONS_CATALOG_PATH`), 41 missions in 15 families, validated at start-up. Three daily and three weekly missions drawn by an FNV-1a hash of the period and the mission, stored at the first run that sees the period and computed on read until then. Completion from the data in every engine run; the bonus when the three of a period are done; one day of grace; no backfill. |
| C, chest | `GET /api/milestones/gains`, `POST /api/milestones/gains/shown`; an overlay mounted in the application layout; a queue of cards with "Skip", and "Next" and "Done" under reduced motion; the history as one card; the chest (32 × 32, five frames) and the coin (16 × 16) drawn by the generator in ink and the illustration greys, replaceable through the artwork folder `chest/`. |
| D, Achievements | `/milestones/achievements`: the count, the coins from achievements, the category and status filters and the sort kept in the address, one row per achievement, the detail in a side panel. |
| E, Shop | `/milestones/shop`: the balance, "Coming soon", the coin history from `GET /api/milestones/coins`. |
| F, ADR | `docs/decisions/ADR-0029-coins-missions-and-the-chest.md`, the text of the spec with the headings of ADR-0019. |
| G | `artwork/README.md`; four lines under "Later" in `docs/ideas.md`. |

The draw rule: the missions of a period are ordered by the FNV-1a hash of `periodKey:missionId`. The first pass leaves out the missions and the categories of the previous draw and takes one mission per category; the second allows the categories of the previous draw; the third allows a second mission of a category, never the same family twice. A mission of the previous draw is never taken. Only categories in use over the thirty days before the period take part: running needs a Garmin summary or a run, sleep a night, the others data or a goal that is set, logging always. The mission at the running goal is left out while no running goal is set (Deviation 7).

The day of grace (answer 3): a day stays evaluable on log days D and D + 1, so until 05:00 on D + 2, and a week through the Monday after it, so until 05:00 on Tuesday. A completion is dated on the log day of the run that sees it.

### The first mission catalogue

The bonus is 25 coins for the three daily missions and 100 for the three weekly ones. `{n}` is the amount; a goal amount is read when the mission is drawn.

| # | Period | Category | Name (id) | Family and parameters | Amount | Coins |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | day | gym | {n} push-ups (`push-ups-30`) | `repetitions` (push-up + elevated push-up) | 30 | 10 |
| 2 | day | gym | {n} push-ups (`push-ups-50`) | `repetitions` (push-up + elevated push-up) | 50 | 15 |
| 3 | day | gym | {n} crunches (`crunches-40`) | `repetitions` (crunch) | 40 | 10 |
| 4 | day | gym | {n} squats (`squats-40`) | `repetitions` (bodyweight squat) | 40 | 10 |
| 5 | day | gym | {n} dumbbell curls (`curls-40`) | `repetitions` (dumbbell biceps curl) | 40 | 10 |
| 6 | day | gym | {n} seconds of plank (`plank-90`) | `hold-seconds` (plank) | 90 | 10 |
| 7 | day | gym | A gym session (`gym-session`) | `gym-sessions` | 1 | 10 |
| 8 | day | running | {n} steps (`steps-8000`) | `steps` | 8,000 | 10 |
| 9 | day | running | {n} steps (`steps-10000`) | `steps` | 10,000 | 15 |
| 10 | day | running | A run (`run`) | `runs` | 1 | 15 |
| 11 | day | running | {n} km run (`run-5-km`) | `running-distance` | 5 | 15 |
| 12 | day | learning | An episode in English (`episode-in-english`) | `episodes` | 1 | 10 |
| 13 | day | learning | {n} episodes in English (`episodes-in-english-2`) | `episodes` | 2 | 15 |
| 14 | day | learning | {n} pages read (`pages-20`) | `pages-read` | 20 | 10 |
| 15 | day | learning | {n} pages read (`pages-40`) | `pages-read` | 40 | 15 |
| 16 | day | learning | {n} new words (`new-words-5`) | `new-words` | 5 | 10 |
| 17 | day | social | An outing (`outing`) | `outings` | 1 | 10 |
| 18 | day | drinks | A day without alcohol (`day-without-alcohol`) | `alcohol-free-days` | 1 | 10 |
| 19 | day | drinks | {n} litres of water (`water-2-litres`) | `water-litres` | 2 | 10 |
| 20 | day | weight | Weight logged (`weight-logged`) | `days-logged` (weight) | 1 | 10 |
| 21 | day | logging | Mood and energy logged (`mood-and-energy-logged`) | `days-logged` (mood) | 1 | 10 |
| 22 | day | logging | A full day logged (`full-day-logged`) | `days-logged` (full) | 1 | 10 |
| 23 | week | gym | {n} gym sessions (`gym-sessions-at-target`) | `gym-sessions` | the weekly gym target | 40 |
| 24 | week | gym | {n} push-ups (`push-ups-150`) | `repetitions` (push-up + elevated push-up) | 150 | 40 |
| 25 | week | gym | {n} squats (`squats-150`) | `repetitions` (bodyweight squat) | 150 | 40 |
| 26 | week | gym | {n} crunches (`crunches-200`) | `repetitions` (crunch) | 200 | 40 |
| 27 | week | gym | {n} seconds of plank (`plank-300`) | `hold-seconds` (plank) | 300 | 40 |
| 28 | week | running | {n} km run (`kilometres-at-goal`) | `running-distance` | the weekly running goal | 40 |
| 29 | week | running | {n} runs (`runs-3`) | `runs` | 3 | 50 |
| 30 | week | running | {n} steps (`steps-60000`) | `steps` | 60,000 | 40 |
| 31 | week | learning | {n} episodes in English (`episodes-at-target`) | `episodes` | the weekly episodes target | 40 |
| 32 | week | learning | {n} pages read (`pages-at-target`) | `pages-read` | the weekly pages target | 40 |
| 33 | week | learning | {n} new words (`new-words-20`) | `new-words` | 20 | 40 |
| 34 | week | social | {n} outings (`outings-at-target`) | `outings` | the weekly outings target | 40 |
| 35 | week | drinks | {n} days without alcohol (`alcohol-free-days-at-target`) | `alcohol-free-days` | the alcohol-free days target | 40 |
| 36 | week | drinks | {n} days with 2 litres of water (`water-days-5`) | `water-days` (2 litres) | 5 | 40 |
| 37 | week | weight | Weight logged on {n} days (`weight-logged-5-days`) | `days-logged` (weight) | 5 | 40 |
| 38 | week | logging | Mood and energy logged on {n} days (`mood-and-energy-6-days`) | `days-logged` (mood) | 6 | 40 |
| 39 | week | logging | {n} full days logged (`full-days-5`) | `days-logged` (full) | 5 | 40 |
| 40 | week | sleep | {n} nights of 7 hours (`nights-7-hours-5`) | `nights` (7 hours) | 5 | 40 |
| 41 | week | sleep | {n} nights with a sleep score of 80 (`nights-score-80-3`) | `nights` (score 80) | 3 | 50 |

22 daily and 19 weekly missions. By category, daily and weekly: gym 7 and 5, running 4 and 3, learning 5 and 3, social 1 and 1, drinks 2 and 2, weight 1 and 1, logging 2 and 2, sleep 0 and 2. A full day is weight, mood, energy and at least one drink entry, water included (answer 5).

## Deviations

1. **Push-ups and elevated push-ups count together** (answer 4). In `config/achievements.json` the entries `push-ups-total` and `push-ups-in-one-set` take `"exercises": ["pushUp", "elevatedPushUp"]`. The gym families accept a list of exercises beside a single one, and the parameters gained a kind for a list of choices; the rule of the family is otherwise unchanged. The description of "Push-ups in one set" now reads "The most push-ups or elevated push-ups in one set."
2. **Fifteen families, not fourteen.** The plan said fourteen by a miscount; the list was the same: repetitions, hold-seconds, gym-sessions, steps, runs, running-distance, episodes, pages-read, new-words, outings, alcohol-free-days, water-litres, water-days, days-logged, nights.
3. **Each tier of the achievements answer carries its badge title** ("Learning streak, 30 days in a row"). The plan did not list it; the detail panel needs it.
4. **Harder missions give more than "about 10 and 40".** Six daily missions give 15 coins (50 push-ups, 10,000 steps, a run, 5 km, 2 episodes, 40 pages) and two weekly ones give 50 (3 runs, 3 nights with a sleep score of 80).
5. **Steps are in the category "Running"**, since the eight categories of ADR-0028 have no "Activity".
6. **Sleep has weekly missions only.** The catalogue holds no daily sleep mission, so sleep never appears among the three of a day.
7. **Goal amounts.** A weekly mission at a target uses the goal when it is set and otherwise the default of the score (3 sessions, 5 episodes, 100 pages, 2 outings, 5 alcohol-free days). The running goal has no default: without it "kilometres at goal" is not drawn.
8. **The first week** counts data from the start day on, and goals have no history, so a period is judged with the goals in force when the run sees it.
9. **The last card of a queue stays until "Done" or Escape**, with or without reduced motion. The cards before it advance by themselves after 2.2 s. A single gain is therefore one card that waits for "Done".
10. **A card is marked as shown when it appears**, and "Skip" marks every card left. Closing the browser in the middle of a queue leaves the cards not yet seen for the next page.
11. **"Unlocked" and "In progress" overlap.** "Unlocked" is at least one tier; "In progress" is a tier left to reach and a value above 0; "Locked" is no tier. An achievement with silver reached and gold ahead is in both.
12. **The tier column of an Achievements row** grows with the page: at 1920 px each tier and its date hold on one line ("Platinum · 13 Nov 2026"); between 1600 and about 1900 px the date wraps under the tier name, and under 1600 px the tiers sit on their own line. I changed this in this session, in one line of `achievements.module.css`, after seeing every year alone on a second line at 1920 px.
13. **`DemoDataSeeding` takes one more argument**, the rewards repository, so that seeding empties the four tables and starts the missions on the seed day. Its eight call sites were updated.
14. **The architecture document** gained the section "Coins, missions and the chest" and the three routes of coins and gains in the Milestones table; `docs/design/character-assets.md` gained the folder `chest/`.

## Open questions

1. **The last card.** Tell me if you prefer that it closes by itself after its 2.2 s, like the others.
2. **Coins of the harder missions** (Deviation 4). Tell me if you want every daily mission at 10 and every weekly one at 40; it is a change in `config/missions.json` only.
3. **The Shop history** lists every entry on one page: 148 entries make it 7,079 px high with the demo data. Your own history starts with about 60 tiers.

## Proposals for later specs

1. The coin history by month, or in pages.
2. A category "Activity" for the steps, in the missions and in the achievements.
3. A tier cell on two lines by design (the tier, then its date) between 1600 and 1900 px.
4. A check in a real browser of a drawn chest and coin, and a short recording of the chest opening.
5. A history of goals, so that a past week is judged with the goals of its time (already Proposal 2 of Report 0027).
6. A mission catalogue that can be reloaded without a restart.

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0028-achievements-and-coins.md`, `docs/decisions/ADR-0029-coins-missions-and-the-chest.md`, `docs/architecture.md`, `docs/design/character-assets.md`, `docs/ideas.md`, `artwork/README.md`, this report and its nine screenshots |
| Configuration | `config/missions.json`, `config/achievements.json` (two entries), `.env.example` (`MISSIONS_CATALOG_PATH`) |
| Contracts | `packages/contracts/src/milestones/milestones.ts` and its spec, `src/index.ts` |
| API, database | `prisma/migrations/20261117183000_coins_and_missions/migration.sql`, `prisma/schema.prisma` |
| API, domain | `domain/milestones/coins/*` (coin-ledger, tier-coins, gains), `domain/milestones/missions/*` (mission, mission-period, mission-families, mission-catalogue, mission-eligibility, mission-draw, mission-progress), `domain/milestones/reward-records.ts`, `character.ts`, `achievements/parameters.ts`, `achievements/families/gym.ts` |
| API, application | `application/milestones/rewards-repository.ts`, `mission-catalogue.ts`, `milestones-runner.ts`, `run-milestones.ts`, `get-milestones.ts`, `get-rewards.ts`, `mark-gains-shown.ts`, `application/demo/demo-data-seeding.ts` |
| API, infrastructure | `infrastructure/database/prisma-rewards-repository.ts`, `infrastructure/milestones/json-file.ts`, `mission-catalogue-file.ts`, `catalogue-file.ts`, `folder-artwork-store.ts` |
| API, interface | `interface/configuration/milestones-configuration.ts`, `repository/repository.module.ts`, `milestones/milestones.module.ts`, `milestones.controller.ts`, `milestones-response.ts`, `milestones-triggers.ts`, `validation/contract-pipes.ts`, `demo/demo-data-database.ts` |
| API, tests | `test/life-history.ts`, `test/fake-rewards-repository.ts`, `test/start-test-api.ts`, `test/demo-stores.ts`, `test/integration/test-database.ts`, and the specs beside each module |
| Web, style | `style/tokens/scale.ts` (`chestMilliseconds`, the sizes `rewardCard` and `achievementTiers`), `style/format/milestones.ts`, `style/index.ts`, `style/tokens.test.ts` |
| Web, ui | `ui/pixel/chest.ts`, `ui/pixel/artwork.ts`, `ui/pixel/plan.ts`, `ui/PixelChest/*`, `ui/PixelCoin/*`, `ui/index.ts` |
| Web, data | `data/endpoints/milestones-endpoints.ts`, `data/queries/query-keys.ts`, `data/queries/milestones-queries.ts`, `data/index.ts` |
| Web, features | `features/rewards/*` (chest-timeline, reward-cards, use-chest-moment, RewardChest, RewardsProvider, the stylesheet), `features/milestones/achievements-view.ts`, `AchievementsPage.tsx`, `AchievementPanel.tsx`, `achievements.module.css`, `shop-view.ts`, `ShopPage.tsx`, `shop.module.css`, `character-view.ts`, `CharacterPage.tsx`, `milestones.module.css`, `features/style-guide/PixelChestSection.tsx`, `StyleGuidePage.tsx` |
| Web, app | `app/paths.ts`, `app/MilestonesRoutes.tsx`, `app/routes.tsx`, `app/AppSidebar.tsx`, `app/AppLayout.tsx` |
| Web, tests | `test/reward-fixtures.ts`, `test/character-fixtures.ts`, `test/fake-api.ts`, and the tests beside each module |

The only source file changed in this session is `apps/web/src/features/milestones/achievements.module.css` (Deviation 12). No dependency was added.
