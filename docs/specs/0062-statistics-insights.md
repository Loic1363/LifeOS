Task 0062 — Statistics: Insights page, and map alignment in the Atlas rail

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the series used and how each daily value is defined, the statistics (overlay scaling, links and lags, sample rules, strength wording, protection against chance findings), the sentence rules, the weekday averages, the API routes and contracts, the page layout at 1920, 1440 and 390 px, charts, every state, tokens, tests and screenshots, and Part E.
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
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- Reports 0060 and 0061 accepted; 0.8.1 is in production with the map installed on the Pi.
- LifeOS collects many daily values (manual logs and Garmin). The project lead wants them crossed and read: what moves together, with what delay, and what it means for his goals. This page is the start of that work; it must be honest and calm, never a gimmick.
- Read: docs/architecture.md, ADR-0036, ADR-0039, docs/design/ (visual reference and rules), the existing charts and their tokens, every daily data source in the API (weight, drinks, sleep, steps, resting heart rate, mood, energy, workouts, learning, running, weekly targets and goals), the score and milestones, the sidebar and routing, the preview demo data.
- The page exists in every style through shared components; Atlas is the reference for its look. Styles change layout only.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Navigation
A new sidebar section "Statistics", placed like "Milestones", with one item "Insights" and its own route. Room is kept for a second item later; none is added now.

Part B — The data
1. One daily series per measure already in LifeOS, from the data LifeOS stores (road data is out of scope). The plan lists each series, its unit, its daily value and how missing days are treated (never filled with zero unless zero is a real value).
2. A period chooser: 30, 90 or 365 days, 90 by default.
3. Everything is computed by the API, in the domain layer, from the database. No outside service, no model, nothing sent anywhere.

Part C — The page
1. Overlay chart: the user picks two to four series; they share one time axis, each on its own scale (normalised so shapes can be compared), each in its area colour, with a clear legend. Hover shows the real values with units.
2. Strongest links: a ranked list of pairs of series, same day and one day later (for example drinks on one day and sleep the next night). Each line says the two series, the direction, the strength in plain words, the delay and the number of days it rests on. Only links that pass the plan's sample and chance rules appear. Selecting a link shows those two series in the overlay chart.
3. Sentence of the day and of the week: short factual sentences built from rules over the user's own data and goals (weekly targets, milestones). They say "goes with" or "is linked to", never "causes", give no medical advice, and appear only when the data is sufficient. When nothing reliable can be said, the page says so plainly.
4. Weekday averages: for the chosen series, the average per weekday, Monday to Sunday, with the number of days behind each value.
5. States: enough data, too little data (with how many days are still needed), no data. Loading without layout jumps.
6. Light and dark themes, 1920, 1440 and 390 px. The look follows docs/design and the existing charts: sober, no template look, every colour and size from tokens.

Part D — ADR to record verbatim

--- BEGIN ADR-0042 ---
# ADR-0042 — Insights computed locally from LifeOS data

## Status
Accepted.

## Context
LifeOS stores many daily values about the project lead's health, habits and activity. Seen one by one, they say little; crossed, they can show what moves together and with what delay. These data are personal and sometimes sensitive.

## Decision
Insights are computed by the API, in the domain layer, from the LifeOS database only, on demand, for a chosen period. No outside service, model or network call is involved. Links between series are measured with a rank-based method, on the same day and with a one-day delay, and are shown only above a minimum number of paired days and after a protection against findings due to chance. Sentences are built from fixed rules over the user's own data and goals; they describe links, never causes, and never give medical advice. Nothing computed is stored.

## Consequences
The Insights page works offline and reveals nothing outside the home. Its statements are modest by design: some real effects will not be shown until enough days are recorded. New series can be added later without changing this approach.
--- END ADR-0042 ---

Part E — Map alignment in the Atlas rail
When the rail sits beside the main column, the bottom edge of the "On the road" map aligns exactly with the divider under Weekly targets, on every day, whatever the number of lines in "Logged today", "Records" or the stops. The plan explains the method (for example a layout that ties both columns, or a map height computed from the layout), what happens when the rail content above the map is taller than the space available (the map keeps a minimum height from a token and alignment is then not possible), and confirms that stacked layouts are unchanged.

Acceptance criteria (final ones confirmed after the plan)
1. "Statistics > Insights" in the sidebar opens the page in every style.
2. Every series, link, sentence and weekday rule is tested with fixed data, including too little data and chance-level links that must not appear.
3. No request leaves the machine; nothing computed is stored.
4. Screenshots on the preview demo data: the page at 1920 (default and dark), 1440 and 390, the too-little-data state at 1920, and Atlas Today at 1920 showing the map aligned with the divider.
5. Every colour and size comes from tokens.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Road data in Insights; the sentence on Today; chart variants; custom trackers; any version change.

Save this spec verbatim in docs/specs/0062-statistics-insights.md, write the report in docs/reports/0062-statistics-insights.md, and print the full report at the end.
