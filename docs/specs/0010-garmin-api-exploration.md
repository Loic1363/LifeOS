# Task 0010 — Garmin Personal API exploration

## Mode
Direct implementation. Investigation only: no application code, no dependency, no change to the API or the web app.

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
Report 0009 is accepted. ADR-0004 chose manual Garmin exports because no official personal access existed. Garmin now offers a Personal API: a key created by the account owner in Garmin Connect is exchanged for an access token valid 24 hours (POST https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token with the header "Authorization: ApiKey <key>"). Documentation: https://developer.garmin.com/gc-developer-program/personal/ (FAQ and Swagger docs) and Garmin's Python sample repository for the Personal API on GitHub.

Before any design, the architect needs facts about what this API really returns for this account. The key is in the root .env as GARMIN_PERSONAL_API_KEY.

## Security
- The key and every access token are secrets: never print, log, store or write them anywhere, including the report, the documents and temporary files inside the repository. Read the key from .env programmatically.
- Read-only: only GET requests to data endpoints, plus the token request. Never call an endpoint that writes, deletes or changes anything on the Garmin account.
- Raw responses contain personal health data: keep them outside the repository, in a temporary folder deleted at the end. The repository receives field names, types and structure only, never real values, except the dates of the oldest and newest available records.
- Stay well within any rate limit you find; at most 60 requests in total.
- If GARMIN_PERSONAL_API_KEY is missing or the token request fails, report it with the HTTP status and stop.

## Part A — Read the documentation
From the FAQ, the Swagger docs and the Python sample: base URL, authentication, every resource available to personal keys, query parameters (time ranges, maximum range per request, pagination), rate limits, and the terms that apply to storing the data locally.

## Part B — Probe the account
For each health and activity resource, request a recent short range, then probe how far back data is available (for example 7 days, 3 months, 1 year and 2 years ago). Answer, with evidence:
1. Is a sleep score available, under which resource and field name, with which range of values? Also sleep duration and stages.
2. Daily steps, resting heart rate, heart rate summaries, stress and Body Battery: resource and field names.
3. Activities: list format, how a run is identified, distance, duration, pace, heart rate fields, and how its .FIT file is obtained.
4. Weight or body composition, if any.
5. The oldest date available for each resource, and the maximum range per request.
6. Time zones: how dates and times are expressed, and how a day is defined.
7. Identifiers usable to avoid importing the same record twice.
8. Rate limits observed or documented.

## Part C — Document
Create docs/garmin/personal-api.md: the findings of Parts A and B as reference documentation for the import design, with one section per resource (endpoint, parameters, fields with types and meaning, identifiers, history depth), plus authentication, limits and terms. No secret and no personal value in it.

## Acceptance criteria
- [ ] No key, token or personal health value appears in the repository, the report or the output; checked with a search for the key's first characters done in memory only.
- [ ] The temporary folder with raw responses is deleted; reported.
- [ ] docs/garmin/personal-api.md answers the eight questions of Part B, each marked "confirmed by probe", "documented only" or "not available".
- [ ] Number of requests made reported.
- [ ] No Git command, no dependency, no application code, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Any import code, data model, ADR, UI. The status card headline change is kept for the next task.

## Final instruction
Save this specification verbatim as docs/specs/0010-garmin-api-exploration.md and your report as docs/reports/0010-garmin-api-exploration.md (Report 0010 — Garmin Personal API exploration: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.
