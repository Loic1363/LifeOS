Task 0028 — Achievements page, coins, missions, chest animation, Shop placeholder

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (data model and migration, coin ledger, mission catalogue and rotation, mission evaluation, chest animation and its queue, Achievements page, Shop page, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
- Report 0027 (milestones engine) is accepted. Its answers: keep the bands on every stage; keep badge titles as "Name, threshold"; create an empty artwork/ folder holding only a short README that points to docs/design/character-assets.md (Part G).
- The project lead wants a reward loop: a virtual currency, "coins", earned by unlocking achievement tiers and by completing missions (for example "30 push-ups today", "3 gym sessions this week"), with a chest that opens on screen when something is earned. Spending comes later through a shop, which is only a placeholder in this task. No stats, ranks or RPG attributes.
- He also wants, first, a page listing every achievement and badge with its unlock dates; the Character page only shows the latest ones.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/character-assets.md, docs/design/explorations/04-character-pixel/ (README, in-context.png, badges-b.png), docs/decisions/ADR-0016, ADR-0023, ADR-0025, ADR-0028, docs/reports/0027-milestones-engine.md and its screenshots, config/achievements.json, docs/ideas.md, and the milestones, score, goals, gym, learning, drinks, outings and Garmin code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Coins (ADR-0029)
1. A coin ledger: every gain is one stored entry (date, amount, source kind, source id, label). The balance is the sum. Entries are never edited or deleted. A later spend is a negative entry; no spending exists in this task.
2. Achievement tiers give coins once: bronze 10, silver 25, gold 50, platinum 100, diamond 250; a single-tier achievement gives the coins of its tier.
3. Backfill: tiers already unlocked by the engine (including those unlocked during the 0027 backfill) get their coins with the tier's unlock date, once.
4. The balance appears on the Character page beside the level, and on the Shop page.

Part B — Missions
1. A mission catalogue file, readable and editable by the project lead, validated at start-up like config/achievements.json (propose config/missions.json). Each mission: id, period (day or week), category, name ("{n} push-ups"), the rule family it uses, its amount (fixed or derived from a goal), and its coins.
2. Write a first catalogue of about 40 missions over all categories, computable from existing data: push-ups, crunches, squats, curls, plank seconds, a gym session, steps, a run, kilometres, an episode in English, pages read, new words, an outing, a day without alcohol, 2 litres of water, logging weight, logging mood and energy, a full day logged; weekly versions with larger amounts and goal-derived ones (gym sessions at the weekly target, kilometres at the running goal, alcohol-free days at the target). Amounts must be reachable. Coins: about 10 for a daily mission, 40 for a weekly one, plus a bonus when all missions of a period are done (25 daily, 100 weekly). Report the catalogue as a table.
3. Rotation: each log day gets 3 daily missions and each ISO week 3 weekly missions, drawn deterministically from the catalogue (the same draw every time for a given period), varied across categories, never twice the same mission in a row, and only from categories with data or goals in use. Propose the draw rule.
4. Evaluation: missions complete themselves from the data, after every change (the 0027 interceptor and the Garmin sync observer), never by a manual tick. A completed mission stays completed. A period closes at the end of its log day or week (05:00 rule); an unfinished mission simply expires, with no penalty.
5. No backfill of missions: they start on the day the migration is applied.
6. The Character page shows today's and this week's missions with their progress ("18 of 30 push-ups") and coins.

Part C — Chest animation
1. When coins are earned (a tier unlocked or a mission completed), the next time a page of the application is shown a chest appears over it, opens, and shows what was earned: the badge (with its tier frame) or the mission, then the coins counting up into the balance. Several gains queue and play one after another; a "Skip" ends the queue and keeps everything.
2. Each gain is shown once (store when it was shown). Gains from the backfill are not played one by one: one summary card shows "From your history: 139 badges, 16,200 coins" once.
3. The chest is a pixel sprite in the language of exploration 04 (closed, opening frames, open), drawn by the generator and replaceable through the artwork contract. Duration under 2.5 s per gain; under reduced motion the card appears without animation.
4. No loot, no item and no random reward in this task: the chest only reveals the coins and the badge.

Part D — Achievements page
1. Under "Milestones", after "Character": "Achievements" at /milestones/achievements.
2. Header: badges unlocked out of the total ("139 of 350"), coins earned from achievements, filters (category; all, unlocked, in progress, locked) and a sort (recent, category, closest to next tier).
3. Each achievement as a row: its badge at the highest tier reached (or locked), name, description, the five tiers with their unlock dates ("Silver · 12 Oct 2026"), and the progress to the next tier ("38 of 50 km"). Single-tier achievements show their one tier and date.
4. A detail panel for one achievement with every tier at 4×, its dates and the coins of each tier.
5. The "All achievements" link of the Character page leads here.
6. Mobile at 390 px: a list, the detail full screen.

Part E — Shop placeholder
1. "Shop" under "Milestones", at /milestones/shop: the balance, the coin history (date, label, amount), and a calm "Coming soon" block. Nothing can be bought.

Part F — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0029 ---
ADR-0029 — Coins, missions and the chest

Status
Accepted.

Context
The game layer of ADR-0028 rewards habits with experience and badges. The user also wants a currency he can later spend, earned both by long-term achievements and by short missions such as a number of push-ups in a day, and a visible moment of reward.

Decision
Coins are kept in a ledger of entries that are never edited or deleted; the balance is their sum and a spend will be a negative entry. Each achievement tier gives coins once, by tier, including tiers unlocked from the history. Missions come from a catalogue file the user can edit; each day gets three daily missions and each week three weekly ones, drawn deterministically and varied across categories. Missions complete themselves from the data, give coins and a bonus when all of a period are done, and expire without penalty. Every gain is revealed once by a chest animation; gains from the history are summarised in one card. Spending, items and random loot are not part of this decision.

Consequences
The user earns coins from his first day and can see why. A shop can later spend from the same ledger. Mission amounts and coins can be tuned in a file without code changes.
--- END ADR-0029 ---

Part G — Small items and ideas
1. Create artwork/ with a short README pointing to docs/design/character-assets.md.
2. Append to docs/ideas.md under "Later": "Shop: spend coins on items for the character"; "Item families: worn (cap, beanie, headphones, watch, scarf, sunglasses), held (coffee mug, dumbbell, book, racket), companion (a cat or a dog that follows him), decor (plant, poster, lamp, rug, shelf)"; "Reward chests with a choice of one item among three, rarer chests for diamond tiers"; "Records page under Milestones".

Acceptance criteria
1. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified.
2. Domain tests cover the ledger and balance, tier coins and their backfill (once only), the mission catalogue validation, the deterministic draw and its variety rules, each mission family, completion from data, the all-done bonus, expiry, and the start date of missions.
3. Editing a mission's amount or coins in the file changes the next draw after a restart, without code changes; a malformed file fails at start-up naming the entry.
4. The chest plays for a tier unlocked and for a mission completed, queues several gains, plays each once, shows the history summary once, and respects reduced motion.
5. The Achievements page lists every achievement with its tiers, dates and progress, filters and sorts as described; the Character page shows the balance and the missions; the Shop page shows the balance and the history.
6. Build, lint, format:check, test and test:integration pass; the report gives real counts.
7. Screenshots in docs/reports/0028-achievements-and-coins/: achievements-1920.png, achievement-detail-1920.png, achievements-390.png, character-missions-1920.png, chest-frames.png (the opening frames), chest-badge-1920.png, chest-mission-1920.png, history-summary-1920.png, shop-1920.png.

Out of scope
- Spending, items, loot, the shop catalogue, the Records page.
- Stats, ranks or RPG attributes.
- Any change to experience, levels, traits or the achievement rules of ADR-0028.

Save this spec verbatim in docs/specs/0028-achievements-and-coins.md, write the report in docs/reports/0028-achievements-and-coins.md, and print the full report at the end.

Plan 0028 approved, with these answers.

1. Stop it for me: stop only the dev:api process tree on port 4000. Leave dev:web on 5173 running; npm run build is allowed once the API is stopped.
2. The chest also plays as soon as a gain exists: after any successful save or sync in the page (entry panel, workout panel, guided mode finish, learning panels), refetch the gains and play them at once, over the current page. Navigation and page load still play anything left.
3. One day of grace: a day's missions stay evaluable until 05:00 on D + 2, and a week's missions until 05:00 on the Tuesday after it, consistent with the freezing of XP in ADR-0028. A completion in the grace period is dated on the log day it completes. After the grace, strict expiry.
4. Push-ups and elevated push-ups count together, in the missions and in the achievements. Express it in config/achievements.json (the "Push-ups" and "Push-ups in one set" entries take both exercises as parameters, as a list); no change to the rule of the family beyond accepting a list of exercises. Report it under Deviations.
5. Yes: a full day is weight, mood, energy and at least one drink entry (water counts).
6. Keep the chest and the coin in ink and the illustration greys. No gold token.

Also confirmed: the four tables of the migration with the missions start day written by it, the three source kinds and the unique key for "once", tier coins granted in the engine run that unlocks them and the history flag, config/missions.json with MISSIONS_CATALOG_PATH and its validation, the 14 families and the 41 missions, the FNV-1a draw in three passes, eligibility from the 30 days before the period, draws stored at the first run and computed on read when missing, no mission backfill, the gains routes and the overlay in AppLayout, the 2.2 s timeline with Skip, Next and Done under reduced motion, the chest and coin sprites in a chest/ artwork folder, the Achievements page with filters and sorts in the URL and its SidePanel, the Missions band on Character (a slight scroll at 1920 × 1080 is accepted), the Shop page, and the six phases with the progress file.

Proceed.
