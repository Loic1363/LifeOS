Task 0021 — Body, Drinks and calendar polish, vocabulary follow-ups

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (layouts, components, calculations, tests).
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
- Report 0020 (vocabulary) is accepted. The project lead applied its migration to lifeos.
- The project lead reviewed the area pages. Sleep is the reference: it fits in one screen at 1920 × 1080, figures on top, charts below, no scrolling. Heart and Social stay as they are. This task fixes Body, Drinks and the calendar, and closes the open questions of Report 0020.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ADR-0011, ADR-0013, ADR-0017, ADR-0018, ADR-0019, ADR-0020, ADR-0022, docs/reports/0017-today-direction-a.md, docs/reports/0020-vocabulary.md, and the Body, Drinks, Sleep, calendar and vocabulary code in apps/api, apps/web and packages/contracts.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only if one is needed; apply them to lifeos_test. Seed the test database with npm run db:seed -- lifeos_test.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000: ask first. Run your own instances on API port 4100 and web port 5174 against lifeos_test.

Part A — Body
1. The weight chart opens on "All" every time the page loads, including after a reload. The other ranges stay available; the choice is not remembered.
2. The chart takes the full width of the content, and grows taller so that the page fits one screen at 1920 × 1080, like Sleep.
3. The status block ("Catching up", current pace, needed pace, projected arrival, remaining, corridor today) moves under the chart as one horizontal strip: the status in front, then the five figures, divided by hairlines like the KPI strip of Today. At 390 px it stacks two by two.
4. The header delta ("−0.4 kg since Fri 13 Nov") becomes plain text with DeltaText: no badge.

Part B — Drinks
1. Alignment: the right column is organised in three rows, one per chart of the left column, each row holding two cards whose combined height matches its chart. Card edges line up with chart edges. Only one heading per column at the top, on the same baseline; the stray "Sugary drinks" heading disappears.
2. Row 1, beside "Alcoholic drinks per week": the alcohol-free timer of Today (same component and rules as ADR-0019, compact size), and "Alcohol this month".
3. Row 2, beside "Alcohol-free days per week": "Alcohol-free days this month", and a new "Impact on weight" card (Part B 5).
4. Row 3, beside "Alcohol energy per week": "Alcohol energy this month" and "Sugary drinks this month". The "Beer since 1 Jan" card is removed; its idea moves into the impact card.
5. "Impact on weight", computed in the API domain, using the kcal-to-kg factor already in the code:
   - "Alcohol this month: 0.3 kg" (alcoholic kcal of the month so far converted to kg);
   - "Without it: −1.2 kg instead of −0.9 kg", where −0.9 is the real weight change of the month (first weigh-in of the month, or the last one before it, to the latest weigh-in). Shown only when there are two weigh-ins to compare; otherwise this line is absent;
   - "At this pace: +0.4 kg next month", from the average daily alcoholic kcal of the last 28 days, times the days of next month, converted to kg. Absent when fewer than 7 logged days exist in those 28 days.
   Figures use one decimal. Plain text, no badge; the number only takes green or red when it means something.
6. Remove every badge of the page ("+11 drinks") in favour of DeltaText, and every explanatory sentence ("Water instead of beer would have saved…").
7. The page fits one screen at 1920 × 1080 if the three charts allow it; report the result. At 390 px the cards follow their chart.

Part C — Calendar: holidays
1. A Belgian holiday shades its whole day column in the Day, Work week and Week views, from the first to the last hour, with a solid neutral tint (new token), distinct from the hatch of free hours. The all-day bar stays.
2. Events of that day are drawn over the shade, unchanged and fully readable.
3. In the Month view the day cell takes the same tint.
4. The shade follows the source switches of ADR-0020: no holiday shade when no visible calendar includes Belgian holidays.

Part D — Vocabulary follow-ups (answers to Report 0020)
1. Removing the last meaning of a word removes the word too. The in-page confirmation says it: "Remove this meaning and the word "work out"?".
2. A sighting can be edited: day, line heard, context note, and the page for a book. The place itself does not change.
3. Book search: results without cover, page count and language are listed after the complete ones, in their original order within each group.
4. Recorded decisions, no change needed: dictionary senses with a French translation stay first; a dictionary sense whose French is rewritten while adding stays "Dictionary".

Acceptance criteria
1. Body opens on "All" after every reload; the chart is full width; the status strip sits under it; no badge in the header; the page fits 1920 × 1080 without scrolling.
2. Drinks: each pair of cards lines up with its chart (report the measured top and bottom edges); the timer, "Impact on weight" and the other cards show as in Part B; no badge and no explanatory sentence remain; the "Sugary drinks" heading is gone.
3. Impact on weight: domain tests cover the month figure, the "without it" line with and without two weigh-ins, the projection with and without enough logged days, month boundaries and a month with no alcohol.
4. Calendar: Armistice Day shades Wednesday 11 November 2026 in the Week view with an event drawn over it; the shade disappears when Belgian holidays are switched off on every visible calendar; the month cell is tinted.
5. Vocabulary: last-meaning removal, sighting edit and book result order work and are tested.
6. Build, lint, format:check, test and test:integration pass; the report gives real counts.
7. Screenshots in docs/reports/0021-polish/: body-1920.png, body-390.png, drinks-1920.png, drinks-alignment.png (the edges marked), drinks-390.png, calendar-holiday-week-1920.png, calendar-holiday-month-1920.png, sighting-edit.png.

Out of scope
- Chart insight sentences (next task).
- Sleep, Heart, Social, Activity and Today, except where a shared component changes; report any visible effect on them.
- Any change to the score, the timer rules or the weight plan.
- Spaced-repetition review.

Save this spec verbatim in docs/specs/0021-polish.md, write the report in docs/reports/0021-polish.md, and print the full report at the end.

---

Plan approval, received verbatim

Plan 0021 approved, with these answers.

1. Keep Water and Coffee as a full-width "Last 30 days" section under the three rows. The first screen holds the three charts and six cards; scrolling to reach Water and Coffee is acceptable.
2. Three equal charts on Drinks, so the three rows fit one screen at 1920 × 1080.
3. Body: a fixed tall height from 1600 px wide, tuned by measurement, as Sleep does. No window-height behaviour.
4. Correct, with one limit: the last weigh-in before the month is used only if it is at most 30 days before the first day of the month. Otherwise the "Without it" line is absent. Cover it in the domain tests.
5. Correct: divide by the logged days among the last 28 days, with the 7 logged days minimum of Part B 5.
6. Missing all three (cover, page count and language) moves a result after the complete ones.
7. Leave lastAlcoholicDrink and beerSinceNewYear in the API and list their removal under "Proposals for later specs".

Also confirmed: the Body strip as one sheet with the status first, "Last 12 weeks" and "This month" as column headings, the compact timer size, the DeltaText option of KpiCard used on Drinks only, the alcohol-weight-impact domain module with rounding before subtraction, red only for a projection above 0.0 kg, the holiday token with the free-hour hatch skipped on holiday columns, PUT /api/learning/vocabulary/sightings/:id, the stable partition for book results, and the eight phases with the progress file.

Proceed.
