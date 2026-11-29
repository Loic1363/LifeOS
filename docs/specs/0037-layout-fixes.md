Task 0037 — Layout fixes: Files full page, style guide navigation, one spelling, plans in the month view

Mode: direct implementation.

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
- Reports 0036, 0038 and 0039 and their follow-ups are accepted; version 0.3.0 is released. This task ships with Task 0039 in version 0.3.1.
- The project lead found three layout problems while using LifeOS on the desktop, and the month view of the calendar must treat plans like the week view does.
- Read: docs/architecture.md, the app layout (AppLayout, the top bar, the sidebar), the Files feature (the explorer and its page), the style guide page and its section navigation, the calendar month view and the week view's plans line from Task 0036, the style layer and its tokens, docs/ideas.md.
- Processes and data: same rules as previous tasks. Work on your own ports and lifeos_test. Never query port 4000, never open or print .env.

Part A — Files takes the whole page
1. On desktop, the explorer currently sits inside a framed card with a margin around it, so a large part of the page is lost. The explorer must fill the whole content area: from just below the top bar to the bottom of the window, and from the sidebar to the right edge, with no outer margin, no outer border and no outer rounded corners, like a native file explorer.
2. Its inner structure stays as it is (address bar, toolbar, navigation pane, file table, preview pane, status bar), with its inner dividers. The file table and the navigation pane scroll inside the explorer; the page itself does not scroll; the status bar stays at the bottom.
3. The phone layout keeps working; take the same full-width approach there if it does not degrade it.
4. Update the "Files on desktop" entry of docs/ideas.md to say what this task did and what remains.

Part B — The style guide navigation stays fully visible
1. The section list (Colors, Typography, Spacing and radii…) follows the page when scrolling, but it sticks too high: its first items slide under the top bar and become unreachable, so the user must scroll back to the top to choose them. It must stick just below the top bar, with the same spacing as at the top of the page, so that every item stays visible and clickable from any section and any scroll position.
2. If the list is taller than the window, it scrolls on its own, independently of the page.
3. Check every other sticky element of the app for the same offset problem, fix any you find with the same rule (a shared token or helper for the top bar height, not a repeated number), and list them in the report.

Part C — One spelling
The navigation says "Colours" and the section title says "Colors". All user-visible text uses American English, the spelling of the code and the tokens. Search the interface text for British spellings (colour, grey, centre, behaviour, organise and the like) and correct them in visible text only; token names and identifiers that already use American English stay as they are. List every change in the report.

Part D — Plans in the month view
In the month view on desktop, the plans of a day are folded into one line "Plans · N" with their state marks, counted as one of the visible lines, like the week view of Task 0036; a single plan keeps its name. The phone month view keeps its dots.

Part E — A flaky test
apps/web/src/features/settings/ThemeChoiceProvider.test.tsx, "puts the earlier theme back and says so when the save fails", failed at random in Reports 0038 and 0039: it reads the theme in a separate step after the error message appears. Make it wait for the final state in one assertion, without changing the behaviour it tests, and run it 50 times in a row to show it is stable.

Acceptance criteria
1. Files fills the whole content area on desktop, with no outer margin, border or radius; only its inner panes scroll; before and after screenshots at 1920 and 390 px.
2. In the style guide, after scrolling any section, every navigation item is visible and clickable; screenshots of a long section scrolled to its middle at 1920 px and on phone; a test covers the sticky offset.
3. Every sticky element respects the top bar; the shared value lives in the style layer.
4. No British spelling remains in visible text; the report lists the changes.
5. The month view folds the plans of a day as described, with tests and a screenshot of a busy month at 1920 px.
6. The flaky test passes 50 runs in a row.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any other change to Files, the style guide or the calendar.
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0037-layout-fixes.md, write the report in docs/reports/0037-layout-fixes.md, and print the full report at the end.

Report 0037 is accepted. Apply these follow-ups in the same task, add a "Follow-ups" section to docs/reports/0037-layout-fixes.md, and print it at the end. The standing rules apply.

1. Open question 1: leave the stored coin history and drawn missions as they are.
2. Open question 2: the first style guide section moves to /style-guide/colors; /style-guide/colours redirects to it. Test both.
3. Observation 2: choosing a section from the style guide list opens it at its top. Test it.

Run build, lint, format:check, test and test:integration, and give the real counts.
