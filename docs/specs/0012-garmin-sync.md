# Task 0012 — Garmin sync

## Mode
Plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list, one decision per item: configuration, Garmin client, sync algorithm, data model and migration, scheduling, API routes and shapes, web data layer, screens, demo and test data, phases, tests, screenshots.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

## Standing rules
1. Never run any git command, never create Git hooks.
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

## Context
Report 0011 is accepted. Its open questions are answered: a drink tile opens on the size the day already uses; "Today" under the date follows the API's default day, as the rest of the app does.

Read first: docs/architecture.md, docs/decisions/ (ADR-0004 in particular), docs/garmin/personal-api.md, docs/design/visual-reference.md, docs/design/target/today-layout.png, specs and reports 0007, 0009, 0010 and 0011.

LifeOS now reads the project lead's Garmin data through the official Garmin Personal API documented in docs/garmin/personal-api.md. His data starts on 2026-04-16. Weight stays manual in LifeOS: Garmin weight and body composition are ignored. The root .env holds GARMIN_PERSONAL_API_KEY and GARMIN_PERSONAL_API_KEY_EXPIRES (YYYY-MM-DD).

## Security
- The key and access tokens are secrets: never print, log or store them anywhere except the key in .env. Tokens live in memory only.
- Only the token request and GET requests to data endpoints. Never write to the Garmin account.
- Raw Garmin payloads are personal health data: stored only in the local database, never in the repository, logs or reports. Reports show field names and counts, never personal values.
- Automated tests never call Garmin: they use recorded fixtures that you write by hand from the documented shapes, with invented values.
- Live calls during the task: at most 40 requests in total, against the test database only. Report the count.

## Allowed dependencies
None. Use the built-in fetch of Node.js.

## Part A — Garmin client (infrastructure)
- Reads the key from configuration; the API starts normally without it, and the sync then reports "not configured".
- Obtains an access token, keeps it in memory, renews it before it expires.
- Fetches, for a date range, within the limits recorded in docs/garmin/personal-api.md: daily summaries (v2), sleep summaries (31-day chunks, conservative), and activities (paged), plus a single activity's details when needed. Requests are sequential with a short pause between them.
- Maps responses to domain types through the contracts the documentation describes; tolerates missing and null fields; unknown fields are ignored but kept in the raw payload.
- Errors are typed: not configured, key rejected or expired, rate limited, Garmin unavailable, unexpected response.

## Part B — Data model (domain, application, migration)
Stored per Garmin record, each with its raw JSON payload (jsonb) and the time it was fetched:
- Daily summary per calendar date: steps, resting heart rate, average and maximum heart rate, average stress, Body Battery highest and lowest, active kilocalories, intensity minutes.
- Sleep per calendar date (the wake-up date, as Garmin defines it): sleep score (0–100), total sleep, deep, light, REM and awake durations, sleep start and end.
- Activity per Garmin activity id: type key, name, start time (local and UTC), distance in metres, duration and moving duration in seconds, average speed, average and maximum heart rate, calories, elevation gain. Runs are activities whose type key is "running" (and its running subtypes, if the documentation lists them).
- A sync log: start, end, trigger (manual or scheduled), range, counts created and updated per resource, outcome and error code.
- Upserts by Garmin identifiers or calendar date, so re-syncing never duplicates. Records are never deleted by a sync.
- One migration with check constraints for ranges (score 0–100, non-negative durations and distances).

## Part C — Sync
- First sync: from 2026-04-16, or the oldest date documented as available, to today.
- Next syncs: from the last fully synced date minus 3 days (Garmin may revise recent data) to today.
- Triggers: POST /api/garmin/sync (manual), and an automatic sync every 3 hours while the API runs (interval in configuration, disabled when the key is missing). Never two syncs at the same time: a second request returns the running sync.
- GET /api/garmin/status: configured or not, key expiry date and days left, last sync (time, trigger, outcome, counts), running or idle.
- A failed sync keeps what was already stored and records the error.

## Part D — API for the screens
Propose routes in the style of the existing ones, for example: day-level Garmin values for a date and for a range (for Today and the charts), sleep series, heart series, activities list with filters (runs only, range), weekly running distance per ISO week. Garmin values join the day view where it helps (Today, day summaries), without changing the manual log tables.

