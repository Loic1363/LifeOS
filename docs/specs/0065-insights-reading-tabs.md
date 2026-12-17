Task 0065 — Insights: Drivers, Best days, Aftermath, Progress

Mode: direct implementation. The project lead is away; do not stop to ask. Take the most conservative option on any doubt, write it under "Deviations", and continue.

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
- Reports 0063 and 0064 accepted; 0.11.0 is in production. Insights has three tabs: Overview, All series, My charts. Statistics count from the start date set in Settings. 22 daily series exist.
- The project lead finds correlations hard to read and wants answers he can understand at a glance, in real units, that also show what goes well. These four tabs answer simple questions with honest comparisons of days.
- The left sidebar is complete; nothing is added to it. Nothing already built is removed.
- Read: reports 0062 to 0064, ADR-0042, ADR-0043, the statistics domain (series catalogue, zero rules, night dating, pairs linked by construction, start date), the Insights tabs and frame, the chart components (SeriesChart, BoardChart, DayPanel), the goals and weekly targets, docs/design, the preview demo data and its links.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Shared rules for the four tabs
1. Everything is computed by the API in the domain layer, from the database, from the start date on, as ADR-0042 says. Nothing computed is stored. No outside service.
2. Every figure shows the number of days behind it. A comparison is shown only when each group has at least 5 days; otherwise the line says how many days are still needed.
3. Differences are in real units ("−9 points", "+42 min", "−1.1 on 5"). Each difference carries a 90 % interval from a bootstrap with a fixed seed, so results are repeatable; when the interval crosses zero the line reads "Uncertain" in the muted style and is ranked last.
4. Wording says "goes with" or "on days when", never "causes", and gives no medical advice. The existing test against causal and medical words covers every new sentence.
5. Night dating follows the existing rule: a habit on one day is compared with the following night and the following day.
6. Each tab follows the existing Insights look: Onest, no boxed cards, hairlines between blocks, colours from the area tokens, light and dark themes, 1920, 1440 and 390 px. States: enough data, too little data, no data, loading without layout jumps, failure with Retry.
7. One API route per tab under /api/statistics, with contracts in packages/contracts and the agreement tests used by the other tabs.

Part A — Drivers
Question: what goes with a better or worse value of one measure?
1. A picker for the measure, Sleep score by default; any of the 22 series.
2. Habits are fixed conditions defined in the domain, each a yes or no for a day: any alcoholic drink, 3 or more alcoholic drinks, 2 or more coffees, 10,000 steps or more, a run, a gym session, an outing, English time above zero, pages read above zero, a night under 6 hours (for the following day). Conditions on a series linked by construction with the measure are skipped.
3. For each habit: the average of the measure on days after the habit against days without it, the difference with its interval, and both day counts. Bars on each side of a zero line, coloured by the habit's area, ranked by the size of the difference.
4. A short sentence on top names the clearest favourable and unfavourable habits, or says that nothing is clear yet.

Part B — Best days
Question: what is different on my best days?
1. A picker for what defines a good day: Mood (default), Energy or Sleep score.
2. Best days are the top quarter, worst days the bottom quarter, each with at least 5 days.
3. A table of every other series: average on best days, average on worst days, difference with its interval, ranked by the size of the difference relative to the series' spread. Values of the previous day and night are used for habits and sleep, as in Part A.
4. A sentence on top names the two or three clearest differences.

Part C — Aftermath
Question: how long does a habit echo?
1. A picker for the trigger, among the yes-or-no conditions of Part A; 3 or more alcoholic drinks by default.
2. For a chosen set of outcomes (Sleep score, Resting heart rate, Energy, Mood by default; up to four, chosen from the series): the difference with baseline days on the trigger day, the next day, the day after, and the third day. Baseline days are days without the trigger in the three days before.
3. A grid: one row per outcome, four columns, each cell with the difference, its interval and its day count; cells fade toward neutral as the effect fades. A small line chart per outcome may sit beside the grid if it fits the layout.

Part D — Progress
Question: what has changed since I started?
1. For every series: the first 14 days from the start date against the last 14 days, each needing at least 7 values.
2. The direction that counts as better comes from the domain (lower is better for weight, resting heart rate, stress, alcoholic drinks, time awake; higher for sleep, steps, running, Body Battery, mood, energy, gym, learning; neutral for coffee, water and outings unless a goal says otherwise). Where a goal or weekly target exists, it sets the direction.
3. A list grouped by area: the two averages, the change in real units with its interval, and a quiet marker for better, worse or unchanged. Improvements are listed first, with a sentence on top naming the clearest ones.
4. When fewer than 28 days separate the start date from today, the tab says how many days remain before it can compare.

Part E — Tabs and demo
1. Four new tabs after My charts, in this order: Drivers, Best days, Aftermath, Progress, each with its own address under /statistics/insights. On a phone the tab bar scrolls sideways without wrapping.
2. The preview demo data already holds links; check that each tab shows meaningful results on it, and adjust the demo generator only if a tab would be empty, keeping all data fictional.

Acceptance criteria
1. Every rule is tested with fixed data: thresholds, minimum day counts, bootstrap repeatability, the uncertain case, night dating, skipped pairs linked by construction, directions of better, too little data.
2. Screenshots on the demo data: each of the four tabs at 1920 (default and dark) and 390, Drivers and Progress also at 1440, and one too-little-data state.
3. No new dependency; colours and sizes from tokens; no request leaves the machine.
4. Build, lint, format:check, test and test:integration pass.

Out of scope
- Charts on Today; changes to Overview, All series or My charts except the tab list; drinks by type; the sidebar; any version change.

Save this spec verbatim in docs/specs/0065-insights-reading-tabs.md, write the report in docs/reports/0065-insights-reading-tabs.md, and print the full report at the end.
