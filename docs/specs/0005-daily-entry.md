# Task 0005 — Daily entry panel and Today view

## Mode
Plan first. Read the files listed in Context and look at the inspiration images, then present and stop:
1. Your choices as a numbered list, one decision per item: screens and their layout, components (new and reused), data layer and caching, autosave flow, error display, formatting rules, phases, tests, screenshots.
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
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number), updated at the end of each phase: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.

## Context
Report 0004 is accepted. Read first: docs/architecture.md, docs/design/visual-reference.md, docs/decisions/ (especially ADR-0007, ADR-0008, ADR-0009), the specs and reports 0003 and 0004, and the images in docs/design/inspiration/.

The core promise of LifeOS is a complete daily log in under 30 seconds. This task builds that entry flow and the first real screen. Beauty remains the first priority: every choice must be justifiable against the inspiration images. Reuse the design system; extend it only through the style layer and the style guide.

## Allowed dependencies
@tanstack/react-query in apps/web. Current stable, pinned exactly. Nothing else.

## Part A — API follow-ups from Report 0004
- A global exception filter: every error answers in the ApiErrorResponse shape, with the codes validation_failed (400), not_found (404, unknown route) and internal_error (500, generic message, details only in the server log). Tests for each.
- A db:reset root script that drops and recreates the development database and applies the migrations, with a confirmation prompt.
- README: one line stating that test:integration creates and uses <database>_test on the same database service.

## Part B — Data layer (apps/web/src/data)
- A Vite development proxy from /api to the API.
- A typed API client built on packages/contracts: every response is parsed with its schema; every error body is parsed as ApiErrorResponse and surfaced as a typed error carrying its field issues.
- Server state through @tanstack/react-query: day, day summaries, streak, goals, week progress, default day. A saved day updates the cached day, the summaries, the streak and the week progress.

## Part C — Today view (route "/")
Layout inspired by the reference shell and the KPI cards of kpi-appointments.png and kpi-board.jpg.
- Header: the date as "Wed 11 Nov", a joined pill group to go to the previous day, back to "Today" and to the next day (disabled on today), a compact date field to jump to any past day, and the black primary button "Log day" on the right. The initial day comes from GET /api/days/default.
- KPI row: weight of the day with the change since the last earlier weight; alcohol units of the ISO week against the weekly limit (or "No limit set"); current and longest streak; mood and energy of the day. Positive and negative deltas use the existing delta badges. For alcohol, below the limit is positive, above is negative.
- Day cards: one EntryCard per area with today's values (body: weight; drinks: totals per type; social: evening description and times, with "ends next day" when relevant; mood and energy shown on a neutral card). An area without data shows the hatched surface with "Not logged". Sleep, activity and heart show the hatched surface with "Garmin data comes later".
- The selected area in the sidebar does nothing yet.

## Part D — Entry panel
- Opens from "Log day" (and from any day card) as a right-side panel over the page on wide screens, in the spirit of the detail panel of kpi-appointments.png; full screen on narrow screens. Closes with a close button and Escape; focus is trapped inside while open and returns to the trigger on close.
- Top: the day being edited, with previous and next arrows; future days are not reachable.
- Sections in this order, each headed by its area glyph and name: Body (weight in kg, two decimals, empty allowed), Drinks, Evening, Mood and energy, Memo.
- Drinks: one counter row per drink type, in the order water, coffee, soda, beer, wine, spirits, with minus and plus buttons and the quantity between them. Types with several sizes show size chips (beer 50 / 33 / 25 cl, soda 33 / 25 cl); the default size is preselected. Each size has its own count. Alcoholic types show their ABV as a small editable value that applies to the next servings added; servings with different ABVs are shown as separate lines. The panel groups identical servings (same type, size and ABV) into one counter, and sends them grouped.
- Evening: a yes/no segmented control. On yes, a description field (required, 120 characters) and optional start and end times. When the end is earlier than the start, the panel shows "ends next day" and sends endsNextDay true.
- Mood and energy: two segmented controls from 1 to 5, with labels "Mood" and "Energy". Selecting the active value again clears it.
- Memo: a multi-line field, 2000 characters, with a counter near the limit.
- Autosave: every change saves the whole day with PUT after a short pause (propose the delay); a status in the panel shows "Saving…", "Saved" or "Couldn't save" with a retry. Field errors from the API appear under the field concerned. Nothing is lost when the panel closes while saving.
- Keyboard: every control is reachable and usable with the keyboard; plus and minus also respond to the + and - keys when their row is focused.
- Target: a typical day (weight, three beers, two coffees, evening yes with a description, mood, energy) must be enterable in at most 15 interactions after opening the panel. Count them in the report.

