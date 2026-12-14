Task 0059 — Atlas thumbnail and centred rail squares

Mode: direct implementation.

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
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- Report 0058 accepted. Atlas is the default style (ADR-0039).
- The style thumbnails (Atlas, Classic, Source) show a simplified picture of each style. The Atlas thumbnail (a triangle and the figure 8 over a dashed line, with three lines on the right) does not represent Atlas well.
- In all three thumbnails, the coloured squares of the dark left rail are not horizontally centred in the rail.
- Read: the style registry and the thumbnail components, every place where a style thumbnail is rendered (the style picker in Settings, the hover or preview menu of styles, and any other), their tests and tokens.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Centred rail squares
In the shared thumbnail frame used by all three styles, centre the coloured squares horizontally in the dark rail (equal space left and right). Keep their size, spacing and colours. If each style draws its own rail, fix all three the same way.

Part B — New Atlas thumbnail
Keep the same visual language and density as Classic and Source: few elements, flat, the existing thumbnail palette. Inside the main panel:
1. Left part:
   - A regular hexagon outline (pointy top), drawn with a single light stroke, no fill. It replaces the triangle.
   - To its right, a small muted label "LVL" above a large figure "8".
   - Under them, a segmented meter: 10 short segments in one row, the first 6 light, the last 4 dim. It replaces the dashed line.
2. Right part, separated by a thin divider:
   - Three rows, each a small coloured square followed by a short grey line.
   - Under them, a small dark map tile with one curved route line in the accent violet and a small light dot at its end.
Nothing else: no radar fill, no axis labels, no key figures, no day list.
Classic and Source keep their content unchanged.

Part C — Everywhere
The new thumbnail and the centred squares appear wherever style thumbnails are rendered (Settings, the hover or preview menu, any other place found). List each place in the report.

Acceptance criteria
1. In all three thumbnails, the left and right gaps between the squares and the rail edges are equal (measured in the browser, within 0.5 px).
2. The Atlas thumbnail shows the hexagon, "LVL", "8", a 10-segment meter (6 light, 4 dim), three rows and the map tile; no triangle and no dashed line remain.
3. Every colour and size comes from tokens.
4. Tests cover the thumbnail content and the centring rule.
5. Screenshots: the style picker in Settings at 1920 (default and dark) and at 390, and the hover or preview menu at 1920.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Any other change to Classic or Source; the "On the road" view; any version change.

Save this spec verbatim in docs/specs/0059-atlas-thumbnail.md, write the report in docs/reports/0059-atlas-thumbnail.md, and print the full report at the end.
