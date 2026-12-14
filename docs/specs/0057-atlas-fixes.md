Task 0057 — Atlas fixes: empty day list, XP line wording, long details

Mode: direct implementation. Small task.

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
- Version 0.7.0 runs on the Raspberry Pi with Atlas. With real data, on a day without routines, the Atlas day list shows "Nothing to do, to watch or done today" one word per line: the empty message sits in a narrow column of the list's grid instead of spanning the list.
- Report 0056 proposed two small fixes, approved here.
- Read: features/today/atlas (AtlasDayList, atlas-day-list and its styles and tests), ui/GroupedList, features/milestones/character-view, the preview demo data.
- Data safety: never write to lifeos; check the printed target before any writing command; never open or print .env; never query port 4000.

Part A — Empty day list
1. When the Atlas day list has no line, its message spans the full width of the list on one line (wrapping only as normal text would at 390 px), aligned with the list header. Keep the header ("Monday · nothing to do") and "All routines".
2. Under the message, a quiet link "Plan a routine" opening the routine form, so an empty day still offers the next step.
3. Tests for the empty state at 1167, 703 and 358 px (the message is one block spanning the list, not inside a grid column).
4. Reproduce it live: a day of the preview data with no routine and nothing left in the day list (or a scratch day built for the check), screenshots at 1920 and 390.

Part B — XP line
On the Character page, the progress line reads "<n> XP to Character level <next>".

Part C — Long details in the day list
In the aligned layout, the progress track of a watched line keeps its place on the first line: a long detail text is shortened with an ellipsis and its full text is available on hover and to screen readers. Test at 1000 px with the longest demo detail.

Acceptance criteria
1. The empty message spans the list on one line at 1920 and 1440, with "Plan a routine"; tests at the three widths.
2. The XP line says "Character level".
3. No watched line pushes its track onto a second line at 1000 px.
4. Build, lint, format:check, test and test:integration pass.

Out of scope
- Any other change; any version change.

Save this spec verbatim in docs/specs/0057-atlas-fixes.md, write a short report in docs/reports/0057-atlas-fixes.md, and print it at the end.

Correction 1 — Task 0057

The standing rules of Task 0057 apply.

1. Stacked layout. Apply the Part C rule to the stacked layout too: the detail stays on one line, its text is cut with an ellipsis, and the progress track keeps its place on the first line. The full text stays in the title and in the text content. The folded (mobile) layout keeps wrapping. Test at 703 px with the longest demo detail.
2. New routine form. "Choose at least one day." appears only after a first save attempt, or once the user has removed the last selected day. It never appears when the form opens. Test the three cases.

Verification: run only the tests of the modules you touch, then the full suites once. Screenshots: day list with a 1440 px window (default theme), and the new routine form just opened at 1920.

Append a "Correction 1" section to docs/reports/0057-atlas-fixes.md and print that section at the end.
