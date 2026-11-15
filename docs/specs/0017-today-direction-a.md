Task 0017 — Today direction A and alcohol-free timer

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (data model, endpoints, modules, components, tokens, migration, tests).
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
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

Context
- Report 0016 (calendar) is accepted.
- Design exploration 01 is done. The project lead chose direction A, "One sheet". This task builds it, with the alcohol-free timer and a shorter "This week" section. It is not the full redesign; a deeper visual pass comes in a later task.
- Read: docs/architecture.md, docs/visual-reference.md, docs/design/explorations/01-today/README.md, docs/design/explorations/01-today/direction-a.png, direction-a-mobile.png, direction-a-detail.png, docs/decisions/ADR-0009, ADR-0013, ADR-0014, ADR-0016, ADR-0017, ADR-0018, docs/specs/0015-alcohol-in-drinks.md, docs/reports/0015-alcohol-in-drinks.md, docs/specs/0016-calendar.md, docs/reports/0016-calendar.md, and the current Today feature, daily log entry panel and drink serving code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate.
- The project lead may be running npm run dev:api and npm run dev:web. Ask before stopping anything; when told "Stop it for me", stop only that process tree. Run your own instances on API port 4100 and web port 5174 against lifeos_test.
- direction-a.png was drawn from the 0015 screenshot, so its sidebar lacks the Calendars group added in 0016. Keep the current sidebar with its Calendars group exactly as it is.

