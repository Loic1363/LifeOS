# Report 0010 — Garmin Personal API exploration

## Status
Completed. Parts A, B and C are done. docs/garmin/personal-api.md answers the eight questions of Part B, each marked "confirmed by probe", "documented only" or "not available". No application code, no dependency, no Git command.

The task ran in two sessions. The first session read the documentation, made every request to Garmin and drafted docs/garmin/personal-api.md, then was interrupted before the cleanup and the report. The second session checked what existed, verified the security criteria, removed two record counts from the document, deleted the temporary folder, wrote this report and deleted docs/reports/0010-progress.md. The second session made no request to Garmin.

## Results

### Answers to Part B
Details, field types and evidence are in docs/garmin/personal-api.md.

| # | Question | Short answer | Status |
| --- | --- | --- | --- |
| 1 | Sleep score, duration, stages | `sleepScores.overall.value` (int, observed 0–100) in `/sleep-service/sleep/dailySleepSummariesByDate`; `sleepTimeSeconds`; `deep/light/rem/awakeSleepSeconds` | confirmed by probe |
| 2 | Steps, resting HR, HR, stress, Body Battery | All in `/usersummary-service/v2/dailysummaries` (`movement.steps.value`, `heartRate.restingValue`, `stress.avgLevel`, `bodyBattery.*`), plus a dedicated resource for each | confirmed by probe |
| 3 | Activities | Array of `SummarizedActivityDTO`; run = `activityType.typeKey "running"`; `distance` m, `duration` s, pace derived from `averageSpeed`; `averageHR`/`maxHR`; FIT file in a ZIP from `/download-service/files/activity/{activityId}` | confirmed by probe |
| 4 | Weight, body composition | Weight in kg from `weight/all` and `weight/range`; body composition fields exist but are null for manual entries | weight confirmed by probe; body composition documented only |
| 5 | Oldest date, maximum range | All data starts 2026-04-16 (first night 2026-04-17); nothing 1 or 2 years back. Limits: steps and stress 28 days, Body Battery 31 days, sleep accepts 32 and rejects 93 days, daily summaries v2 1 year | confirmed by probe |
| 6 | Time zones, day | `calendarDate` is the local day, local midnight to local midnight; a night belongs to its wake-up date; timestamps in GMT/local pairs, four encodings | confirmed by probe |
| 7 | Identifiers | `activityId`, `activityUUID`, sleep `id`, daily summary `uuid`, weight `samplePk` (range call only); other daily resources keyed by `calendarDate` | confirmed by probe |
| 8 | Rate limits | None documented, no rate-limit header, no HTTP 429 in 56 requests | not available |

### Requests to Garmin
- Total: **56 requests** to the Personal API, all in the first session: 3 token POST (HTTP 200), 53 GET (44 × 200, 7 × 400 from deliberate range-limit tests, 2 × 204 for HRV without data). The count comes from the request log the first session kept outside the repository, checked before it was deleted.
- Second session: **0 requests**. The limit of 60 left 4. The eight questions were already answered, so they were not used.
- Only GET requests to data endpoints and the token POST were made. Nothing on the Garmin account was written, changed or deleted.

### Security checks
- The key was read programmatically from .env and never printed. The repository was searched in memory (753 files outside node_modules and .env) for the full key, its first 8 characters, JWT-shaped strings, and the account identifiers extracted from the raw responses before they were deleted: profile identifier, activity identifiers, UUIDs and display names. Result: no key, no key prefix, no token, no profile identifier, no activity identifier and no UUID anywhere in the repository.
- Two display-name values matched files. One is a 3-letter common word that appears in 343 source files: a false positive. The other is the account owner's first name, which appears in 7 files that predate Task 0010 (spec and report 0003, the web user chip and its tests, the web build). Task 0010 added it nowhere, and docs/garmin/personal-api.md does not contain it.
- docs/garmin/personal-api.md was reviewed for numbers: it holds only limits, HTTP statuses, units, enumerations and the oldest and newest record dates. Two record counts written in the first session (nights returned by an HRV range, days returned by a yearly summary) were removed in the second session as a precaution.
- No raw response was ever stored inside the repository: none was found there.

### Temporary folder
The first session's temporary folder lived outside the repository, in the session scratchpad. It held raw responses and the request log, the downloaded documentation pages, the probe scripts and their structural output: 71 files in all. It was deleted in the second session, and the folder is now empty.

## Commands
Run outside the repository unless stated. No Git command, no install, no build.
- First session: download of the public documentation pages (FAQ, overview, Swagger page and its script bundle, sample repository files); extraction of the embedded OpenAPI document; three probe runs against personal.connectapi.garmin.com (23, 30 and 3 requests); offline structural analysis of the raw responses.
- Second session:
  - listing of docs/specs, docs/garmin, docs/reports and of the session scratchpad folders;
  - summary of the request log (count by method and HTTP status only);
  - in-memory search of the repository for the key, its prefix, JWT-shaped strings and account identifiers (counts and file names only);
  - modification-time check of the repository files;
  - deletion of the first session's temporary folder.

## Changes
- docs/specs/0010-garmin-api-exploration.md: specification saved verbatim (first session).
- docs/garmin/personal-api.md: created (first session); two record counts removed (second session).
- docs/reports/0010-garmin-api-exploration.md: this report.
- docs/reports/0010-progress.md: created in the first session, folded into this report and deleted.

Test counts: not applicable, since no code changed. Last known counts (Report 0009): contracts 5 / 80, api 39 / 653, web 31 / 607, integration 3 / 25.

## Deviations
- **Interruption.** The task was interrupted after the documentation was drafted and resumed in a second session. The progress file listed docs/garmin/personal-api.md as the next step, but the document already existed and was complete. Nothing was redone.
- **Terminal output.** In the first session, an offline check printed a few categorical values to the session terminal: sleep qualifier keys, weight source type, activity event and split types. None of it went to the repository.
- **Build output regenerated.** apps/api/dist was rewritten at 11:06 on 2026-11-13, during the first session. No source file changed after the task started, so this is build output only. Its cause is not known.
- **Sleep range limit.** The documented limit is 31 days, but a 32-day request was accepted and a 93-day request rejected. The exact limit was not narrowed, so the conservative choice is to use 31 days.
- **Terms.** The Terms and Conditions for local storage are shown only on the key creation page, which requires sign-in. They were not read, and the document marks this as unknown.

## Proposals for later specs
- Have the project lead read the Personal API Terms and Conditions in Garmin Connect and record what they allow for local storage and retention, before the import is designed.
- Revisit ADR-0004 (manual exports) in light of the Personal API. The account's whole history fits in about ten requests: one daily summaries v2 call, eight sleep calls and one activity page.
- If a longer sleep range per call matters, one later probe can narrow the true limit between 32 and 92 days.
- Key expiry (30 to 365 days) needs a renewal reminder in the product.

## Open questions
- What do the Garmin Terms say about keeping the data locally and for how long?
- Should the import read daily summaries v2 alone for daily metrics, or the dedicated resources as well?
- Body composition was null on every entry because the weights are manual. Is a scale expected later, or is weight alone enough?
