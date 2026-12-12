Task 0046 — Calendar and routines: month view, two kinds of routine, creation from the calendar

Mode: plan first. Read the files listed in Context, then present and stop:
1. An audit of today's calendar and plans: what exists (data model, states, pages, how a plan reaches the calendar), with screenshots of the current calendar and plans pages at 1920 and 390 px on the preview demo data, and the cause of the reported bug (a routine created by the project lead did not appear in the calendar).
2. Your choices as a numbered list: data model changes and migration, the two kinds of routine and their occurrences, the creation form, the month and week views (layout, what a day cell shows, density, how overflowing days behave, both themes, 390 px), the Routines page, the demo data, tests.
3. If the data model of plans changes, state exactly what changes relative to ADR-0035, so the new ADR can be written at approval.
4. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
- The project lead finds the calendar weak and the plans unintuitive: creating a recurring commitment is unclear, and a routine he created did not show in the calendar. He calls them routines, not plans.
- The calendar serves both looking ahead and looking back.
- Read: docs/architecture.md, ADR-0035 and the plans feature end to end (API, contracts, web, occurrence states planned, done, declined, postponed, missed; auto-validation of runs; home upkeep in Health; coins), the calendar feature end to end (calendars, events, calendar.includes_plans), the Today grouped list (Task 0039), the goals, the preview demo data (Tasks 0042 and 0044), docs/design/ and its inspiration images, docs/ideas.md.
- Data safety: never run a migration or any writing database command against "lifeos". Every writing command prints its target first (Task 0045); check it names lifeos_test, lifeos_preview or your own scratch database. Never open or print .env. Never query port 4000. If the project lead's preview is running, build in a scratch copy as in Task 0045.

Part A — Fix first
1. Find and fix why a created routine may not appear in the calendar. Every occurrence of every active routine appears in the calendar, whatever calendar settings exist, unless the project lead explicitly hides routines.

Part B — Two kinds of routine
1. Fixed days: chosen weekdays (or every day, or every N weeks on chosen days), an optional time, an optional end date.
2. Frequency: N times per week on any days, with no fixed day. Its weekly progress (for example 2 of 3) is visible in the calendar's week and on Today; a done occurrence lands on the day it was done.
3. Both keep the existing states (planned, done, declined, postponed, missed), auto-validation where it exists today (running), coins and the Health share of home upkeep. Existing plans are migrated to the closest kind without loss; report the mapping.

Part C — Creation and editing
1. One form that reads as a sentence: "<name>, every <days> at <time>" or "<name>, <N> times a week". It shows the next five dates it will create before saving.
2. Reachable from the Routines page and from the calendar: clicking a day offers "New event" and "New routine", the routine prefilled with that weekday.
3. Editing a routine changes its future occurrences only; past ones keep their state. Pausing and deleting are available, deleting asks for confirmation and says what happens to past occurrences.

Part D — Calendar views
1. Month view by default, week view as the alternative, no all-day zone. Today is clearly marked; navigation by month or week and a "Today" button.
2. A day cell shows, in a fixed order and with the area colors: routine occurrences with their state, events, outings, workouts and runs done, and the weight of the day if logged. A day with more items than fit shows "+N" that opens the day.
3. Opening a day shows everything of that day, with quick actions on routine occurrences (done, declined, postponed).
4. The design follows the inspiration images and the design tokens; dense but calm; both themes; usable at 390 px (the month view may switch to a compact form there; describe it in the plan).

Part E — Naming, demo data, documentation
1. The interface says "Routines" instead of "Plans" everywhere a person reads it. Code and API names may stay; say in the plan what you keep.
2. The preview demo data gains routines of both kinds with occurrences in every state, a few events and outings, spread over the past and the next weeks.
3. docs/architecture.md and docs/ideas.md (syncing with Google or Outlook calendars) are updated.

Acceptance criteria
1. The reported bug has a found cause, a fix and a test.
2. Both kinds of routine can be created from the Routines page and from a calendar day, with the five-date preview, and appear in the calendar at once.
3. Month and week views show the listed items per day with "+N" overflow and the day panel with quick actions.
4. Existing plans migrate without loss (counts before and after on the preview data).
5. "Routines" wherever a person reads it.
6. Screenshots at 1920 and 390 px in both themes: month view, week view, a day panel, the creation form with its preview, the Routines page, before and after.
7. lifeos untouched (migration level and row counts before and after).
8. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Syncing with outside calendars; the character and milestones; any change to the Today hero.
- Any version change (the release step does it).

Save this spec verbatim in docs/specs/0046-calendar-routines.md, write the report in docs/reports/0046-calendar-routines.md, and print the full report at the end.

Plan approved with the following decisions.

