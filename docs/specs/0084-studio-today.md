Task 0084 — Today in Studio

Mode: plan first. Read the context, then present your plan and stop. Do not write code before the plan is approved. Once approved, work through every phase without stopping between phases (stop only if architecture is affected), and keep docs/reports/0084-progress.md up to date (rule 12).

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
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- Reports 0082 and 0083 accepted and released. Every Studio area page now uses tabs coloured from its area (ADR-0048 to ADR-0052). Today is next. It is the summary page: it has no tabs.
- Visual reference: docs/private/explorations/2026-12-26/today.html. It shows only the retained version (entrance, score zone "Score au cœur", font Onest, area colours, and the effects listed in Part G). Data, names and places are fictional; the map is a drawing. It is a reference for layout, hierarchy and motion, not code to copy. Never copy it or any part of docs/private/ into the repository.
- Read: docs/architecture.md (The Atlas Today, The Studio window), ADR-0039, ADR-0040, ADR-0050, reports 0080 to 0082, features/today (AtlasTodayFrame, AtlasTodayHero, atlas-hero, atlas-key-figures, AtlasWeeklyTargets, atlas-targets, AtlasDayList, atlas-day-list, AtlasRoad, atlas-road, road-memory, alcohol-free, use-ticking-clock, entrance), the Studio tab pages and their shared parts, studio-tabs-tokens.
- The project has no user model: queries are scoped to the installation's database, as everywhere. New code must not make a later user scope harder.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Frame
1. In Studio, Today is one page without tabs, through the overridable TodayFrame and TodayHero. Atlas, Classic and Source Today are unchanged.
2. The application bar (search, sync, help, notifications, profile) and the existing day header (weekday and date, previous / today / next, date picker, Log day) stay as they are.
3. Layout under the header, at 1920 × 960 and 1440 × 900 without page scrolling:
   - left half: the greeting, then the score zone filling the rest of the half;
   - right half: On the road, then Left today, which scrolls inside its own space when long;
   - across the whole width at the bottom: one strip of figures (Part F), separated by a hairline.
   No cards, no panel backgrounds: sections are separated by space and hairlines only, as in the reference.
4. Below 1120 px, one column in this order: greeting, score zone, figure strip (two columns on a phone), On the road, Left today.
5. Colours: neutral greys and white. Area colours appear only on the pillar rings and their dots, the small area squares of the list, the progress lines of the weekly targets and the confetti. The route on the map is a light neutral grey. No other colour.

Part B — Greeting
1. A title and one sentence, for the day shown when it is today.
2. Period from the local hour: morning 05:00–11:59 ("Good morning"), afternoon 12:00–17:59 ("Good afternoon"), evening 18:00–21:59 ("Good evening"), night 22:00–04:59 ("Good night"), followed by the profile's first name. An outline icon per period, drawn in the UI layer: rising sun, sun, setting sun, moon with small stars. The period updates while the page stays open.
3. The sentence is built by a pure, tested function from the day's data, with clauses in priority order per period; a clause whose data is missing is skipped; if none applies, a neutral fallback ("Here is your day.").
   - Morning: last night's sleep (duration and score); the number of routines today and the first one.
   - Afternoon: the alcohol-free stretch in days when it is at least 1; the routines left; the score change over 30 days.
   - Evening: the routines left; the steps so far.
   - Night: the bedtime goal when set; one routine still open.
   The plan lists the exact English and French sentences.
4. For another day than today: no greeting and no icon; the title is the long date and the sentence summarises that day with the same building blocks in the past tense, or the plan proposes a simpler rule.

Part C — Score zone ("Score au cœur")
1. Three concentric rings, Health outside, Social, Learning inside, each filled to its share of its maximum in its area colour, on neutral tracks.
2. In the centre: the score out of 1000 in large figures, and under it "Level N · +X in 30 days".
3. Beside the rings: one row per pillar: its dot, its name, points / maximum, its share in percent, and its change over 30 days.
4. All values come from the existing score and score history; nothing new is stored.
5. The zone keeps the rings as large as the half allows, centred vertically.

Part D — On the road
1. Reuse the existing road data and states (useRoadDay, road-memory, loading, ready, empty, unavailable, not configured).
2. A heading "On the road", the map of the day with the track and one marker per place, each marker labelled with its place name on the map itself; no list of stops.
3. Under the map, one row: distance, time driving, number of stops, the ISO week as small bars (the current day brightest), and the week, month and year totals.
4. Not configured: the block is absent and Left today takes its space. No drive: "No drive today" in place of the map, with the week, month and year still shown.
5. The map keeps the dark look and the controls of the current one; the plan says how its colours are brought to the Studio neutrals.

Part E — Left today
1. The day list model of Atlas, grouped To do, To watch, Closed, with the same actions; small muted group titles; each line: the mark, the name, its timing in muted text, the area square and label, and the primary action.
2. Lines shown elsewhere stay out as in Atlas; nothing new is added to the list.
3. Heading "Left today" with the counts and "All routines".

