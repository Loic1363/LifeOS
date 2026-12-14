Task 0058 — Dawarich, part 1: reading the road data

Mode: plan first. Read the files listed in Context and Dawarich's API documentation for version 1.23.0, then present and stop:
1. Your choices as a numbered list: the Dawarich endpoints used and what each gives (verified in the documentation of 1.23.0, with the source of each fact), how LifeOS authenticates, how the API container on the Raspberry Pi reaches Dawarich running in another container on the same Pi, the LifeOS route and its answer, the computations (distance, time on the road, the day's track for a map, stops at named places, cities, the week by day, month and year totals), caching, the states (not configured, unreachable, no data that day), the demo data and the fake source for the preview and tests, logging and privacy, tests.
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
- Dawarich 1.23.0 runs on the same Raspberry Pi as LifeOS, in its own container. The project lead records GPS only while driving and switches it off on arrival, so every distance Dawarich records is road distance. He names the places where he stops (his workplace, a charging station, frequent sites) and uses visits.
- What he wants to see later, in Atlas only ("On the road", Task 0059): the day's time on the road and distance, the month's and the year's distance, the week by day, the cities passed through, the named places where he stopped with their times, and the day's track on a real map.
- This task reads and computes the data on the API side. No interface change in this task.
- You cannot reach the project lead's Raspberry Pi or his Dawarich: work from the official documentation and source of Dawarich 1.23.0, and from fictional fixtures. Never use or invent real places near the project lead.
- Read: docs/architecture.md, ADR-0037 and the YouTube integration (configuration, header-only key, fallbacks, logging without the key), the preview environment and its cleared outbound variables (Task 0042, rule 14), infra/compose.prod.yaml and the env examples, docs/operations/raspberry-pi.md.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Configuration and access
1. Settings DAWARICH_URL and DAWARICH_API_KEY, read by the API only, added to compose.prod.yaml, the env examples and the runbook (how to set them on the Pi, how the API container reaches Dawarich on the same Pi). The preview clears both (rule 14).
2. The key never appears in logs, errors, answers or the web app; if Dawarich requires it in the address, no address is ever logged.

Part B — Source and computations
1. An application port for the road data and an infrastructure client for Dawarich 1.23.0, with timeouts.
2. Domain computations: distance and time on the road for a day; the day's track, simplified for a map (bounded number of points); stops at named places with arrival and departure; cities of the day; distance by day of the ISO week; month and year distances. Prefer Dawarich's own figures where it provides them; state which.
3. A short in-memory cache so that Today does not query Dawarich on every render; past days can be kept longer than today.

Part C — Route and contract
GET /api/road/day/:date answering the day's figures, track, stops, cities, the week, month and year, and a state: ready, not_configured, unavailable (with the reason, without the key), or empty (no recording that day). Contract in packages/contracts.

Part D — Demo and fake source
1. A fake road source with fictional data in a city far from Belgium (propose one), used by the preview and the tests; the preview uses it instead of Dawarich.
2. Fixtures shaped like Dawarich 1.23.0 answers, fictional.

ADR to record verbatim

--- BEGIN ADR-0040 ---
# ADR-0040 — Road data from Dawarich

## Status
Accepted.

## Context
The project lead drives a lot and records his trips with Dawarich, a self-hosted location history running on the same Raspberry Pi as LifeOS. He wants to see his time on the road, distances, cities and stops at named places in LifeOS, next to the rest of his day, without managing anything twice.

## Decision
LifeOS reads road data from Dawarich through its API and never writes to it. The address and the key are server settings (DAWARICH_URL, DAWARICH_API_KEY) read by the API only. LifeOS stores no location data: it reads on demand and keeps a short-lived cache in memory. Distances, time on the road, the day's track, stops at named places, cities and the week, month and year totals are computed by the API from Dawarich's answers, preferring Dawarich's own figures where it provides them. Without the settings, or when Dawarich does not answer, LifeOS shows that state and nothing else breaks. The preview, the tests and every screenshot use a fictional source far from the project lead's region.

## Consequences
LifeOS depends on one more service, on the same machine, only to show road data. Location data never enters the LifeOS database, its backups or its repository. The road view is shown in the Atlas style only (ADR-0039).
--- END ADR-0040 ---

Acceptance criteria
1. The plan states each Dawarich fact with its source in the 1.23.0 documentation or code.
2. The route answers every state with tests on the fake source and on fixtures; no real place or coordinate near the project lead anywhere.
3. The key and coordinates never appear in logs (tested).
4. Build, lint, format:check, test and test:integration pass.

Out of scope
- Any interface (Task 0059); the map provider; writing to Dawarich; any version change.

Save this spec verbatim in docs/specs/0058-dawarich-data.md, write the report in docs/reports/0058-dawarich-data.md, and print the full report at the end.

Plan approved, with these decisions and corrections.

1. Day boundary: the calendar day, 00:00 to 24:00 in Europe/Brussels, as proposed.
2. Stops: suggested and confirmed visits both count. Visits without a place are kept, not dropped. Each stop carries name, named (true when the visit has a place), arrivedAt, leftAt, latitude, longitude. The name is display_name; for a visit without a place, use location_label, then null. Verify at 1.23.0 in D/app/serializers/api/visit_serializer.rb that display_name, custom_name and location_label exist and that place is null when the visit has no place (introduced in 1.18.0); cite the lines in the report. Default names ("Suggested place", "Unknown Location") are replaced by location_label, then null.
3. Month and year: the month is the sum of the day-split track distances and durations over the calendar month (one tracks call over the month, cached like any other range). The year is Dawarich's /api/v1/stats for the months before the current one plus the computed current month, so the day, week, month and year always agree and the current month is live. Past years, if ever asked, come from stats alone. State this in the report.
4. Privacy zones: Dawarich can hide points around places whose tag has a privacy zone. Verify in the 1.23.0 code whether /api/v1/points, /api/v1/tracks (geometry, distance) and /api/v1/visits leave out or alter data inside such zones, and cite the files. LifeOS shows whatever Dawarich returns and never tries to rebuild hidden data. A track line that stops short is normal. Add a fixture where a day's points stop before a visit.
5. ROAD_DATA_SOURCE=demo for the preview: approved, refused at start when NODE_ENV=production, as proposed.
6. Empty days carry the week, month and year: approved.
7. Christchurch, New Zealand, with the fictional places proposed: approved.
8. unavailable stays all-or-nothing, as proposed.
9. Runbook: recommend in Dawarich "split tracks at midnight" on and TIME_ZONE=Europe/Brussels, and explain that LifeOS works either way. Document the APPLICATION_HOSTS check (403) and the port published on 127.0.0.1 only.
10. Everything else as planned: Bearer header only, no address or coordinate or place name or city ever logged, cache rules, 8-second timeouts, 600-point bound, coordinates rounded to 5 decimals, the tests listed.

Proceed. Keep docs/reports/0058-progress.md up to date between phases.