1. Bug: fix all three causes as planned (no folding, routines independent of calendars with one "Routines" filter, frequency routines visible every day of their period). I do not know which case was hit.
2. Flexible home tasks: do not force them onto fixed days. A frequency routine has a period: a week, every N weeks (2 to 4), or a month. "1 time every 2 weeks" and "1 time a month" are valid. Mapping:
   - every N days or weeks with a tolerance, N under 5 days: frequency, round(7 / N) times a week;
   - N from 5 days to 27 days: frequency, 1 time every round(N / 7) weeks (at least 1);
   - N of 28 days or more, and monthly: frequency, 1 time a month.
   Missed lands on the last day of the period. Report the mapping applied to the preview data with counts.
3. Amount goals: keep them as frequencies counted in a unit, as planned.
4. Add a category "Other": confirmed by hand, earns coins like home, and counts in no pillar of the score. Home keeps its Health share.
5. Week view as lists without the hour grid: approved. Each item with a time shows it first; items without time follow. Day and Work week go, their addresses redirect to the week; the day panel replaces the day view.
6. Gym: keep "routine" in the gym feature; the form writes "Gym routine".
7. "Routines" filter remembered per browser, visibly marked when off.
8. Everything else as planned: migration counts, the preview endpoint for the next dates, Today's "To watch" for frequency routines, naming (/routines with /plans redirecting, code and API names kept), demo data, tests, before screenshots moved into docs/reports/0046-calendar-routines/.

ADR to record verbatim

--- BEGIN ADR-0038 ---
# ADR-0038 — Routines: fixed days or frequency, always in the calendar

## Status
Accepted. Supersedes the rhythms and the calendar inclusion of ADR-0035; the rest of ADR-0035 stands.

## Context
Plans were hard to create and could seem absent from the calendar: several plans of a day were folded into one line, a hidden calendar or an unticked option removed them all, and period goals showed on one day only. Four rhythms (weekdays, every N days or weeks with a tolerance, monthly, period goal) were more than the project lead needed to think about. He calls them routines.

## Decision
A routine is either on fixed days (chosen weekdays, every N weeks, an optional time, an optional end date) or a frequency (N times in a period of a week, every N weeks from 2 to 4, or a month, on any days, possibly counted in a unit such as pages or kilometres). Existing plans are converted to the closest form without losing any plan or settled occurrence. Routine occurrences are always listed in the calendar, each by its name; a single "Routines" filter can hide them. A category "Other" holds routines confirmed by hand that count in no pillar of the score. The interface says "Routines"; code, tables and API routes keep the name plan. The five occurrence states, automatic validation, coins, streaks, achievements and the Health share of home upkeep are unchanged.

## Consequences
The tolerance counted from the last done date disappears; flexible tasks become frequencies over a period. calendar.includes_plans is dropped. The calendar loses its hour grid and its Day and Work week views in favour of month and week lists with a day panel. Routines that are not health, learning or home habits no longer distort the score.
--- END ADR-0038 ---

Proceed with implementation, phases as planned, progress file updated after each phase.

Report 0046 accepted. One short correction on the same branch.

1. Today, a frequency routine whose period target is reached: show it once, on the day of the time that reached the target, with its progress (for example "3 of 3"). On the following days of the same period it does not appear on Today. No two lines with the same name on one day.
2. Week view and week strip, a monthly frequency routine in a week that straddles two months: keep one entry per month and name its month after the progress (for example "Fridge, 0 of 1 · Dec" and "Fridge, 0 of 1 · Jan").

Verification for this correction: run only the tests of the modules you touch while working, then the full unit suite once at the end; integration tests only if the API changed. Screenshots: Today and the week view at 1920 px in the default theme, one at 390 px in dark. No other browser, no parallel agents.

Append a short "Correction" section to docs/reports/0046-calendar-routines.md with the results. Print only that section at the end.

Fix one failing web test on branch task/0046-calendar-routines before merge.

The CI fails in apps/web/src/app/files.test.tsx, "Files, the toolbar > gives up on a click elsewhere when the name is unchanged, empty or already refused, the refusal taking the focus back" (line 975): the refused name input is expected to have the focus, but the "Photos" row has it. It fails on GitHub; find out whether it also fails locally, alone and in the full web suite.

1. Find the cause: a real focus bug in the Files toolbar (possibly from shared code changed by Task 0046), or a timing dependence in the test.
2. If it is a real bug, fix the code. If it is timing, make the test wait for the focus properly (no arbitrary sleeps, no longer timeout as the only fix). Do not weaken what the test checks.
3. Run the Files tests ten times in a row, then the full web suite once. Report the results.

Standing rules 1 to 13 of the project apply (no git commands, no comments, no parallel agents, verification budget). Append a short "Correction 2" section to docs/reports/0046-calendar-routines.md and print only that section.
