Task 0039 — Today: replace the day tiles and the plans card with one grouped list

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (what is removed, the list's structure and columns, the classification rules of each group with their thresholds, how duplicates with the top of the page are avoided, actions and links of each line, quiet day and empty groups, tokens, tests).
2. Your questions as a separate numbered list.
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
- Report 0038 (Today exploration) is accepted as an exploration. The project lead rejected the seven directions as whole pages, but chose one element: the grouped list of direction 7 ("To do today", "To watch", "Done"), in docs/design/explorations/06-today-redesign/.
- His decision for Today:
  1. Keep the top of the page exactly as it is: the score with its pillars and history, the alcohol-free timer, the next milestone, the records and the row of key figures. Keep the "This week" section as it is.
  2. Remove the "Today's plans" card and the whole row of coloured "Day" tiles.
  3. Add the grouped list at the bottom of the page, after "This week", across the full width of the content, as the day tiles were.
  4. Only the structure of direction 7's list is taken, not its light look: the list is drawn with the tokens of the active theme, dark in a dark theme, light in a light one, like the rest of Today.
- This task ships with Task 0037 in version 0.3.1.
- Read: the Today page and every component it uses, the plans section and day tiles to be removed, the entry panel, the plans actions, the exploration folder (README, direction 7 and its generator), docs/design/, the style guide and tokens, the plans, drinks, weight, sleep, running, gym, learning and social features.
- Processes and data: same rules as previous tasks. Work on your own ports and a scratch or test database. Never query port 4000, never open or print .env.

Part A — The list
1. Three groups in one sheet, each with a header bar (icon, name, count) tinted with existing theme tokens: "To do today", "To watch", "Done". An empty group is hidden; with nothing at all, one quiet line says so.
2. Every line has the same columns: state mark, name, area chip in the area's color, the main value, a short context, then its actions on the right. Columns align across the three groups.
3. "To do today": open plans due today and overdue, with Done, Another day, Decline and Postpone as today; the sections of the day not logged yet that are prompted daily (weight, drinks, mood and energy; outings and workouts are never prompted, "none" is a valid day); the next upcoming plan as one line with "All plans".
4. "To watch": weekly goals in progress and not reached (gym sessions, running if below its goal, reading or episodes goals), each with what is missing and when the period ends. Write the rule and its thresholds in the plan.
5. "Done": plans done today and period goals reached, then what was logged today (drinks, outing, workout, learning, mood and energy), each with an edit action that opens the entry panel at that section, and Decline or undo where the plans allow it.
6. Nothing in the list repeats what the top of the page or "This week" already shows: no weight value, no sleep score, no alcohol-free time, no next milestone, no weekly alcohol or running totals that are already visible there. The plan lists each candidate line and says why it is kept or left out.
7. A record set today appears as a small chip on the line it belongs to (for example "Longest run" on the run), never as a separate line.

Part B — Removed elements
1. Remove the plans card and the day tiles from Today, with their now unused components if nothing else uses them, and their style guide entries if they become unused.
2. Logging the day stays reachable from "Log day" at the top and from the list's lines.

Part C — Interface
1. Follow the design system; the list sits in the same sheet style as the rest of Today in both themes.
2. On phone, lines fold to two rows; actions stay reachable with the thumb.
3. The list appears in the style guide (Day tiles section replaced or updated) in both themes.
4. Screenshots at 1920 and 390 px, in Default and Default Dark: a busy day, a quiet day, a day with an overdue plan, and after marking a plan done.

Acceptance criteria
1. The plans card and the day tiles are gone; the top of Today and "This week" are unchanged.
2. The grouped list follows the rules of Part A, with tests for each classification rule and for the absence of duplicates with the top of the page.
3. Every plan action and every edit works from the list.
4. Both themes and the phone layout are shown in screenshots; the style guide is updated.
5. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any other change to Today, to the top sheet or to "This week".
- A new theme or a layout setting (a later task).
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0039-today-list.md, write the report in docs/reports/0039-today-list.md, and print the full report at the end.

Plan approved, with the answers below.

Answers
1. Past days: yes, "To do" as the first title, no "To watch" and no next-plan line.
2. A period goal on its last day stays under "To watch" with "Ends today".
3. Declined plans sit under "Done" with their cross and "Undo".
4. Yes: no line for an outing, workout or learning not logged; sleep times and the heart range leave Today. Record in docs/ideas.md under "Later": "Today: optional lines for sleep times and heart range if they are missed."
5. Keep the "Day" heading and the calendar line.
6. Remove the tokens of the removed tiles. If ADR-0030 names any of them explicitly, do not edit it: say so under Deviations, and I will amend it in a later spec.
7. A goal is listed from the first day of its period, even at 0, as you planned.
8. Goals-panel targets: a later spec. Add to docs/ideas.md under "Technical": "A route that measures the week's episodes, pages, outings and new words against the Goals panel targets, so Today can watch them."

Everything else as planned. Proceed with the phases, updating the progress file after each one.

Report 0039 is accepted. Apply these follow-ups in the same task, add a "Follow-ups" section to docs/reports/0039-today-list.md, and print it at the end. The standing rules apply.

1. Observation 1: a declined occurrence is shown on the day it was declined, under "Done" with its cross and "Undo", including an overdue plan whose planned date is later. Change the API rule as needed, with tests in the domain, the controller and the list. The calendar keeps showing it on its own date as today.
2. Phone: your first proposal. A plan line shows "Done" and a "More" menu holding Another day, Decline, Postpone and Start, so that every line keeps two rows at 390 px. The menu is keyboard and screen reader accessible. Desktop keeps every action visible.
3. On the day a watched line carries "Ends today" or "Ends tomorrow", its context leaves out the date.
4. A thin progress track on watched lines, from existing tokens, as direction 7 drew it.

Screenshots at 1920 and 390 px in both themes of the busy day and of a declined overdue plan. Run build, lint, format:check, test and test:integration, and give the real counts.
