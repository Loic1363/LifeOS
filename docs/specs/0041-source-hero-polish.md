Task 0041 — Source hero polish: rings, vertical space, compact key figures, more records

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (the ring bug and its cause, the new vertical rhythm with exact sizes, the compact key figures with exact sizes and the hover treatment, the records: candidates, data source, how many fit and in which order, tests).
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
- Version 0.4.0 is installed on the Raspberry Pi with the Source style chosen. This task becomes version 0.4.1 and changes only the Source hero of Today; Classic must stay unchanged (prove it with the same before/after comparison as Task 0040).
- What the project lead sees on the Pi at 1920 px, in Default Dark:
  1. The three rings are drawn as full circles although they read 34 %, 47 % and 3 %.
  2. There is an empty band between the score line, as read on the production device, and the chart, which wastes height.
  3. The row of key figures is too large: the band is tall, the figures are big, and hovering lights the whole cell like a huge button.
  4. The right column has unused space under the records.
- Read: docs/reports/0040-styles-source.md, docs/design/references/0040-today-hero-source.png, features/today/source/, ui/RingGauge, ui/charts/StackedAreaChart, ui/KpiCard and the records feature (API and web), the style tokens.
- Processes and data: same rules as previous tasks. Never query port 4000, never open or print .env.

Part A — Rings
Each ring shows its own share at every moment: at rest, after the fill animation of the first display of the day, on a later display, and under reduced motion. Find why they render full on the Pi and fix the cause; tests assert the drawn arc against the share in every one of those states.

Part B — Vertical space
Remove the empty band: the chart starts one standard spacing step under the change line (or under the fresh-start note when it shows). Give the chart a little more height, but the hero as a whole must end shorter than in 0.4.0 at 1920 × 1080. State the before and after heights.

Part C — Compact key figures
1. The band becomes noticeably shorter (about two thirds of its current height): less vertical padding, values one step smaller on the type scale, labels and context at the small body size.
2. Hover and focus no longer light the whole cell: a subtle rounded surface hugs the figure's content, inset from the cell edges. The figure still opens its area page.
3. The figures stay aligned with the score above, five equal columns.

Part D — More records
1. The right column shows as many records as fit in the space left under the milestone, without scrolling and without changing the column's height; the rest are not shown. Order: the most recent record first.
2. Candidates, all computed from existing data: longest run; best sleep score in 30 nights; lowest weight since the tracking start; most steps in a day; best running week in kilometers; most gym sessions in a week; best evolution score. Leave out anything already visible in the hero (the alcohol-free stretch, the logging streak).
3. Extend the records API and contract only as needed, with tests; a record set today keeps the same date format as the others.

Acceptance criteria
1. The rings match their shares in every state, with tests.
2. The Source hero is shorter than in 0.4.0 at 1920 × 1080 with no empty band under the change line; heights reported.
3. The key-figures band is about two thirds of its previous height, with the inset hover surface.
4. The records fill the free space dynamically, most recent first, with no duplicate of the hero.
5. Classic is unchanged (before/after comparison).
6. Screenshots at 1920 and 390 px in both themes, before and after, plus a hovered key figure.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any other component of Source; any change to Classic.
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0041-source-hero-polish.md, write the report in docs/reports/0041-source-hero-polish.md, and print the full report at the end.