## Part E — Screens
- Top bar or sidebar: a "Sync Garmin" control showing the last sync time ("Synced 12 min ago") and a spinner while running; an error state with a short message. A banner from 14 days before the key expiry: "Your Garmin key expires on 20 Nov 2027. Create a new one in Garmin Connect and update the server."
- Today: the KPI row gains Sleep score, Steps and Resting heart rate; the day cards Sleep, Activity and Heart show real values; the recap gains "Running this week" as a progress bar against the weekly running goal. Follow the language of docs/design/target/today-layout.png for these elements, without rebuilding the whole Today layout.
- Sleep page: sleep score per night (bars, last 30 nights, latest dark), sleep duration with stages (stacked by stage), average score of 7 and 30 nights.
- Activity page: steps per day (30 days), running distance per ISO week (12 weeks) with the weekly goal as limit line, a list of recent runs (date, distance, duration, pace, average heart rate), personal bests are out of scope.
- Heart page: resting heart rate (90 days, line), average stress and Body Battery range per day (30 days).
- Pages without data show the hatched empty state with "No Garmin data yet. Sync Garmin to import it."
- Formats in the style layer, with tests: durations ("7 h 12 min"), pace ("5:22 /km"), distances ("8.2 km", "850 m"), steps with thousands separator.

## Part F — Small fixes
- docs/design/visual-reference.md: in the "Layout" section, replace "titled by a small, muted, small Onest label in the muted colour" with exactly "titled by a small Onest label in the muted colour".
- Time ranges use an en dash without spaces ("19:30–23:45") everywhere, with tests.

## Part G — Demo and test data
- The demo generator also produces Garmin data for the demo range (plausible sleep, steps, heart rate and three to four runs a week reaching 10 km, consistent with the weight loss of the last five weeks), written through the same application use cases as the sync. db:reset removes it like the rest.
- Integration tests cover upserts, the 3-day overlap, the no-duplicate rule and the sync log, with hand-written fixtures.

## ADRs to record verbatim
In docs/decisions/ADR-0004-garmin-manual-export.md, replace the status line with exactly: "Status: Superseded by ADR-0015." Change nothing else.

docs/decisions/ADR-0015-garmin-personal-api-sync.md:
--- BEGIN ADR-0015 ---
# ADR-0015 — Garmin data through the Personal API

Status: Accepted

## Context
ADR-0004 chose manual exports because no official personal access existed. Garmin now offers a Personal API: the account owner creates a key in Garmin Connect, exchanged for short-lived access tokens, giving read access to his own health and activity data. The exploration of Task 0010 confirmed sleep scores, daily summaries and activities for this account.

## Decision
LifeOS reads Garmin data through the Personal API, from its own server, with a key stored in the server's environment file and never in the repository. A sync runs on demand and every three hours, re-reads the last three days, and upserts records by their Garmin identifiers or calendar date, so it never duplicates. Daily summaries, sleep and activities are stored with their raw payloads. Garmin weight and body composition are ignored: weight stays a manual entry. The app warns before the key expires.

## Consequences
Garmin data arrives without manual exports. The key must be renewed before it expires, by the project lead. If the Personal API changes, only the infrastructure client and its mapping need updating; stored raw payloads allow new fields to be read later without re-importing.
--- END ADR-0015 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained as rule 12 states and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] No key, token or personal Garmin value in the repository, logs, report or output; checked and reported.
- [ ] A live sync against the test database succeeds; counts per resource and the number of requests reported; a second sync creates no duplicate.
- [ ] Sync without a key, with a rejected key (simulated) and with Garmin unavailable (simulated): the API keeps running and the status reports the error.
- [ ] Screenshots stored next to the report, with demo data: Today, Sleep, Activity and Heart at 1920×1080, the sync control in its three states, the key expiry banner, Today and Activity at 390×844.
- [ ] Style guide updated; the style-literal guard passes.
- [ ] ADR-0004 status line and ADR-0015 match their text exactly; Part F applied.
- [ ] No comments in hand-written files, no Git command, no new dependency, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Garmin weight, workouts sent to the watch, personal records and milestones, the evolution score, the full Today redesign, deployment to the Raspberry Pi.

## Final instruction
Save this specification verbatim as docs/specs/0012-garmin-sync.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0012-garmin-sync.md (Report 0012 — Garmin sync: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end. Leave the database containers running.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. The project lead adds GARMIN_PERSONAL_API_KEY_EXPIRES to .env himself. Until it is there, the status reports the expiry as unknown and no banner shows; that is expected. Use a date set only in the process environment for the banner screenshot, as planned.
2. Accepted: store resting, minimum and maximum heart rate, no daily average. Record it under Deviations; the raw payload stays for later.
3. Separate /api/garmin/* routes, combined with the day view by the web app. The /api/days contracts and use cases stay unchanged.
4. Yes: in docs/architecture.md replace the constraint line with exactly "Garmin data arrives through the Personal API (ADR-0015)." and add "Garmin HTTP" to the Infrastructure row. Change nothing else.
5. The first automatic sync runs 1 minute after the API starts, then every GARMIN_SYNC_INTERVAL_MINUTES. Keep it off without a key, with an interval of 0, in tests and in your live runs.

Proceed phase by phase, updating docs/reports/0012-progress.md as the last action of each phase, then verify, write the report, and print it in full.