Part F — Figure strip
1. One row of equal cells across the width, each opening its area page:
   - Weight, Sleep score, Steps, Resting HR: label, value, unit;
   - Alcohol-free: the running stretch as days and hours, updated live;
   - the weekly targets: Gym, English, Reading, Dry days (the alcohol-free days target), and Running when its goal is above 0: label, value " / target unit", and a 3 px progress line in the area colour.
2. Values come from the existing key figures and weekly targets. A missing value shows the existing "–".
3. The strip does not show context lines; the context stays in the area pages.
4. Logged today and Records are not shown on Studio Today; logging stays reachable through Log day.

Part G — Motion
1. Entrance, on the first display of the day as today (existing entrance rule): sections fade up one after another (about 80 ms apart), the rings fill, the numbers count up, the route draws from start to end, the week bars grow.
2. Live: each change of the alcohol-free timer slides in; the home marker on the map breathes slowly.
3. On use: marking a line done ticks it, sends a small burst of confetti in area colours from the button, then slides the line into Closed.
4. On hover: each figure of the strip shows a small sparkline of its recent values.
5. Everything respects prefers-reduced-motion: no animation at all, final states shown at once.

Part H — Data and tests
1. Reuse existing endpoints and hooks. Add an endpoint only if a figure cannot be computed reliably from them, and justify it in the plan.
2. Pure, tested functions for: the period from an hour (edges at 05:00, 12:00, 18:00, 22:00), the sentence per period with missing data, the other-day title, the pillar rows, the strip cells (with and without a running goal), the road row.
3. Demo data (profile "Alex") fill every block, with fictional place names.

Plan to present
1. Data sources per block and the components reused, extended and new, with names.
2. The greeting sentences in English and French, per period and for another day.
3. How the map is styled for Studio.
4. Phases, in order, with what is checked at the end of each.
5. Any doubt, as numbered questions (at most 5).

ADR to record verbatim
If ADR-0053 already exists, use the next free number in the file name and title, and report it. Use the same markdown heading markers as ADR-0050.
--- BEGIN ADR-0053 ---
ADR-0053 — Today in Studio

Status
Accepted

Context
Every Studio area page uses tabs coloured from its area. Today is the summary of the day and needs a calm, single view rather than tabs.

Decision
In Studio, Today is one page without tabs: a greeting that follows the time of day, the evolution score as three pillar rings with the score at their centre, the day's drives from the location history, the day's list, and one strip of key figures and weekly targets across the bottom. Colour is limited to the pillar rings, the area squares, the target lines and the confetti; everything else is neutral. Logged today and Records are left out of this page. Atlas, Classic and Source keep their Today.

Consequences
Today reads as one calm summary and fits on one screen. The drives appear only on Today. Logging stays reachable through Log day, and records stay in their area pages.
--- END ADR-0053 ---

Acceptance criteria
1. In Studio, Today shows the layout of Part A without page scrolling at 1920 × 960 and 1440 × 900, and one column below 1120 px.
2. The greeting follows the period and the day's data; tests cover the period edges and missing data.
3. The score zone, On the road (all states), Left today and the figure strip match Parts C to F with real data.
4. Colours are limited as in Part A5; contrast tests pass in dark and light.
5. The motion of Part G plays as described, once per day for the entrance; reduced motion disables all of it.
6. Atlas, Classic and Source Today and every Studio area page are unchanged.
7. Full suites, build, lint and format pass; screenshots at 1920, 1440 and 390 px, the four greeting periods, the road states, a line marked done, plus one in dark.

Out of scope
- Changes to the score, goals, routines or road data.
- Logged today and Records on Studio Today.
- Other Studio pages.

Save this spec verbatim as docs/specs/0084-studio-today.md and your report as docs/reports/0084-studio-today.md. At the end, print the full report.

Plan approved, with these answers and one change.

1. Home marker: as proposed (start of the day's first track; a stop within 150 m takes its place and keeps its name; otherwise a "Home" / "Domicile" marker).
2. Map: follows the theme, light neutral greys in light, dark in dark.
3. Sparklines: only on Weight, Sleep score, Steps and Resting HR, from the sources you list. No sparkline on Alcohol-free or on the weekly targets (they keep their progress line). No extra weekly-target calls.
4. Another day: the simpler rule of your section 2 is accepted.
5. Strip at 1440 px: one row; " / target unit" moves under the value when a cell is too narrow.

Change: since Logged today is not on Studio Today, the day list on Studio Today shows the "log drinks" and "log mood and energy" prompts when they are not logged yet, with the same lines and actions as Classic. Atlas keeps SHOWN_ELSEWHERE unchanged. Record this under Deviations as approved by the project lead.

Go ahead with phases 1 to 6 without stopping between phases. Stop only if architecture is affected. Keep the progress file up to date at the end of each phase, then deliver the final report.
