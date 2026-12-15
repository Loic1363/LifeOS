Task 0061 — Move "On the road" to the Atlas rail

Mode: direct implementation.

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
- Report 0060 accepted and released as 0.8.0. Seen in production: the "On the road" block in the main column makes Today long, while the Atlas rail is empty under Records.
- Read: the Atlas Today frame and rail, AtlasRoad and its styles and tests, RouteMap, DayBars, the Atlas tokens (atlasRail and the map sizes), report 0060.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Placement
1. The block moves from the main column to the Atlas rail, as its last item, directly under Records, with the same spacing between rail sections as "Logged today" and "Records". Its title stays "On the road", styled like the other rail titles.
2. The main column no longer contains it: Weekly targets is followed directly by the day list, as before Task 0060.
3. Wherever the rail goes at narrower widths, the block goes with it, still last.

Part B — Layout in the rail
1. One column at every width: the map across the full rail width, then the distance and time and the drives, the stops, the week bars, then the month and the year.
2. Map height from a token, chosen so the map reads well at the rail width (report the value). The map still fits the track with a margin and stays still.
3. Figures, stops and totals use the same type scale and alignment as Records (labels left, values right where it applies).
4. Every state keeps its behaviour from Task 0060 (ready, empty, unavailable, not configured, loading, no map file), now in the rail. The loading placeholder keeps the final size of a ready block in the rail.

Acceptance criteria
1. At 1920, 1440 and 390, the block is the last item of the rail and absent from the main column.
2. No horizontal overflow; the map uses the full rail width.
3. Every colour and size comes from tokens; the old main-column sizes that are no longer used are removed.
4. Tests updated for the new placement and layout; every state still tested.
5. Screenshots on the demo source: Today ready at 1920 (default and dark), 1440 and 390, empty at 1920, ready without a map file at 1920.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- The map file on the Pi; Classic and Source; the thumbnail; any version change.

Save this spec verbatim in docs/specs/0061-road-in-rail.md, write the report in docs/reports/0061-road-in-rail.md, and print the full report at the end.
