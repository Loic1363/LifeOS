Task 0026 — Chart insight sentences on area pages

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (insight rules and priority, metric polarity, where they are computed, endpoint shape, placement in the chart header, the marker on the chart, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status or git diff: none at all.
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
- Report 0025 (day tiles and fixes) is accepted.
- The project lead likes the Sleep page because it fits one screen, but a chart alone does not say what is notable. Example: last night's sleep score is the best in many nights, with nothing on the page saying so. He wants one short sentence per chart that states the most notable fact, inside the chart's own space, never adding height or scrolling.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0011, ADR-0013, ADR-0016, ADR-0017, ADR-0023, ADR-0025, docs/reports/0021 to 0025, and the area pages (Body, Sleep, Activity, Heart, Drinks, Social, Learning, Gym), their charts and their endpoints in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. No migration is expected; if one becomes necessary, stop and ask. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Insight rules (API domain, ADR-0027)
1. One pure domain module computes, for a series of values per period (night, day or week), the single most notable fact, by this priority:
   1. Record: the latest value is the best (or the worst) since N periods, with N at least 7 for days and nights, at least 4 for weeks. Example: "79 last night, your best in 15 nights". "Since N" counts back to the last value at least as good (or as bad).
   2. Streak: the latest 3 or more periods are all on the good (or bad) side of the 30-period average. Example: "5 nights above your average in a row".
   3. Week: the current or last complete week is the best (or worst) since N weeks, N at least 4. Example: "Your best week in 6 weeks".
   4. Otherwise: "In line with your 30-night average (60)", or the equivalent wording.
   When a good and a bad fact share a priority, the more extreme one wins (larger N); report the tie rule.
2. Each metric has a polarity: higher is better (sleep score, sleep duration within a sane range, deep sleep, steps, running distance, gym volume, alcohol-free days, outings, episodes, pages), lower is better (resting heart rate, alcoholic drinks, alcohol energy, sugary drinks), or toward a target (weight, judged against the weight plan of ADR-0011 and ADR-0013). List the polarity of every chart in the plan.
3. Missing periods are skipped, never counted as zero, except where a missing day truly means zero (drinks on a logged day). Fewer than 7 values gives no sentence.
4. Wording: factual, short (at most about 60 characters), English, no exclamation mark, no emoji, no judgement words. Bad news is stated as neutrally as good news ("58, your lowest in 20 nights").

Part B — Delivery
1. Propose in the plan whether insights travel inside each area endpoint or through one endpoint per page; the web never computes the rules.
2. Every chart of every area page gets its sentence: Body (weight), Sleep (score per night, duration by stage), Activity, Heart, Drinks (its three weekly charts and the water and coffee charts), Social, Learning, Gym (weekly volume of the selected exercise). List each chart and its period in the plan.
3. Today is out of scope.

Part C — Display
1. The sentence sits in the chart header, on the same line as the chart title, aligned right, in the muted text style, with only its number in ink or in the positive or negative colour when the fact is good or bad. It never wraps the header to a second line at 1920 and 1366 px; at 390 px it may move under the title.
2. The period the sentence is about gets a small marker on the chart: a short tick above the bar or a ring on the point, in ink, no tooltip needed. The marker uses tokens only.
3. No chart, card or page grows in height because of the sentence; report the measured heights before and after for every area page at 1920 × 1080.

Part D — Small follow-up from Report 0025
1. The Social day tile on Today shows at most two lines of outing text; the rest is cut with an ellipsis and available in the tooltip and the accessible name, so the day row keeps its height.

ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0027 ---
ADR-0027 — Chart insight sentences

Status
Accepted.

Context
Area pages show charts without saying what is notable in them, so a record night or a bad week has to be spotted by eye. The pages fit one screen and must keep doing so.

Decision
Each chart of an area page shows one short factual sentence in its header, computed in the API domain from the chart's own series, with one marker on the period it is about. The sentence is the most notable fact by priority: a record since at least seven days or nights (four weeks), then a streak of three periods on one side of the thirty-period average, then a record week, otherwise the comparison with the average. Each metric has a polarity: higher is better, lower is better, or toward the weight plan. Good and bad facts are stated in the same neutral tone; missing periods are skipped; fewer than seven values give no sentence. The sentence never adds height to the page.

Consequences
The notable fact of every chart can be read without studying it. The same rules can later feed Today, notifications or achievements. Tuning a threshold changes every sentence at once, from one module.
--- END ADR-0027 ---

Acceptance criteria
1. Domain tests cover each rule, its thresholds (6 and 7 nights, 3 and 4 weeks), the priority, the tie rule, each polarity including the weight plan, missing periods, fewer than seven values, and the wording length.
2. Every chart listed in the plan shows a sentence and a marker with the demo data; a series built to trigger each rule shows the expected sentence (report a table: chart, series, sentence).
3. No area page grows in height at 1920 × 1080 (table of heights before and after); no header wraps at 1920 and 1366 px.
4. The Social day tile keeps its height with a long outing description.
5. Build, lint, format:check, test and test:integration pass; the report gives real counts.
6. Screenshots in docs/reports/0026-chart-insights/: sleep-1920.png, body-1920.png, activity-1920.png, heart-1920.png, drinks-1920.png, gym-1920.png, sleep-390.png, and insight-detail.png (one chart header and its marker at 2×).

Out of scope
- Today, notifications, achievements.
- Any change to the charts themselves other than the marker.

Save this spec verbatim in docs/specs/0026-chart-insights.md, write the report in docs/reports/0026-chart-insights.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0026 approved, with these answers and one ADR wording change.

ADR-0027 wording change (record this version verbatim)
In the Decision paragraph, replace "computed in the API domain from the chart's own series," with "computed in the API domain from the history of the chart's metric, up to one year back, even when the chart shows a shorter window,". Everything else in ADR-0027 stays as in the spec. Save the spec itself unchanged, with this approval appended.

Answers
1. Stop it for me: stop only the tree rooted at PID 31576. Leave the web server on 5173 running. Measure the heights before any code change, as planned.
2. Option a: nothing on Social and Learning in this task. Add to docs/ideas.md under "Later": "Outings per week chart on Social" and "Episodes and pages per week chart on Learning", each with its insight sentence.
3. Agreed: stress lower is better, Body Battery on its highest value higher is better, water higher is better, coffee neutral (ink only).
4. Agreed: a period in progress only gives facts more data cannot undo; otherwise the sentence is about the last finished period.
5. Records and the week rule may read up to one year back (365 days or nights, 52 weeks), whatever the chart window. The marker is drawn only when the period is visible on the chart.
6. Agreed: the weight streak is judged against the corridor when a plan exists.
7. Sleep duration: skip nights under 3 h or over 12 h as recording faults, and cap the rest at 9 h, so any night of 9 h or more counts as 9 h and an equal value stops the count as usual.

Also confirmed: the rules, thresholds and tie rule of choice 1, the wording rules ("best" only for a good record, direction words otherwise, never "worst", 60 characters at most, tested), the 5 % band of the average rule, the 14 charts and their periods of choice 3, the missing and zero rules, the domain folder and the server-side formats, GET /api/insights/:area?date= with chart identifiers and windows in packages/contracts, the sentence in the ChartFrame caption without added height, tick and ring markers with three new size tokens, the Social tile clamp with its tooltip and accessible name and a width cap token, the documents you listed, and the seven phases with the progress file.

Proceed.