## Part E — Formatting (style layer, with tests)
- Volumes: under 1000 ml in centilitres ("25 cl", "83 cl"); from 1000 ml in litres with up to two decimals and no trailing zeros ("1 L", "1.5 L", "1.33 L").
- Alcohol units: one decimal ("8.6 units", "1 unit").
- Weight: two decimals at most, no trailing zeros ("82.45 kg", "82.1 kg").
- Coffee: "1 cup", "2 cups".

## Part F — Glyph fidelity
The area glyphs look paler than in the reference, and the activity dumbbell is too thin at 16 px. Make the duotone second tone stronger through a style-layer token if Solar allows it, and choose a sturdier dumbbell if one exists. Report a before and after close-up of the sidebar at device scale factor 2.

## Part G — Style guide
Add every new component and state to the style guide.

## ADR to record verbatim
docs/decisions/ADR-0010-web-data-and-entry.md:
--- BEGIN ADR-0010 ---
# ADR-0010 — Web data access and daily entry

Status: Accepted

## Context
The daily log must be complete in under 30 seconds, corrections to past days are common, and the web app must never disagree with the API about the shape of the data.

## Decision
The web app reads and writes through a typed client in its data layer that parses every response with the schemas of packages/contracts. Server state is managed with TanStack Query. Daily entry happens in a side panel over the Today view, full screen on narrow screens. Every change is saved automatically by replacing the whole day after a short pause, with a visible save status and field errors shown where they belong. Drinks are entered with per-type counters and size chips; identical servings are grouped. Volume, unit and weight formatting lives in the style layer.

## Consequences
There is no save button and no unsaved state to manage. The API receives more writes, each one idempotent. The panel is the single place where a day is edited, for today and for past days.
--- END ADR-0010 ---

## Acceptance criteria
- [ ] Plan approved before implementation; the progress file is maintained during the work and deleted at the end.
- [ ] npm run build, lint, format:check, test and test:integration succeed; test counts reported.
- [ ] The typical day is enterable in at most 15 interactions after opening the panel (counted and listed).
- [ ] Autosave verified against the running API: values reload identically after a page refresh; an invalid value shows its error under the field; stopping the API shows "Couldn't save" and retry works once it is back.
- [ ] Every error from the API, including 404 and 500, has the ApiErrorResponse shape (tests).
- [ ] Formatting rules of Part E covered by tests.
- [ ] Screenshots, stored next to the report: "/" at 1440×900 with an empty day and with a filled day; the panel open at 1440×900 with a filled day; "/" and the panel at 390×844; the sidebar close-up before and after Part F.
- [ ] Style guide updated; the style-literal guard still passes.
- [ ] ADR-0010 matches its text exactly.
- [ ] No comments in hand-written files, no Git command, no dependency outside the allowed list, no instruction file addressed to development tools, no file mentioning the tools used to produce the code.

## Out of scope
Charts, Garmin data, goals editing screen, calendar view, area pages, dark theme, deployment.

## Final instruction
Save this specification verbatim as docs/specs/0005-daily-entry.md (with any correction or plan approval appended verbatim) and your report as docs/reports/0005-daily-entry.md (Report 0005 — Daily entry panel and Today view: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

---

## Plan approval, received verbatim

Plan approved with the following answers.

1. Weight badge: with a weight goal, a change towards it is positive and away from it is negative, the arrow following the real direction; without a goal, the badge is neutral.
2. Evening "Yes" without a description: hold the evening back until the description is non-empty, show "Add a description to save the evening" under the field, and keep saving the rest of the day.
3. No dimming behind the panel on wide screens, as in kpi-appointments.png. A click outside closes the panel and flushes pending changes. The scrim stays for narrow screens only.
4. Accepted: between midnight and 05:00 the latest reachable day is the API's default day. No contract change. Record it under Deviations.

Proceed phase by phase, keeping docs/reports/0005-progress.md up to date, then verify, write the report, and print it in full.
