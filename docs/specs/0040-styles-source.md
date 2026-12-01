Task 0040 — Styles: a "Style" setting beside the theme, and the "Source" style with a new Today hero

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (how a style is defined, registered, stored and applied; how a style overrides one component and falls back to the default for everything else; the profile menu; the new hero and each of its parts; the data the hero needs; animations and reduced motion; tokens; style guide; tests).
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
- Version 0.3.1 is released and installed. This task becomes version 0.4.0.
- The project lead wants to try new layouts without losing the current one. A theme changes colors; a style changes the arrangement of the interface. The current arrangement becomes the default style, "Classic". A second style, "Source", is a copy of Classic in which components are redesigned one at a time; for now only the top block of Today (the "hero": score, pillars, history, the right column and the row of key figures) changes. Everything else in Source, including "This week", the day list and every other page, is exactly Classic.
- The reference image of the new hero is docs/design/references/0040-today-hero-source.png. Match it closely, in Default Dark, with the existing tokens wherever they exist.
- Read: README.md, docs/architecture.md, ADR-0030 (themes) and every ADR on settings and the score, the theme registry and its first-paint script, the settings API and contract, the profile menu, the Today page and its hero components, the score and score history API, the style guide, docs/design/.
- Processes and data: same rules as previous tasks. Work on your own ports and a scratch or test database. Never query port 4000, never open or print .env.

Part A — Styles (ADR-0036)
1. A style is a named set of component overrides. A component that a style does not override uses the Classic version. No page or component is duplicated as a whole.
2. Styles are registered like themes, chosen independently of the theme (any theme with any style), stored on the server with the other settings so every device follows, and applied before the first paint like the theme, so the page never flashes the other style.
3. Clicking the user's name in the top bar opens the profile menu, which gains two entries: "Theme" (the existing choice) and "Style" (Classic, Source), each opening a small chooser in the same visual language as the Appearance cards of Settings. Settings → Appearance shows the style choice too.
4. Classic stays the default for every existing and new installation.

Part B — The Source hero (match the reference image)
1. One sheet. The top area has a main column and a right column of the current width, separated by a single vertical hairline. No other line inside the top area: the blocks of the right column are separated by space only. The row of key figures sits on a band with a slightly different surface and a hairline on its top edge; no vertical lines between the figures. Margins are identical on every side and the key figures start exactly under the score.
2. Score: same size as today, "/ 1000" beside it, then one line: "+141 in 30 days · biggest gain Health +63", where the biggest gain is the pillar whose points rose the most over the same 30 days; the second part is left out when no pillar rose.
3. Pillars: three rings to the right of the score, in the order Health, Social, Learning, each with its percentage of its maximum inside, its name and "points / maximum" beside it, in its area color.
4. History: a stacked area chart of the weekly points of the three pillars (Health at the bottom, then Social, then Learning), with a light fill and a solid line per layer, spanning the full width of the main column and aligned with the score; a y scale with round steps (100, 200, 300) in small muted text and dotted gridlines; month labels under the axis; a white dot and the current total written at the end of the line.
5. Right column: the alcohol-free timer with the longest stretch and "Edit last drink", the next milestone with a thicker progress bar in its area color, and the records without "Longest logging streak".
6. Key figures: weight, sleep score, steps, resting heart rate and alcohol this week, as today, without the streak figure and without small charts.
7. Markers are small round dots in the area colors in this hero.
8. If the score history does not give the points of each pillar per week, extend the API and the contract minimally and say so in the plan.

Part C — Motion (Source hero only)
1. On the first display of the page: the score counts up to its value and the rings fill, briefly.
2. On the history chart: a vertical line follows the pointer and a tooltip gives the week, its total and the points of each pillar.
3. Hovering or focusing a ring dims the other layers of the chart to isolate its pillar.
4. Hovering a key figure shows a subtle surface change and links to its area page.
5. Durations and easings are tokens; everything respects prefers-reduced-motion (no count-up, no fill animation, instant states). Keyboard focus gives the same information as hovering.

Part D — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0036 ---
ADR-0036 — Styles

Status
Accepted. Complements ADR-0030 (themes).

Context
The user wants to try new arrangements of the interface without losing the current one, component by component, and to switch back at any time.

Decision
A style is a named set of component overrides, chosen independently of the theme, stored with the settings on the server and applied before the first paint. Classic is the default style and the reference for every component. A style overrides only the components it redesigns; every other component uses its Classic version, so no page is duplicated. The first additional style, Source, overrides the top block of Today. Theme and style are chosen from the profile menu and from Settings → Appearance.

Consequences
New layouts can be tried and shipped one component at a time while Classic stays intact. Every override must be kept working alongside its Classic version, so a style should only override what it truly changes; when an override becomes the preferred version, it can replace the Classic one in a later decision.
--- END ADR-0036 ---

Acceptance criteria
1. Style is chosen from the profile menu and from Settings, stored on the server, applied before the first paint, independent of the theme; Classic is the default.
2. In Classic nothing changes on any page. In Source only the Today hero changes; "This week", the day list and every other page are identical to Classic.
3. The Source hero matches the reference image in Default Dark and is correct in Default.
4. Motion works as described, with reduced motion and keyboard focus covered by tests.
5. The style guide shows the Source hero beside the Classic one, in both themes.
6. Screenshots at 1920 and 390 px of Today in Classic and Source, in both themes, plus a tooltip and a ring highlight on the chart.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any other component in Source.
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0040-styles-source.md, write the report in docs/reports/0040-styles-source.md, and print the full report at the end.