Part A — Time of alcoholic drinks
1. Every alcoholic drink gets an instant (a date and time in Europe/Brussels). Water, coffee, soda and other non-alcoholic drinks are unchanged.
2. When an alcoholic drink is added with "+" on today's log, its instant is the current time, recorded automatically.
3. In the entry panel, each alcoholic tile with a quantity above zero shows "Last drink at HH:MM". It is editable through a 24-hour time field built in the ui layer (HH:MM, 00:00 to 23:59, validated, independent of the browser's locale and of the native time input). Editing it changes the instant of the latest drink of that type on that day.
4. Removing a drink with "−" removes the most recent one of that type on that day, so the previous instant becomes the latest again.
5. Drinks without a recorded instant (all existing data, and drinks added on a past day) use a fallback: the end of that day's evening if one is recorded (an evening ending after midnight lands on the next calendar day), otherwise the end of that day (24:00, Europe/Brussels). The fallback is computed, never written to the database.
6. Present the storage in your plan (a column on the existing serving, a new table of drink events, or another option), with its migration and its effect on ADR-0009 quantities. The plan must keep every existing serving and quantity intact.

Part B — Alcohol-free timer (domain and API)
1. In the API domain, compute from the instants of all alcoholic drinks (recorded or fallback):
   - currentStretchStart: the instant of the latest alcoholic drink;
   - longestStretch: the longest gap between two consecutive alcoholic drinks, or the current stretch if it is longer, with its start and end instants. A current stretch that holds the record has no end.
2. If no alcoholic drink exists at all, return a "no data" state; the page then shows "No drink logged yet" in place of the figures.
3. Expose it through one endpoint under the existing API structure, with a zod contract in packages/contracts. The web app computes the elapsed time live from currentStretchStart; the server never streams.
4. Display format, in the domain of the web app (pure function, tested): always three units, dropping the smallest as the stretch grows.
   - under 1 day: "5 h 12 min 08 s" (minutes and seconds on two digits);
   - from 1 day to under 1 calendar month: "3 d 4 h 12 min";
   - from 1 calendar month: "2 mo 3 d 4 h".
   Months and days are calendar-based in Europe/Brussels, including daylight-saving changes.
5. The longest stretch reads "Longest stretch 18 d 4 h" (two largest units) with its dates on the right: "6 to 24 Oct", or "since 6 Oct" while it is still going.

Part C — Today in direction A
1. Rebuild the top of Today as direction-a.png and direction-a-detail.png show: one white sheet divided by hairlines, holding the evolution score, its three pillars, its history line, the six KPIs and a right column with, from top to bottom, the alcohol-free timer, the next milestone and the records. Use only existing data. If a record shown in the image has no data source yet, propose in your plan whether to compute it in the API domain or to leave it out.
2. Take every measure from the README of direction A: Onest only, weights 400/500/600; score 132 px, timer 48 px, KPI figures 30 px, section titles 16 px, text 14 px, notes 13 px; sheet padding 40 to 48 px; 8 px spacing base; radius 14 px on the sheet and 8 px on controls and day cards; vertical KPI hairlines stopping short of the edges. Express all of them as design tokens. Use the colours of the README only where existing tokens do not already match; report any new token.
3. Deltas are plain text. Only the number takes a colour, green or red, and only when it means something. No badge remains on the page.
4. "Learning, not tracked yet" and "Mood and energy, not logged" use the hatching of the calendar.
5. Numbers in text use proportional figures. Tabular figures only where digits change in place (the timer).
6. The timer has fixed-width slots for each unit, so nothing shifts when a digit changes. The units (h, min, s, d, mo) are smaller and muted, as in the image.
7. Motion, all removed under prefers-reduced-motion except the timer updates themselves:
   - timer: the seconds change in place with no animation; when minutes or hours change, the changed digits cross-fade in 150 ms;
   - first visit of the day: the pillar bars and goal bars grow from zero in 400 ms (ease-out, 60 ms apart) and the history line draws left to right in 600 ms; later visits the same day show the page at rest (remember the last visit day in browser storage, wrapped in try/catch);
   - changing day: figures cross-fade in 120 ms;
   - hovering or focusing a pillar shows its criteria in a small panel that fades in over 120 ms.
8. The week section, the running chart and the day cards keep their content and order, without the outer cards, as in direction-a.png.
9. Mobile at 390 px follows direction-a-mobile.png.

Part D — "This week", short
Each block shows one main figure and one short line, and nothing else. Remove the "111.5 → 101 → 80 kg" chain, the percentage and every explanatory sentence.
| Block | Main figure | Line under the bar |
| Weight journey | "10.5 kg lost of 31.5" (lost and total of the weight plan, one decimal) | "21 kg to go" |
| Running this week | "11.9 of 20 km" | "2 runs" ("1 run" when singular) |
| Alcohol this week | "3 of 7 max" | "4 of 5 alcohol-free days" (days elapsed this week) |
| Alcohol energy | "426 kcal" | "≈ 0.06 kg" |
The section heading stays "This week" with "Mon–Fri" (or the elapsed range) as its only subtitle.

Part E — Documentation
1. Record ADR-0019 below verbatim.
2. Update docs/visual-reference.md: the Today layout follows direction A (one sheet, hairlines, the size scale of Part C, no badges, plain-text deltas, hatching for missing data, proportional figures except changing digits). Reference docs/design/explorations/01-today/direction-a.png as the target.
3. Update docs/architecture.md if a module or endpoint is added.

ADR to record verbatim

--- BEGIN ADR-0019 ---
ADR-0019 — Alcohol-free timer and drink time

Status
Accepted.

Context
The Today page shows how long the user has gone without alcohol, live to the second, and the longest such stretch. Until now a drink only belonged to a calendar day (ADR-0009), so no stretch could be measured in hours. Existing records have no time and must keep working.

Decision
Every alcoholic drink has an instant in Europe/Brussels. Adding one to today's log records the current time automatically; the latest instant of each alcoholic type on a day can be edited as a 24-hour time. Removing a drink removes the most recent one of that type on that day. A drink without a recorded instant uses a computed fallback: the end of that day's evening if recorded, otherwise the end of the day. The fallback is never stored.
The API domain derives the start of the current stretch (the latest alcoholic drink) and the longest stretch (the longest gap between consecutive alcoholic drinks, or the current one if longer). The web app counts the elapsed time live from that start and shows three units, dropping the smallest as the stretch grows: hours, minutes and seconds; then days, hours and minutes; then months, days and hours. Non-alcoholic drinks have no time.

Consequences
The timer and its record are always consistent with the drinks log, including after a removal. Past days and historical data give approximate stretches until their times are entered. A future drink history, achievements based on stretches, and the score can reuse the same instants.
--- END ADR-0019 ---

Acceptance criteria
1. The migration exists as a file, applies cleanly to lifeos_test, and leaves every existing serving and quantity unchanged. lifeos was not touched.
2. Adding a beer today records the current time; "Last drink at" shows it and accepts an edit in 24-hour format; removing it brings back the previous instant; the timer follows each change without a page reload.
3. Domain tests cover: fallbacks (evening end, evening ending after midnight, end of day), longest stretch including a current record, the no-data state, the three display formats and their boundaries (59 min 59 s, 23 h 59 min 59 s, 1 d, end of a month), and the daylight-saving changes of March and October in Europe/Brussels.
4. Today matches direction-a.png at 1920 × 1080 and direction-a-mobile.png at 390 px, with the current sidebar including its Calendars group. No badge, no outer card around the week section, no hardcoded style value (the style-literal guard passes).
5. "This week" shows exactly the figures and lines of Part D, with no other text.
6. Motion behaves as in Part C 7, and is absent under reduced motion except for the timer counting.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0017-today-direction-a/: today-1920.png, today-390.png, timer-detail@2x.png, entry-panel-last-drink.png, and today-vs-direction-a.png (the screenshot and the target side by side).

Out of scope
- Reference lines on the score history, the stretch line under the timer, calmer day cards, a second typeface, directions B and C.
- Calendar changes (single default calendar, visible delete, month bars, hatch).
- Dark theme, theming, achievements and badges.
- Any change to the score formula.

Save this spec verbatim in docs/specs/0017-today-direction-a.md, write the report in docs/reports/0017-today-direction-a.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0017 approved, with these answers and corrections.

Corrections
A. ADR-0019: keep the format of the earlier ADRs (markdown title "# ADR-0019 — Alcohol-free timer and drink time" and "## Status", "## Context", "## Decision", "## Consequences" headings). The wording inside stays verbatim.
B. drink_time check constraint: a log day D covers [D 05:00, D+1 05:00) in Europe/Brussels (see answer 2), not the calendar day. If a stamp from "+" falls outside the window of the log being edited, record no instant for it and let the fallback apply; report it in the tests.
C. Migration check: copying drink_serving rows read-only into lifeos_test is allowed. Delete the copied rows from lifeos_test once the comparison is done. lifeos stays read-only.

Answers
1. Stop it for me: stop only the API process tree on port 4000. Leave the web server on 5173 running.
2. Yes, a log day runs 05:00 to 05:00. A beer added at 01:30 on the log of the previous day records 01:30 of the next calendar day; an edited time between 00:00 and 04:59 lands on the next calendar day.
3. Yes, the browser stamps at the tap, capped by the API clock.
4. Empty field showing "--:--" until a time is typed. No estimated time shown.
5. One meaning: the weekly target of ADR-0017. Both the KPI and "This week" read "N of <weeklyAlcoholFreeDays> alcohol-free days" (on a Wednesday, "2 of 5").
6. Keep the existing muted token (#5c5c5c). Do not relax the contrast test.
7. Over the max: the number in red ("8 of 7 max"), the bar in ink.
8. Confirmed: keep the 0015 naming for past weeks, with the comparison text removed.
9. Yes, real elapsed hours with calendar days: "24 h 30 min" before "1 d" in October and "1 d" after 23 h in March are both correct. Cover them in tests.

Also confirmed: the plain surface variants for HeroCard, KpiCard and MilestoneCard, DeltaBadge kept for other pages, proportional figures on Today only, style guide samples for each new ui component, docs/design/visual-reference.md as the file to update, and the ten phases with the progress file.

Proceed.
